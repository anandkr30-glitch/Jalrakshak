import db, { initDatabaseAsync, saveDatabase } from './index';
import bcrypt from 'bcryptjs';
import { cryptoUUID } from '../utils/crypto';

export async function seed() {
    await initDatabaseAsync();
    console.log('[Seed] Seeding database with initial data...');

    // Clear existing data safely
    db.prepare('DELETE FROM notification_log').run();
    db.prepare('DELETE FROM alerts').run();
    db.prepare('DELETE FROM risk_scores').run();
    db.prepare('DELETE FROM sensor_readings').run();
    db.prepare('DELETE FROM user_locations').run();
    db.prepare('DELETE FROM subscribers').run();
    db.prepare('DELETE FROM users').run();
    db.prepare('DELETE FROM regions').run();
    db.prepare('DELETE FROM consent_log').run();
    db.prepare('DELETE FROM donations').run();

    // 1. Seed Admin & Demo Citizen
    const adminPasswordHash = await bcrypt.hash('AdminPass2026!', 10);
    const citizenPasswordHash = await bcrypt.hash('CitizenPass2026!', 10);

    const adminId = cryptoUUID();
    const citizenId = cryptoUUID();

    db.prepare(`
        INSERT INTO users (id, email, password_hash, role, full_name, phone)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(adminId, 'admin@jalrakshak.gov.in', adminPasswordHash, 'admin', 'Disaster Control Officer', '+919876543210');

    db.prepare(`
        INSERT INTO users (id, email, password_hash, role, full_name, phone)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(citizenId, 'citizen@example.com', citizenPasswordHash, 'citizen', 'Rajesh Sharma', '+919811223344');

    // 2. Seed Regions
    const regions = [
        {
            id: 'reg_guwahati',
            name: 'Guwahati (Brahmaputra Basin)',
            state: 'Assam',
            code: 'AS-GHY-01',
            latitude: 26.1445,
            longitude: 91.7362,
            river_name: 'Brahmaputra',
            warning_level_m: 48.5,
            danger_level_m: 49.68,
            weight_rainfall: 0.40,
            weight_river_level: 0.40,
            weight_rate_of_rise: 0.20
        },
        {
            id: 'reg_aluva',
            name: 'Aluva (Periyar Basin)',
            state: 'Kerala',
            code: 'KL-ALV-02',
            latitude: 10.1076,
            longitude: 76.3516,
            river_name: 'Periyar',
            warning_level_m: 6.5,
            danger_level_m: 7.5,
            weight_rainfall: 0.35,
            weight_river_level: 0.45,
            weight_rate_of_rise: 0.20
        },
        {
            id: 'reg_saharsa',
            name: 'Saharsa (Kosi Basin)',
            state: 'Bihar',
            code: 'BR-SAH-03',
            latitude: 25.8833,
            longitude: 86.6000,
            river_name: 'Kosi',
            warning_level_m: 47.0,
            danger_level_m: 48.0,
            weight_rainfall: 0.30,
            weight_river_level: 0.50,
            weight_rate_of_rise: 0.20
        },
        {
            id: 'reg_sangli',
            name: 'Sangli (Krishna Basin)',
            state: 'Maharashtra',
            code: 'MH-SAN-04',
            latitude: 16.8524,
            longitude: 74.5815,
            river_name: 'Krishna',
            warning_level_m: 535.0,
            danger_level_m: 540.0,
            weight_rainfall: 0.35,
            weight_river_level: 0.45,
            weight_rate_of_rise: 0.20
        },
        {
            id: 'reg_cuttack',
            name: 'Cuttack (Mahanadi Basin)',
            state: 'Odisha',
            code: 'OD-CTC-05',
            latitude: 20.4625,
            longitude: 85.8828,
            river_name: 'Mahanadi',
            warning_level_m: 26.5,
            danger_level_m: 27.28,
            weight_rainfall: 0.35,
            weight_river_level: 0.45,
            weight_rate_of_rise: 0.20
        },
        {
            id: 'reg_haridwar',
            name: 'Haridwar (Ganga Basin)',
            state: 'Uttarakhand',
            code: 'UK-HAR-06',
            latitude: 29.9457,
            longitude: 78.1642,
            river_name: 'Ganga',
            warning_level_m: 293.0,
            danger_level_m: 294.0,
            weight_rainfall: 0.40,
            weight_river_level: 0.40,
            weight_rate_of_rise: 0.20
        }
    ];

    const insertRegion = db.prepare(`
        INSERT INTO regions (id, name, state, code, latitude, longitude, river_name, warning_level_m, danger_level_m, weight_rainfall, weight_river_level, weight_rate_of_rise)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    for (const r of regions) {
        insertRegion.run(r.id, r.name, r.state, r.code, r.latitude, r.longitude, r.river_name, r.warning_level_m, r.danger_level_m, r.weight_rainfall, r.weight_river_level, r.weight_rate_of_rise);
    }

    // 3. Seed historical readings
    const insertReading = db.prepare(`
        INSERT INTO sensor_readings (id, region_id, rainfall_mm_24h, rainfall_mm_6h, river_level_m, timestamp)
        VALUES (?, ?, ?, ?, ?, ?)
    `);

    const insertRisk = db.prepare(`
        INSERT INTO risk_scores (id, region_id, score, category, rainfall_component, level_component, trend_component, computed_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = new Date();

    for (const r of regions) {
        let baseLevel = r.warning_level_m - 1.5;
        if (r.id === 'reg_guwahati') baseLevel = r.danger_level_m + 0.2;
        if (r.id === 'reg_saharsa') baseLevel = r.warning_level_m + 0.4;

        for (let i = 24; i >= 0; i--) {
            const time = new Date(now.getTime() - i * 3600 * 1000);
            const isoTime = time.toISOString();

            const rain24h = Math.max(0, (r.id === 'reg_guwahati' ? 120 : r.id === 'reg_saharsa' ? 65 : 15) + (Math.sin(i / 3) * 10));
            const rain6h = rain24h * 0.35;
            const currentLevel = baseLevel + (24 - i) * (r.id === 'reg_guwahati' ? 0.08 : 0.02) + (Math.cos(i) * 0.05);

            const readingId = cryptoUUID();
            insertReading.run(readingId, r.id, Number(rain24h.toFixed(1)), Number(rain6h.toFixed(1)), Number(currentLevel.toFixed(2)), isoTime);

            let score = Math.min(100, Math.max(0, Math.round((currentLevel / r.danger_level_m) * 75 + (rain24h / 150) * 25)));
            if (r.id === 'reg_guwahati') score = 88;
            if (r.id === 'reg_saharsa') score = 62;

            let category: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
            if (score > 75) category = 'Critical';
            else if (score > 50) category = 'High';
            else if (score > 25) category = 'Medium';

            const riskId = cryptoUUID();
            insertRisk.run(riskId, r.id, score, category, Number((rain24h * 0.4).toFixed(1)), Number((currentLevel * 0.4).toFixed(1)), 10, isoTime);
        }
    }

    // 4. Seed sample subscribers & consent logs
    const subscriberId1 = cryptoUUID();
    const subscriberId2 = cryptoUUID();

    db.prepare(`
        INSERT INTO subscribers (id, phone, region_id, language, opt_in_consent)
        VALUES (?, ?, ?, ?, 1)
    `).run(subscriberId1, '+919876500111', 'reg_guwahati', 'en');

    db.prepare(`
        INSERT INTO subscribers (id, phone, region_id, language, opt_in_consent)
        VALUES (?, ?, ?, ?, 1)
    `).run(subscriberId2, '+919876500222', 'reg_saharsa', 'hi');

    db.prepare(`
        INSERT INTO consent_log (id, user_id_or_phone, consent_type, ip_address)
        VALUES (?, ?, ?, ?)
    `).run(cryptoUUID(), '+919876500111', 'SMS_ALERT_OPT_IN', '127.0.0.1');

    // 5. Seed user locations for demo citizen
    db.prepare(`
        INSERT INTO user_locations (id, user_id, name, region_id)
        VALUES (?, ?, ?, ?)
    `).run(cryptoUUID(), citizenId, 'Ancestral Home (Guwahati)', 'reg_guwahati');

    db.prepare(`
        INSERT INTO user_locations (id, user_id, name, region_id)
        VALUES (?, ?, ?, ?)
    `).run(cryptoUUID(), citizenId, 'Work Location (Aluva)', 'reg_aluva');

    // 6. Seed sample logged alert
    const alertId = cryptoUUID();
    db.prepare(`
        INSERT INTO alerts (id, region_id, trigger_type, override_reason, target_category, status)
        VALUES (?, ?, ?, ?, ?, ?)
    `).run(alertId, 'reg_guwahati', 'AUTOMATIC', null, 'Critical', 'DISPATCHED');

    db.prepare(`
        INSERT INTO notification_log (id, alert_id, subscriber_id, phone, message, status, provider_response)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        cryptoUUID(),
        alertId,
        subscriberId1,
        '+919876500111',
        '[JalRakshak CRITICAL ALERT] Brahmaputra river level has reached CRITICAL status (49.88m). Evacuate low-lying areas immediately.',
        'SENT',
        'Twilio SID: SM9988776655'
    );

    saveDatabase();
    console.log('[Seed] Database successfully seeded and saved to disk!');
}

if (require.main === module) {
    seed().catch(err => {
        console.error('[Seed Error]', err);
        process.exit(1);
    });
}
