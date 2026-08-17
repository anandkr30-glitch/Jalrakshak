export interface RiskCalculationInput {
    rainfall_mm_24h: number;
    rainfall_mm_6h: number;
    river_level_m: number;
    warning_level_m: number;
    danger_level_m: number;
    prev_river_level_m?: number;
    weight_rainfall?: number;
    weight_river_level?: number;
    weight_rate_of_rise?: number;
}

export interface RiskCalculationResult {
    score: number;
    category: 'Low' | 'Medium' | 'High' | 'Critical';
    rainfallComponent: number;
    levelComponent: number;
    trendComponent: number;
}

export class RiskEngine {
    /**
     * Compute a dynamic multi-variable flood risk score (0 - 100)
     */
    public static calculateRisk(input: RiskCalculationInput): RiskCalculationResult {
        // Sanitize inputs
        const rain24h = Math.max(0, isNaN(input.rainfall_mm_24h) ? 0 : input.rainfall_mm_24h);
        const rain6h = Math.max(0, isNaN(input.rainfall_mm_6h) ? 0 : input.rainfall_mm_6h);
        const riverLevel = Math.max(0, isNaN(input.river_level_m) ? 0 : input.river_level_m);
        const warningLevel = input.warning_level_m > 0 ? input.warning_level_m : 10;
        const dangerLevel = input.danger_level_m > warningLevel ? input.danger_level_m : warningLevel + 1;
        const prevRiverLevel = input.prev_river_level_m ?? riverLevel;

        // Formula Weights (default to 0.45 level, 0.35 rain, 0.20 rate of rise)
        const wRain = input.weight_rainfall ?? 0.35;
        const wLevel = input.weight_river_level ?? 0.45;
        const wTrend = input.weight_rate_of_rise ?? 0.20;

        // 1. Calculate Level Score (0 - 100)
        let levelScore = 0;
        if (riverLevel <= warningLevel) {
            levelScore = (riverLevel / warningLevel) * 45;
        } else if (riverLevel <= dangerLevel) {
            const ratio = (riverLevel - warningLevel) / (dangerLevel - warningLevel);
            levelScore = 45 + ratio * 35; // 45 to 80
        } else {
            const excess = riverLevel - dangerLevel;
            levelScore = 80 + Math.min(20, (excess / 1.5) * 20); // 80 to 100
        }

        // 2. Calculate Rainfall Score (0 - 100)
        // 24h heavy rain threshold = 150mm; 6h deluge threshold = 50mm
        const rain24Score = Math.min(100, (rain24h / 150) * 100);
        const rain6Score = Math.min(100, (rain6h / 50) * 100);
        const rainScore = Math.min(100, rain24Score * 0.65 + rain6Score * 0.35);

        // 3. Calculate Rate of Rise (Trend) Score (0 - 100)
        const deltaMeters = riverLevel - prevRiverLevel;
        let trendScore = 0;
        if (deltaMeters > 0) {
            // Rapid rise of 0.3m per reading interval is considered critical
            trendScore = Math.min(100, (deltaMeters / 0.3) * 100);
        }

        // 4. Compute Weighted Total Score
        const totalWeight = wRain + wLevel + wTrend;
        const rawScore = (wRain * rainScore + wLevel * levelScore + wTrend * trendScore) / (totalWeight || 1);
        const finalScore = Math.min(100, Math.max(0, Math.round(rawScore)));

        // 5. Determine Risk Category
        let category: 'Low' | 'Medium' | 'High' | 'Critical' = 'Low';
        if (finalScore >= 75) {
            category = 'Critical';
        } else if (finalScore >= 50) {
            category = 'High';
        } else if (finalScore >= 25) {
            category = 'Medium';
        } else {
            category = 'Low';
        }

        return {
            score: finalScore,
            category,
            rainfallComponent: Math.round(rainScore),
            levelComponent: Math.round(levelScore),
            trendComponent: Math.round(trendScore)
        };
    }
}
