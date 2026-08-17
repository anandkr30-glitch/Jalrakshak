import db from '../db';
import twilio from 'twilio';
import axios from 'axios';
import { cryptoUUID } from '../utils/crypto';

function parseSqliteDate(dateStr: string): Date {
    if (!dateStr) return new Date(0);
    let iso = dateStr.trim();
    if (iso.includes(' ') && !iso.includes('T')) {
        iso = iso.replace(' ', 'T');
    }
    if (!iso.endsWith('Z') && !iso.includes('+')) {
        iso += 'Z';
    }
    const d = new Date(iso);
    return isNaN(d.getTime()) ? new Date() : d;
}

export class AlertService {
    private static twilioClient = (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN)
        ? twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN)
        : null;

    /**
     * Evaluate whether a risk transition requires dispatching SMS alerts
     */
    public static async evaluateAndDispatchAlerts(regionId: string, category: 'Low' | 'Medium' | 'High' | 'Critical', score: number): Promise<boolean> {
        if (category !== 'High' && category !== 'Critical') {
            return false;
        }

        const region = db.prepare('SELECT * FROM regions WHERE id = ?').get(regionId) as any;
        if (!region) return false;

        // Fetch last alert for this region to check transition & cooldown
        const lastAlert = db.prepare(`
            SELECT * FROM alerts
            WHERE region_id = ?
            ORDER BY created_at DESC LIMIT 1
        `).get(regionId) as any;

        const COOLDOWN_MINUTES = 120; // 2 hours cooldown between auto alerts
        const now = new Date();

        if (lastAlert && lastAlert.created_at) {
            const lastTime = parseSqliteDate(lastAlert.created_at);
            const diffMinutes = (now.getTime() - lastTime.getTime()) / (1000 * 60);

            // Deduplicate: If category hasn't escalated and cooldown active, skip
            if (lastAlert.target_category === category && (isNaN(diffMinutes) || diffMinutes < COOLDOWN_MINUTES)) {
                console.log(`[AlertService] Cooldown active (${Math.round(diffMinutes || 0)}m < ${COOLDOWN_MINUTES}m) for ${region.name}. Skipping duplicate alert.`);
                return false;
            }
        }

        const alertId = cryptoUUID();
        const isoNow = now.toISOString();

        db.prepare(`
            INSERT INTO alerts (id, region_id, trigger_type, override_reason, target_category, status, created_at)
            VALUES (?, ?, 'AUTOMATIC', null, ?, 'PENDING', ?)
        `).run(alertId, regionId, category, isoNow);

        await this.dispatchAlertToSubscribers(alertId, region, category, score);

        db.prepare('UPDATE alerts SET status = ? WHERE id = ?').run('DISPATCHED', alertId);

        return true;
    }

    /**
     * Manually override or trigger an alert for a region
     */
    public static async manualOverrideAlert(regionId: string, category: 'Low' | 'Medium' | 'High' | 'Critical', reason: string, adminEmail: string): Promise<string> {
        const region = db.prepare('SELECT * FROM regions WHERE id = ?').get(regionId) as any;
        if (!region) throw new Error(`Region not found: ${regionId}`);

        const alertId = cryptoUUID();
        const formattedReason = `[Official Override by ${adminEmail}]: ${reason}`;
        const isoNow = new Date().toISOString();

        db.prepare(`
            INSERT INTO alerts (id, region_id, trigger_type, override_reason, target_category, status, created_at)
            VALUES (?, ?, 'MANUAL_OVERRIDE', ?, ?, 'PENDING', ?)
        `).run(alertId, regionId, formattedReason, category, isoNow);

        if (category === 'High' || category === 'Critical') {
            await this.dispatchAlertToSubscribers(alertId, region, category, 99);
            db.prepare('UPDATE alerts SET status = ? WHERE id = ?').run('DISPATCHED', alertId);
        } else {
            db.prepare('UPDATE alerts SET status = ? WHERE id = ?').run('SUPPRESSED', alertId);
        }

        return alertId;
    }

    /**
     * Internal method to queue and send SMS messages to regional subscribers
     */
    private static async dispatchAlertToSubscribers(alertId: string, region: any, category: string, score: number) {
        const subscribers = db.prepare(`
            SELECT * FROM subscribers WHERE region_id = ? AND opt_in_consent = 1
        `).all(region.id) as any[];

        console.log(`[AlertService] Dispatching ${category} alert for ${region.name} to ${subscribers.length} subscribers.`);

        for (const sub of subscribers) {
            const message = this.formatSMSMessage(region, category, score, sub.language);
            await this.sendSingleSMS(alertId, sub.id, sub.phone, message);
        }
    }

    /**
     * Format localized SMS alert message with location, water level, risk level, and emergency safety guides
     */
    public static formatSMSMessage(
        region: any,
        category: string,
        score: number,
        language: string,
        userLocationName?: string,
        waterLevelM?: number
    ): string {
        const riverInfo = `${region.river_name} River (${region.name})`;
        const levelStr = waterLevelM !== undefined ? `Water: ${waterLevelM}m (Danger: ${region.danger_level_m}m). ` : `Danger Mark: ${region.danger_level_m}m. `;
        const locStr = userLocationName ? `Loc: ${userLocationName}. ` : '';

        // Simple, clean ASCII message compatible with Twilio trial accounts & international carriers
        return `JalRakshak Emergency Alert: ${locStr}Region: ${region.name} (${riverInfo}). Risk: ${category.toUpperCase()} (${score}/100). ${levelStr}Safety: 1. Move to high ground. 2. Turn off power. 3. Call 112.`;
    }

    /**
     * Send an instant location-aware SMS with water level, risks near person, and safety measures/guides
     */
    public static async sendLocationAndRiskSMS(params: {
        phone: string;
        subscriberId?: string;
        regionId: string;
        language: string;
        userLocationName?: string;
    }) {
        const { phone, subscriberId, regionId, language, userLocationName } = params;

        const region = db.prepare('SELECT * FROM regions WHERE id = ?').get(regionId) as any;
        if (!region) throw new Error(`Region not found: ${regionId}`);

        const latestScoreRow = db.prepare(`
            SELECT score, category FROM risk_scores WHERE region_id = ? ORDER BY computed_at DESC LIMIT 1
        `).get(regionId) as any;

        const latestReadingRow = db.prepare(`
            SELECT river_level_m, rainfall_mm_24h FROM sensor_readings WHERE region_id = ? ORDER BY timestamp DESC LIMIT 1
        `).get(regionId) as any;

        const category = latestScoreRow?.category || 'Low';
        const score = latestScoreRow?.score ?? 15;
        const waterLevelM = latestReadingRow?.river_level_m ?? (region.warning_level_m - 0.5);

        const alertId = cryptoUUID();
        const isoNow = new Date().toISOString();

        // Create alert entry for tracking
        db.prepare(`
            INSERT INTO alerts (id, region_id, trigger_type, override_reason, target_category, status, created_at)
            VALUES (?, ?, 'AUTOMATIC', 'Immediate Location & Safety Briefing SMS Requested', ?, 'DISPATCHED', ?)
        `).run(alertId, regionId, category, isoNow);

        const message = this.formatSMSMessage(region, category, score, language, userLocationName, waterLevelM);

        const logResult = await this.sendSingleSMS(alertId, subscriberId || 'instant_sub', phone, message);

        const safetyMeasures = [
            'Move immediately to designated high ground or emergency shelter.',
            'Switch off main electrical breakers and LPG gas cylinders.',
            'Keep emergency survival kit (flashlight, radio, meds, documents) accessible.',
            'Never drive or walk through flowing floodwaters or submerged causeways.',
            'Call National Emergency Number 112 for immediate disaster rescue.'
        ];

        return {
            alertId,
            logId: logResult.logId,
            status: logResult.status,
            providerResponse: logResult.providerResponse,
            messageSent: message,
            phone,
            region: {
                id: region.id,
                name: region.name,
                state: region.state,
                river_name: region.river_name,
                danger_level_m: region.danger_level_m,
                warning_level_m: region.warning_level_m
            },
            hydrometrics: {
                waterLevelM,
                rainfall24h: latestReadingRow?.rainfall_mm_24h ?? 0,
                riskScore: score,
                riskCategory: category
            },
            locationCaptured: userLocationName || `${region.name}, ${region.state}`,
            safetyMeasures
        };
    }

    private static getTwilioClient() {
        const sid = process.env.TWILIO_ACCOUNT_SID;
        const token = process.env.TWILIO_AUTH_TOKEN;
        if (sid && token && sid.startsWith('AC')) {
            return twilio(sid, token);
        }
        return null;
    }

    /**
     * Send SMS via Fast2SMS, Android SIM Gateway, Twilio, or fallback logger
     */
    private static async sendSingleSMS(alertId: string, subscriberId: string, phone: string, message: string) {
        const logId = cryptoUUID();
        const isoNow = new Date().toISOString();
        const cleanDigits = phone.replace(/\D/g, '');

        // 1. Check for Fast2SMS API Key (Instant Indian SMS to any +91 number without template limits)
        const fast2smsKey = process.env.FAST2SMS_API_KEY;
        if (fast2smsKey && (phone.startsWith('+91') || cleanDigits.length === 10)) {
            try {
                const targetNumber = cleanDigits.length > 10 ? cleanDigits.slice(-10) : cleanDigits;
                const res = await axios.get('https://www.fast2sms.com/dev/bulkV2', {
                    params: {
                        authorization: fast2smsKey,
                        message: message,
                        language: 'english',
                        route: 'q',
                        numbers: targetNumber
                    },
                    timeout: 8000
                });

                db.prepare(`
                    INSERT INTO notification_log (id, alert_id, subscriber_id, phone, message, status, provider_response, sent_at)
                    VALUES (?, ?, ?, ?, ?, 'SENT', ?, ?)
                `).run(logId, alertId, subscriberId, phone, message, `Fast2SMS Response: ${JSON.stringify(res.data)}`, isoNow);

                console.log(`[AlertService] Live SMS sent via Fast2SMS to ${phone}`);
                return { logId, status: 'SENT', providerResponse: `Fast2SMS Gateway` };
            } catch (err: any) {
                console.error(`[AlertService Error] Fast2SMS failed for ${phone}:`, err.message);
            }
        }

        // 2. Check for Android SIM Gateway (Free Local SIM Gateway Relay)
        const androidGatewayUrl = process.env.ANDROID_SMS_GATEWAY_URL;
        if (androidGatewayUrl) {
            try {
                const res = await axios.post(androidGatewayUrl, {
                    to: phone,
                    phone: phone,
                    message: message,
                    text: message
                }, { timeout: 8000 });

                db.prepare(`
                    INSERT INTO notification_log (id, alert_id, subscriber_id, phone, message, status, provider_response, sent_at)
                    VALUES (?, ?, ?, ?, ?, 'SENT', ?, ?)
                `).run(logId, alertId, subscriberId, phone, message, `Android SIM Gateway: ${res.statusText || 'OK'}`, isoNow);

                console.log(`[AlertService] Real SMS dispatched via Android SIM Gateway to ${phone}`);
                return { logId, status: 'SENT', providerResponse: `Android SIM Gateway (${androidGatewayUrl})` };
            } catch (err: any) {
                console.error(`[AlertService Error] Android SIM Gateway failed for ${phone}:`, err.message);
            }
        }

        // 3. Check for Twilio SMS API
        const client = this.getTwilioClient();
        const fromPhone = process.env.TWILIO_PHONE_NUMBER;

        if (client && fromPhone) {
            try {
                const res = await client.messages.create({
                    body: message,
                    from: fromPhone,
                    to: phone
                });

                db.prepare(`
                    INSERT INTO notification_log (id, alert_id, subscriber_id, phone, message, status, provider_response, sent_at)
                    VALUES (?, ?, ?, ?, ?, 'SENT', ?, ?)
                `).run(logId, alertId, subscriberId, phone, message, `Twilio SID: ${res.sid}`, isoNow);

                console.log(`[AlertService] Live SMS sent via Twilio SID ${res.sid} to ${phone}`);
                return { logId, status: 'SENT', providerResponse: `Twilio SID: ${res.sid}` };
            } catch (err: any) {
                const errorDetail = err.message.includes('predefined SMS templates')
                    ? `Twilio Trial Policy Error: Twilio Trial accounts restrict international SMS to India (+91). Twilio requires paid account or registered DLT templates for +91 numbers.`
                    : `Twilio Error: ${err.message}`;

                console.error(`[AlertService Error] Failed sending Twilio SMS to ${phone}:`, errorDetail);

                db.prepare(`
                    INSERT INTO notification_log (id, alert_id, subscriber_id, phone, message, status, provider_response, sent_at)
                    VALUES (?, ?, ?, ?, ?, 'FAILED', ?, ?)
                `).run(logId, alertId, subscriberId, phone, message, errorDetail, isoNow);

                return { logId, status: 'FAILED', providerResponse: errorDetail };
            }
        } else {
            // Fallback mode for local dev / unconfigured Twilio credentials
            db.prepare(`
                INSERT INTO notification_log (id, alert_id, subscriber_id, phone, message, status, provider_response, sent_at)
                VALUES (?, ?, ?, ?, ?, 'LOGGED_DEV', ?, ?)
            `).run(logId, alertId, subscriberId, phone, message, 'Simulated SMS Gateway (Dev Mode)', isoNow);

            console.log(`[AlertService Dev] Simulated SMS to ${phone}: "${message}"`);
            return { logId, status: 'LOGGED_DEV', providerResponse: 'Simulated SMS Gateway (Dev Mode)' };
        }
    }
}

