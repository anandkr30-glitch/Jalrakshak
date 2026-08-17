import { describe, it, expect } from 'vitest';
import { RiskEngine } from '../services/riskEngine';

describe('RiskEngine Unit Tests', () => {
    it('should compute Low risk under normal dry conditions', () => {
        const result = RiskEngine.calculateRisk({
            rainfall_mm_24h: 0,
            rainfall_mm_6h: 0,
            river_level_m: 40.0,
            warning_level_m: 48.5,
            danger_level_m: 49.68
        });

        expect(result.score).toBeLessThan(30);
        expect(result.category).toBe('Low');
    });

    it('should compute Critical risk when river breaches danger level with heavy rain', () => {
        const result = RiskEngine.calculateRisk({
            rainfall_mm_24h: 180,
            rainfall_mm_6h: 60,
            river_level_m: 50.2, // Exceeds 49.68
            warning_level_m: 48.5,
            danger_level_m: 49.68,
            prev_river_level_m: 49.8
        });

        expect(result.score).toBeGreaterThanOrEqual(75);
        expect(result.category).toBe('Critical');
    });

    it('should handle zero or negative edge cases gracefully', () => {
        const result = RiskEngine.calculateRisk({
            rainfall_mm_24h: -10,
            rainfall_mm_6h: NaN,
            river_level_m: 0,
            warning_level_m: 0,
            danger_level_m: 0
        });

        expect(result.score).toBeGreaterThanOrEqual(0);
        expect(result.score).toBeLessThanOrEqual(100);
        expect(['Low', 'Medium', 'High', 'Critical']).includes(result.category);
    });

    it('should account for rapid river rate of rise (trend)', () => {
        const normalResult = RiskEngine.calculateRisk({
            rainfall_mm_24h: 20,
            rainfall_mm_6h: 5,
            river_level_m: 45.0,
            warning_level_m: 48.5,
            danger_level_m: 49.68,
            prev_river_level_m: 45.0
        });

        const rapidRiseResult = RiskEngine.calculateRisk({
            rainfall_mm_24h: 20,
            rainfall_mm_6h: 5,
            river_level_m: 45.4, // +0.4m rise
            warning_level_m: 48.5,
            danger_level_m: 49.68,
            prev_river_level_m: 45.0
        });

        expect(rapidRiseResult.score).toBeGreaterThan(normalResult.score);
        expect(rapidRiseResult.trendComponent).toBe(100);
    });
});
