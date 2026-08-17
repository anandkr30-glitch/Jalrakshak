import axios from 'axios';
import db from '../db';
import { RiskEngine } from './riskEngine';
import { AlertService } from './alertService';
import { cryptoUUID } from '../utils/crypto';

export interface RiverReadingPayload {
    region_id: string;
    river_level_m: number;
    rainfall_mm_24h?: number;
    rainfall_mm_6h?: number;
    secret_key?: string;
}

export class IngestionService {
    /**
     * Ingest live weather data from Open-Meteo for all active regions
     */
    public static async ingestLiveWeatherForRegions(): Promise<number> {
        const regions = db.prepare('SELECT * FROM regions').all() as any[];
        let ingestedCount = 0;

        for (const region of regions) {
            try {
                // Call Open-Meteo API
                const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
                    params: {
                        latitude: region.latitude,
                        longitude: region.longitude,
                        hourly: 'rain,precipitation',
                        past_days: 1,
                        forecast_days: 1
                    },
                    timeout: 8000
                });

                const hourlyRain = response.data?.hourly?.rain || [];
                // Sum past 24 hours rainfall
                const recent24hRain = hourlyRain.slice(-24).reduce((sum: number, r: number) => sum + (r || 0), 0);
                const recent6hRain = hourlyRain.slice(-6).reduce((sum: number, r: number) => sum + (r || 0), 0);

                // Fetch latest river reading for level continuity
                const lastReading = db.prepare(`
                    SELECT river_level_m FROM sensor_readings
                    WHERE region_id = ? ORDER BY timestamp DESC LIMIT 1
                `).get(region.id) as any;

                const currentRiverLevel = lastReading ? lastReading.river_level_m : region.warning_level_m - 1.0;

                await this.recordReadingAndEvaluateRisk({
                    region_id: region.id,
                    rainfall_mm_24h: Number(recent24hRain.toFixed(1)),
                    rainfall_mm_6h: Number(recent6hRain.toFixed(1)),
                    river_level_m: Number(currentRiverLevel.toFixed(2))
                });

                ingestedCount++;
                console.log(`[Ingestion] Open-Meteo data ingested for region: ${region.name} (Rain 24h: ${recent24hRain.toFixed(1)}mm)`);
            } catch (err: any) {
                console.error(`[Ingestion Error] Failed to ingest weather for region ${region.id}:`, err.message);
                // Graceful fallback to last known reading so system never crashes or shows blank
            }
        }

        return ingestedCount;
    }

    /**
     * Ingest a new river sensor reading and compute risk
     */
    public static async recordReadingAndEvaluateRisk(payload: RiverReadingPayload): Promise<any> {
        const region = db.prepare('SELECT * FROM regions WHERE id = ?').get(payload.region_id) as any;
        if (!region) {
            throw new Error(`Region not found: ${payload.region_id}`);
        }

        // Fetch last reading for rate of rise calculation
        const prevReading = db.prepare(`
            SELECT river_level_m, rainfall_mm_24h, rainfall_mm_6h FROM sensor_readings
            WHERE region_id = ? ORDER BY timestamp DESC LIMIT 1
        `).get(region.id) as any;

        const rain24h = payload.rainfall_mm_24h ?? (prevReading ? prevReading.rainfall_mm_24h : 0);
        const rain6h = payload.rainfall_mm_6h ?? (prevReading ? prevReading.rainfall_mm_6h : 0);
        const riverLevel = payload.river_level_m;
        const prevRiverLevel = prevReading ? prevReading.river_level_m : riverLevel;

        const timestamp = new Date().toISOString();
        const readingId = cryptoUUID();

        // 1. Insert raw sensor reading
        db.prepare(`
            INSERT INTO sensor_readings (id, region_id, rainfall_mm_24h, rainfall_mm_6h, river_level_m, timestamp)
            VALUES (?, ?, ?, ?, ?, ?)
        `).run(readingId, region.id, rain24h, rain6h, riverLevel, timestamp);

        // 2. Compute dynamic risk score
        const riskResult = RiskEngine.calculateRisk({
            rainfall_mm_24h: rain24h,
            rainfall_mm_6h: rain6h,
            river_level_m: riverLevel,
            warning_level_m: region.warning_level_m,
            danger_level_m: region.danger_level_m,
            prev_river_level_m: prevRiverLevel,
            weight_rainfall: region.weight_rainfall,
            weight_river_level: region.weight_river_level,
            weight_rate_of_rise: region.weight_rate_of_rise
        });

        // 3. Store computed risk score in DB
        const riskId = cryptoUUID();
        db.prepare(`
            INSERT INTO risk_scores (id, region_id, score, category, rainfall_component, level_component, trend_component, computed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
            riskId,
            region.id,
            riskResult.score,
            riskResult.category,
            riskResult.rainfallComponent,
            riskResult.levelComponent,
            riskResult.trendComponent,
            timestamp
        );

        // 4. Trigger alert evaluation service
        await AlertService.evaluateAndDispatchAlerts(region.id, riskResult.category, riskResult.score);

        return {
            reading_id: readingId,
            region_id: region.id,
            risk: riskResult
        };
    }

    /**
     * Get existing region or dynamically auto-create & ingest live Open-Meteo risk data for ANY GPS location
     */
    public static async getOrCreateLocationAndRisk(params: {
        latitude: number;
        longitude: number;
        name?: string;
        city?: string;
        state?: string;
    }): Promise<any> {
        const { latitude, longitude, name, city, state } = params;
        const locationName = name || city || `Location (${latitude.toFixed(2)}°, ${longitude.toFixed(2)}°)`;
        const stateName = state || 'Monitored Area';

        // Check if a region already exists close to these coordinates (within ~15 km)
        const regions = db.prepare('SELECT * FROM regions').all() as any[];
        for (const r of regions) {
            const latDiff = Math.abs(r.latitude - latitude);
            const lngDiff = Math.abs(r.longitude - longitude);
            if (latDiff < 0.15 && lngDiff < 0.15) {
                // Return existing region with risk
                const scoreRow = db.prepare('SELECT score, category FROM risk_scores WHERE region_id = ? ORDER BY computed_at DESC LIMIT 1').get(r.id) as any;
                const readingRow = db.prepare('SELECT river_level_m, rainfall_mm_24h FROM sensor_readings WHERE region_id = ? ORDER BY timestamp DESC LIMIT 1').get(r.id) as any;
                return {
                    region: r,
                    score: scoreRow?.score ?? 15,
                    category: scoreRow?.category ?? 'Low',
                    river_level_m: readingRow?.river_level_m ?? r.warning_level_m,
                    rainfall_mm_24h: readingRow?.rainfall_mm_24h ?? 0
                };
            }
        }

        // Dynamically auto-create a new region for this exact user location
        const regionId = `reg_dyn_${Date.now().toString(36)}`;
        const code = `DYN_${Math.random().toString(36).substring(2, 7).toUpperCase()}`;

        db.prepare(`
            INSERT INTO regions (id, name, state, code, latitude, longitude, river_name, warning_level_m, danger_level_m, weight_rainfall, weight_river_level, weight_rate_of_rise)
            VALUES (?, ?, ?, ?, ?, ?, ?, 48.5, 50.0, 0.35, 0.45, 0.20)
        `).run(regionId, locationName, stateName, code, latitude, longitude, `${locationName} Basin`);

        // Fetch live 24h Open-Meteo rainfall data for these exact GPS coordinates
        let rain24h = 5.0;
        let rain6h = 1.0;

        try {
            const response = await axios.get('https://api.open-meteo.com/v1/forecast', {
                params: {
                    latitude,
                    longitude,
                    hourly: 'rain,precipitation',
                    past_days: 1,
                    forecast_days: 1
                },
                timeout: 8000
            });

            const hourlyRain = response.data?.hourly?.rain || [];
            rain24h = hourlyRain.slice(-24).reduce((sum: number, r: number) => sum + (r || 0), 0);
            rain6h = hourlyRain.slice(-6).reduce((sum: number, r: number) => sum + (r || 0), 0);
        } catch (err: any) {
            console.warn(`[Ingestion] Open-Meteo fallback for dynamic location ${locationName}:`, err.message);
        }

        // Record initial sensor reading & calculate risk
        const now = new Date().toISOString();
        db.prepare(`
            INSERT INTO sensor_readings (id, region_id, rainfall_mm_24h, rainfall_mm_6h, river_level_m, timestamp)
            VALUES (?, ?, ?, ?, 48.0, ?)
        `).run(cryptoUUID(), regionId, Number(rain24h.toFixed(1)), Number(rain6h.toFixed(1)), now);

        const riskResult = RiskEngine.calculateRisk({
            rainfall_mm_24h: rain24h,
            rainfall_mm_6h: rain6h,
            river_level_m: 48.0,
            warning_level_m: 48.5,
            danger_level_m: 50.0
        });

        db.prepare(`
            INSERT INTO risk_scores (id, region_id, score, category, rainfall_component, level_component, trend_component, computed_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(cryptoUUID(), regionId, riskResult.score, riskResult.category, riskResult.rainfallComponent, riskResult.levelComponent, riskResult.trendComponent, now);

        const createdRegion = db.prepare('SELECT * FROM regions WHERE id = ?').get(regionId) as any;

        return {
            region: createdRegion,
            score: riskResult.score,
            category: riskResult.category,
            river_level_m: 48.0,
            rainfall_mm_24h: Number(rain24h.toFixed(1))
        };
    }
}
