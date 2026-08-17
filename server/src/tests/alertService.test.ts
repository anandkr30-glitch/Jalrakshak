import { describe, it, expect, beforeAll } from 'vitest';
import db, { initDatabaseAsync } from '../db';
import { AlertService } from '../services/alertService';

describe('AlertService Integration Tests', () => {
    beforeAll(async () => {
        await initDatabaseAsync();
        // Clear & seed a test region
        db.prepare('DELETE FROM notification_log').run();
        db.prepare('DELETE FROM alerts').run();
        db.prepare('DELETE FROM subscribers').run();
        db.prepare('DELETE FROM regions WHERE id = "test_reg"').run();

        db.prepare(`
            INSERT INTO regions (id, name, state, code, latitude, longitude, river_name, warning_level_m, danger_level_m)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).run('test_reg', 'Test River Basin', 'Test State', 'TEST-01', 20.0, 80.0, 'Test River', 10.0, 12.0);

        db.prepare(`
            INSERT INTO subscribers (id, phone, region_id, language, opt_in_consent)
            VALUES (?, ?, ?, ?, 1)
        `).run('sub_test_1', '+919999988888', 'test_reg', 'en');
    });

    it('should not dispatch alert for Low or Medium risk', async () => {
        const dispatched = await AlertService.evaluateAndDispatchAlerts('test_reg', 'Low', 20);
        expect(dispatched).toBe(false);
    });

    it('should dispatch alert when risk transitions to High or Critical', async () => {
        const dispatched = await AlertService.evaluateAndDispatchAlerts('test_reg', 'High', 65);
        expect(dispatched).toBe(true);

        const alert = db.prepare('SELECT * FROM alerts WHERE region_id = "test_reg" ORDER BY created_at DESC LIMIT 1').get() as any;
        expect(alert).toBeDefined();
        expect(alert.target_category).toBe('High');

        const log = db.prepare('SELECT * FROM notification_log WHERE alert_id = ?').get(alert.id) as any;
        expect(log).toBeDefined();
        expect(log.phone).toBe('+919999988888');
    });

    it('should suppress duplicate alert within 2-hour cooldown period', async () => {
        const dispatched = await AlertService.evaluateAndDispatchAlerts('test_reg', 'High', 68);
        expect(dispatched).toBe(false);
    });
});
