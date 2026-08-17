import { Request, Response } from 'express';
import db from '../db';
import { AuthService } from '../services/authService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';
import { IngestionService } from '../services/ingestionService';
import { AlertService } from '../services/alertService';
import { z } from 'zod';
import { cryptoUUID } from '../utils/crypto';

// --- AUTH CONTROLLERS ---
export async function registerUser(req: Request, res: Response) {
    try {
        const schema = z.object({
            email: z.string().email(),
            password: z.string().min(6),
            full_name: z.string().min(2),
            phone: z.string().optional(),
            role: z.enum(['admin', 'citizen']).default('citizen')
        });

        const data = schema.parse(req.body);
        const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(data.email);
        if (existing) {
            return res.status(400).json({ status: 'error', message: 'Email address already registered' });
        }

        const password_hash = await AuthService.hashPassword(data.password);
        const userId = cryptoUUID();

        db.prepare(`
            INSERT INTO users (id, email, password_hash, role, full_name, phone)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(userId, data.email, password_hash, data.role, data.full_name, data.phone || null);

        const token = AuthService.generateToken({ userId, email: data.email, role: data.role });

        return res.json({
            status: 'success',
            data: {
                token,
                user: { id: userId, email: data.email, role: data.role, full_name: data.full_name, phone: data.phone }
            }
        });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message || 'Registration failed' });
    }
}

export async function loginUser(req: Request, res: Response) {
    try {
        const schema = z.object({
            email: z.string().email(),
            password: z.string()
        });

        const data = schema.parse(req.body);
        const user = db.prepare('SELECT * FROM users WHERE email = ?').get(data.email) as any;

        if (!user) {
            return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
        }

        const validPassword = await AuthService.comparePassword(data.password, user.password_hash);
        if (!validPassword) {
            return res.status(401).json({ status: 'error', message: 'Invalid email or password' });
        }

        const token = AuthService.generateToken({ userId: user.id, email: user.email, role: user.role });

        return res.json({
            status: 'success',
            data: {
                token,
                user: { id: user.id, email: user.email, role: user.role, full_name: user.full_name, phone: user.phone }
            }
        });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message || 'Login failed' });
    }
}

export async function getCurrentUser(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ status: 'error', message: 'Not authenticated' });
    const user = db.prepare('SELECT id, email, role, full_name, phone, created_at FROM users WHERE id = ?').get(req.user.userId);
    return res.json({ status: 'success', data: { user } });
}

// --- REGIONS CONTROLLERS ---
export async function getRegions(req: Request, res: Response) {
    const rawRegions = db.prepare(`
        SELECT r.*,
            (SELECT score FROM risk_scores WHERE region_id = r.id ORDER BY computed_at DESC LIMIT 1) as current_score,
            (SELECT category FROM risk_scores WHERE region_id = r.id ORDER BY computed_at DESC LIMIT 1) as current_category,
            (SELECT river_level_m FROM sensor_readings WHERE region_id = r.id ORDER BY timestamp DESC LIMIT 1) as current_river_level,
            (SELECT rainfall_mm_24h FROM sensor_readings WHERE region_id = r.id ORDER BY timestamp DESC LIMIT 1) as current_rainfall_24h,
            (SELECT count(*) FROM subscribers WHERE region_id = r.id) as subscriber_count
        FROM regions r
        ORDER BY name ASC
    `).all() as any[];

    // Calculate Rate of Rise (delta in meters between last 2 readings)
    const regions = rawRegions.map((r) => {
        const lastReadings = db.prepare(`
            SELECT river_level_m FROM sensor_readings
            WHERE region_id = ?
            ORDER BY timestamp DESC LIMIT 2
        `).all(r.id) as any[];

        let rate_of_rise_m = 0;
        if (lastReadings.length >= 2) {
            rate_of_rise_m = Number((lastReadings[0].river_level_m - lastReadings[1].river_level_m).toFixed(2));
        }

        return {
            ...r,
            rate_of_rise_m
        };
    });

    return res.json({ status: 'success', data: { regions } });
}

export async function createRegion(req: AuthenticatedRequest, res: Response) {
    try {
        const schema = z.object({
            name: z.string().min(3),
            state: z.string().min(2),
            code: z.string().min(3),
            latitude: z.number(),
            longitude: z.number(),
            river_name: z.string().min(2),
            warning_level_m: z.number(),
            danger_level_m: z.number(),
            weight_rainfall: z.number().default(0.35),
            weight_river_level: z.number().default(0.45),
            weight_rate_of_rise: z.number().default(0.20)
        });

        const data = schema.parse(req.body);
        const regionId = `reg_${data.code.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${Date.now().toString(36)}`;

        db.prepare(`
            INSERT INTO regions (id, name, state, code, latitude, longitude, river_name, warning_level_m, danger_level_m, weight_rainfall, weight_river_level, weight_rate_of_rise)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run(regionId, data.name, data.state, data.code, data.latitude, data.longitude, data.river_name, data.warning_level_m, data.danger_level_m, data.weight_rainfall, data.weight_river_level, data.weight_rate_of_rise);

        // Seed initial reading & score
        const now = new Date().toISOString();
        const initialReadingId = cryptoUUID();
        db.prepare(`
            INSERT INTO sensor_readings (id, region_id, rainfall_mm_24h, rainfall_mm_6h, river_level_m, timestamp)
            VALUES (?, ?, 10, 2, ?, ?)
        `).run(initialReadingId, regionId, data.warning_level_m - 0.5, now);

        db.prepare(`
            INSERT INTO risk_scores (id, region_id, score, category, rainfall_component, level_component, trend_component, computed_at)
            VALUES (?, ?, 15, 'Low', 10, 15, 0, ?)
        `).run(cryptoUUID(), regionId, now);

        return res.json({ status: 'success', message: 'Region created successfully', data: { region_id: regionId } });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

export async function updateRegion(req: AuthenticatedRequest, res: Response) {
    try {
        const { id } = req.params;
        const schema = z.object({
            name: z.string().min(3),
            state: z.string().min(2),
            river_name: z.string().min(2),
            warning_level_m: z.number(),
            danger_level_m: z.number()
        });

        const data = schema.parse(req.body);

        db.prepare(`
            UPDATE regions
            SET name = ?, state = ?, river_name = ?, warning_level_m = ?, danger_level_m = ?
            WHERE id = ?
        `).run(data.name, data.state, data.river_name, data.warning_level_m, data.danger_level_m, id);

        return res.json({ status: 'success', message: 'Region details updated' });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

export async function updateRegionWeights(req: AuthenticatedRequest, res: Response) {
    try {
        const { id } = req.params;
        const schema = z.object({
            weight_rainfall: z.number().min(0).max(1),
            weight_river_level: z.number().min(0).max(1),
            weight_rate_of_rise: z.number().min(0).max(1)
        });

        const weights = schema.parse(req.body);
        const sum = weights.weight_rainfall + weights.weight_river_level + weights.weight_rate_of_rise;
        if (Math.abs(sum - 1.0) > 0.05) {
            return res.status(400).json({ status: 'error', message: 'Formula weights must sum up to 1.0 (100%)' });
        }

        db.prepare(`
            UPDATE regions
            SET weight_rainfall = ?, weight_river_level = ?, weight_rate_of_rise = ?
            WHERE id = ?
        `).run(weights.weight_rainfall, weights.weight_river_level, weights.weight_rate_of_rise, id);

        return res.json({ status: 'success', message: 'Region risk model weights updated successfully' });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

// --- READINGS & INGESTION CONTROLLERS ---
export async function getRegionReadingHistory(req: Request, res: Response) {
    const { regionId } = req.params;
    const days = Number(req.query.days) || 7;
    const limit = days === 30 ? 720 : days * 24;

    const readings = db.prepare(`
        SELECT * FROM sensor_readings
        WHERE region_id = ?
        ORDER BY timestamp DESC
        LIMIT ?
    `).all(regionId, limit);

    const riskHistory = db.prepare(`
        SELECT * FROM risk_scores
        WHERE region_id = ?
        ORDER BY computed_at DESC
        LIMIT ?
    `).all(regionId, limit);

    return res.json({ status: 'success', data: { readings: readings.reverse(), riskHistory: riskHistory.reverse() } });
}

export async function ingestRiverReading(req: Request, res: Response) {
    try {
        const schema = z.object({
            region_id: z.string(),
            river_level_m: z.number(),
            rainfall_mm_24h: z.number().optional(),
            rainfall_mm_6h: z.number().optional(),
            secret_key: z.string().optional()
        });

        const data = schema.parse(req.body);
        const expectedSecret = process.env.RIVER_INGESTION_SECRET || 'jal_secret_ingest_key_2026';
        if (data.secret_key && data.secret_key !== expectedSecret) {
            return res.status(403).json({ status: 'error', message: 'Unauthorized river sensor key' });
        }

        const result = await IngestionService.recordReadingAndEvaluateRisk(data);
        return res.json({ status: 'success', data: result });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

export async function triggerWeatherIngestion(req: Request, res: Response) {
    try {
        const count = await IngestionService.ingestLiveWeatherForRegions();
        return res.json({ status: 'success', message: `Triggered live weather ingestion for ${count} regions` });
    } catch (err: any) {
        return res.status(500).json({ status: 'error', message: err.message });
    }
}

// --- SUBSCRIBER CONTROLLERS ---
export async function subscribeSMS(req: Request, res: Response) {
    try {
        const schema = z.object({
            phone: z.string().min(10),
            region_id: z.string(),
            language: z.enum(['en', 'hi', 'as', 'bn', 'ml']).default('en'),
            opt_in_consent: z.boolean().refine(val => val === true, { message: 'Explicit opt-in consent is required to receive emergency alerts' }),
            user_location_name: z.string().optional()
        });

        const data = schema.parse(req.body);
        let subId = cryptoUUID();

        const existing = db.prepare('SELECT id FROM subscribers WHERE phone = ? AND region_id = ?').get(data.phone, data.region_id) as any;
        if (existing) {
            subId = existing.id;
        } else {
            db.prepare(`
                INSERT INTO subscribers (id, phone, region_id, language, opt_in_consent)
                VALUES (?, ?, ?, ?, ?)
            `).run(subId, data.phone, data.region_id, data.language, 1);
        }

        const clientIp = req.ip || req.socket.remoteAddress || '127.0.0.1';
        db.prepare(`
            INSERT INTO consent_log (id, user_id_or_phone, consent_type, ip_address)
            VALUES (?, ?, 'SMS_ALERT_OPT_IN', ?)
        `).run(cryptoUUID(), data.phone, clientIp);

        // Dispatch immediate SMS containing person's location, water level, risk level, and safety guides
        const dispatchResult = await AlertService.sendLocationAndRiskSMS({
            phone: data.phone,
            subscriberId: subId,
            regionId: data.region_id,
            language: data.language,
            userLocationName: data.user_location_name
        });

        return res.json({
            status: 'success',
            message: 'Successfully subscribed and dispatched emergency location & risk safety alert to phone',
            data: dispatchResult
        });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

// --- ALERTS & OVERRIDE CONTROLLERS ---
export async function getAlertLogs(req: Request, res: Response) {
    const limit = Number(req.query.limit) || 100;
    const logs = db.prepare(`
        SELECT n.*, a.trigger_type, a.override_reason, a.target_category, r.name as region_name
        FROM notification_log n
        JOIN alerts a ON n.alert_id = a.id
        JOIN regions r ON a.region_id = r.id
        ORDER BY n.sent_at DESC
        LIMIT ?
    `).all(limit);

    return res.json({ status: 'success', data: { logs } });
}

export async function overrideAlert(req: AuthenticatedRequest, res: Response) {
    try {
        const schema = z.object({
            region_id: z.string(),
            target_category: z.enum(['Low', 'Medium', 'High', 'Critical']),
            reason: z.string().min(10, { message: 'Must provide detailed reason for accountability audit log' })
        });

        const data = schema.parse(req.body);
        const adminEmail = req.user?.email || 'admin@jalrakshak.gov.in';

        const alertId = await AlertService.manualOverrideAlert(data.region_id, data.target_category, data.reason, adminEmail);
        return res.json({ status: 'success', message: 'Manual alert override processed and logged', data: { alertId } });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

// --- CITIZEN CONTROLLERS ---
export async function getUserLocations(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ status: 'error', message: 'Unauthorized' });

    const locations = db.prepare(`
        SELECT ul.*, r.name as region_name, r.state,
            (SELECT category FROM risk_scores WHERE region_id = r.id ORDER BY computed_at DESC LIMIT 1) as current_category,
            (SELECT score FROM risk_scores WHERE region_id = r.id ORDER BY computed_at DESC LIMIT 1) as current_score
        FROM user_locations ul
        JOIN regions r ON ul.region_id = r.id
        WHERE ul.user_id = ?
    `).all(req.user.userId);

    return res.json({ status: 'success', data: { locations } });
}

export async function addUserLocation(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ status: 'error', message: 'Unauthorized' });

    try {
        const schema = z.object({
            name: z.string().min(2),
            region_id: z.string()
        });

        const data = schema.parse(req.body);
        const id = cryptoUUID();

        db.prepare(`
            INSERT INTO user_locations (id, user_id, name, region_id)
            VALUES (?, ?, ?, ?)
        `).run(id, req.user.userId, data.name, data.region_id);

        return res.json({ status: 'success', message: 'Location added to tracked places' });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

export async function deleteUserLocation(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ status: 'error', message: 'Unauthorized' });
    const { id } = req.params;

    db.prepare('DELETE FROM user_locations WHERE id = ? AND user_id = ?').run(id, req.user.userId);
    return res.json({ status: 'success', message: 'Location removed' });
}

export async function getCitizenNotificationLogs(req: AuthenticatedRequest, res: Response) {
    if (!req.user) return res.status(401).json({ status: 'error', message: 'Unauthorized' });

    const user = db.prepare('SELECT phone FROM users WHERE id = ?').get(req.user.userId) as any;

    // Fetch user's saved regions
    const userRegions = db.prepare('SELECT region_id FROM user_locations WHERE user_id = ?').all(req.user.userId) as any[];
    const regionIds = userRegions.map(ur => ur.region_id);

    let notifications: any[] = [];
    if (regionIds.length > 0) {
        const placeholders = regionIds.map(() => '?').join(',');
        notifications = db.prepare(`
            SELECT n.*, a.target_category, a.trigger_type, r.name as region_name, r.state
            FROM notification_log n
            JOIN alerts a ON n.alert_id = a.id
            JOIN regions r ON a.region_id = r.id
            WHERE a.region_id IN (${placeholders}) OR n.phone = ?
            ORDER BY n.sent_at DESC
            LIMIT 50
        `).all(...regionIds, user?.phone || '');
    }

    return res.json({ status: 'success', data: { notifications } });
}

// --- GOVERNMENT RESOURCES & DONATIONS ---
export async function getGovernmentResources(req: Request, res: Response) {
    const resources = {
        national_helplines: [
            { name: 'National Emergency Response System', number: '112', description: '24x7 Unified Emergency Number' },
            { name: 'NDMA Control Room', number: '011-26701728', description: 'National Disaster Management Authority' },
            { name: 'Central Water Commission (CWC) Flood Control', number: '011-26106516', description: 'National Flood Forecasting Wing' }
        ],
        state_control_rooms: [
            { state: 'Assam', number: '1070 / 0361-2237042', authority: 'ASDMA Control Room' },
            { state: 'Kerala', number: '1077 / 0471-2331639', authority: 'KSDMA Control Room' },
            { state: 'Bihar', number: '1070 / 0612-2547285', authority: 'BSDMA Emergency Room' },
            { state: 'Maharashtra', number: '022-22027990', authority: 'State Disaster Management Unit' },
            { state: 'Odisha', number: '1070 / 0674-2534177', authority: 'OSDMA Emergency Operation Center' },
            { state: 'Uttarakhand', number: '1070 / 0135-2710334', authority: 'USDMA Helpline' }
        ],
        relief_shelters: [
            { region_id: 'reg_guwahati', name: 'Sarusajai Stadium Relief Camp', capacity: 2500, address: 'Lokhra, Guwahati, Assam', contact: '+913612233441' },
            { region_id: 'reg_aluva', name: 'Aluva Town Hall Relief Center', capacity: 1200, address: 'Bank Road, Aluva, Kerala', contact: '+914842624411' },
            { region_id: 'reg_saharsa', name: 'Zila School Evacuation Shelter', capacity: 1800, address: 'Main Road, Saharsa, Bihar', contact: '+916472223311' }
        ],
        verified_relief_funds: [
            { name: 'Prime Minister\'s National Relief Fund (PMNRF)', url: 'https://pmnrf.gov.in', description: 'Official Government of India national disaster trust fund.' },
            { name: 'Chief Minister\'s Relief Fund - Assam', url: 'https://cm.assam.gov.in', description: 'Assam State Flood Evacuation and Rehabilitation Fund.' },
            { name: 'Chief Minister\'s Distress Relief Fund - Kerala', url: 'https://cmdrf.kerala.gov.in', description: 'Kerala State Disaster Mitigation Fund.' }
        ]
    };

    return res.json({ status: 'success', data: resources });
}

// --- ANDROID SIM GATEWAY CONTROLLERS ---
let activeAndroidGatewayUrl = process.env.ANDROID_SMS_GATEWAY_URL || '';

export async function getGatewayConfig(req: Request, res: Response) {
    return res.json({
        status: 'success',
        data: {
            android_gateway_url: activeAndroidGatewayUrl || process.env.ANDROID_SMS_GATEWAY_URL || '',
            twilio_configured: !!(process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN && process.env.TWILIO_PHONE_NUMBER),
            twilio_phone_number: process.env.TWILIO_PHONE_NUMBER || ''
        }
    });
}

export async function setGatewayConfig(req: AuthenticatedRequest, res: Response) {
    try {
        const schema = z.object({
            android_gateway_url: z.string().optional()
        });

        const data = schema.parse(req.body);
        activeAndroidGatewayUrl = data.android_gateway_url || '';
        process.env.ANDROID_SMS_GATEWAY_URL = activeAndroidGatewayUrl;

        return res.json({
            status: 'success',
            message: activeAndroidGatewayUrl ? 'Android SIM SMS Gateway URL set successfully' : 'Android SIM Gateway URL cleared',
            data: { android_gateway_url: activeAndroidGatewayUrl }
        });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

// --- DYNAMIC ANY-LOCATION RISK CONTROLLER ---
export async function getDynamicLocationRisk(req: Request, res: Response) {
    try {
        const schema = z.object({
            latitude: z.number(),
            longitude: z.number(),
            name: z.string().optional(),
            city: z.string().optional(),
            state: z.string().optional()
        });

        const data = schema.parse(req.body);
        const result = await IngestionService.getOrCreateLocationAndRisk(data);

        return res.json({
            status: 'success',
            message: `Retrieved live hydrometric risk data for ${result.region.name}`,
            data: result
        });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

// --- CITIZEN SOS EMERGENCY CONTROLLERS ---
export async function submitSosReport(req: Request, res: Response) {
    try {
        const schema = z.object({
            name: z.string().min(2),
            phone: z.string().min(10),
            latitude: z.number(),
            longitude: z.number(),
            location_name: z.string(),
            flood_depth: z.string(),
            description: z.string().optional()
        });

        const data = schema.parse(req.body);
        const sosId = cryptoUUID();
        const now = new Date().toISOString();

        db.prepare(`
            INSERT INTO sos_reports (id, name, phone, latitude, longitude, location_name, flood_depth, description, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?)
        `).run(sosId, data.name, data.phone, data.latitude, data.longitude, data.location_name, data.flood_depth, data.description || '', now);

        console.log(`[SOS Rescue Alert] Emergency rescue requested by ${data.name} (${data.phone}) at ${data.location_name} [${data.flood_depth}]`);

        // Dispatch instant SMS to Official Emergency Control Room
        const controlRoomPhone = process.env.EMERGENCY_DISASTER_PHONE || '+919876543210';
        const sosSmsMsg = `🚨 EMERGENCY RESCUE SOS! Citizen: ${data.name} (${data.phone}), Location: ${data.location_name}, Flood Depth: ${data.flood_depth}. GPS: ${data.latitude}, ${data.longitude}. Please dispatch rescue!`;
        AlertService.sendSmsAlert(controlRoomPhone, sosSmsMsg).catch(err => {
            console.error('[SOS SMS Dispatch Error]', err);
        });

        return res.json({
            status: 'success',
            message: 'Emergency SOS Rescue Request broadcasted to Disaster Control Room & NDRF/SDRF units!',
            data: { id: sosId, ...data, status: 'PENDING', created_at: now }
        });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

export async function getActiveSosReports(req: Request, res: Response) {
    const reports = db.prepare(`
        SELECT * FROM sos_reports
        ORDER BY created_at DESC
        LIMIT 50
    `).all();

    return res.json({ status: 'success', data: { reports } });
}

export async function updateSosStatus(req: AuthenticatedRequest, res: Response) {
    try {
        const { id } = req.params;
        const schema = z.object({
            status: z.enum(['PENDING', 'DISPATCHED', 'RESOLVED'])
        });

        const { status } = schema.parse(req.body);

        db.prepare(`
            UPDATE sos_reports SET status = ? WHERE id = ?
        `).run(status, id);

        return res.json({
            status: 'success',
            message: `SOS Report ${id} updated to ${status}`
        });
    } catch (err: any) {
        return res.status(400).json({ status: 'error', message: err.message });
    }
}

// --- ADMIN CSV AUDIT EXPORTER ---
export async function exportAuditLogsCsv(req: AuthenticatedRequest, res: Response) {
    try {
        const logs = db.prepare(`
            SELECT 
                n.sent_at as timestamp,
                r.name as region_name,
                n.phone,
                a.trigger_type,
                a.target_category as risk_category,
                n.status as dispatch_status,
                n.provider_response,
                n.message
            FROM notification_log n
            LEFT JOIN alerts a ON n.alert_id = a.id
            LEFT JOIN regions r ON a.region_id = r.id
            ORDER BY n.sent_at DESC
            LIMIT 500
        `).all() as any[];

        let csv = 'Timestamp,Region,Phone,Trigger Type,Risk Category,Dispatch Status,Provider Response,Message\n';
        for (const row of logs) {
            const escapedMsg = `"${(row.message || '').replace(/"/g, '""')}"`;
            const escapedResp = `"${(row.provider_response || '').replace(/"/g, '""')}"`;
            csv += `${row.timestamp},${row.region_name || 'N/A'},${row.phone},${row.trigger_type || 'N/A'},${row.risk_category || 'N/A'},${row.dispatch_status},${escapedResp},${escapedMsg}\n`;
        }

        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="jalrakshak_audit_trail.csv"');
        return res.send(csv);
    } catch (err: any) {
        return res.status(500).json({ status: 'error', message: err.message });
    }
}
