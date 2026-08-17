import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import cron from 'node-cron';
import db, { initDatabaseAsync } from './db';
import { seed } from './db/seed';
import apiRoutes from './routes/apiRoutes';
import { IngestionService } from './services/ingestionService';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({ origin: '*' }));
app.use(express.json());

async function startServer() {
    // Initialize Wasm SQLite Database
    await initDatabaseAsync();

    try {
        const regionCount = db.prepare('SELECT count(*) as count FROM regions').get() as any;
        if (!regionCount || regionCount.count === 0) {
            console.log('[Server Startup] Database empty. Seeding initial data...');
            await seed();
        }
    } catch (err) {
        console.log('[Server Startup] Tables missing. Auto-seeding initial database schema & data...');
        await seed();
    }

    app.get('/', (req, res) => {
        res.json({
            status: 'online',
            service: 'JalRakshak Flood Early-Warning API Server',
            version: '1.0.0',
            health: '/health',
            api: '/api/v1'
        });
    });

    app.get('/health', (req, res) => {
        res.json({ status: 'ok', service: 'JalRakshak API', timestamp: new Date().toISOString() });
    });

    app.use('/api/v1', apiRoutes);

    cron.schedule('*/15 * * * *', async () => {
        console.log('[Cron Job] Executing scheduled Open-Meteo weather ingestion...');
        try {
            await IngestionService.ingestLiveWeatherForRegions();
        } catch (err: any) {
            console.error('[Cron Job Error]', err.message);
        }
    });

    app.listen(PORT, () => {
        console.log(`=======================================================`);
        console.log(`  🌊 JalRakshak Flood Early-Warning Server Running`);
        console.log(`  Listening on: http://localhost:${PORT}`);
        console.log(`  API Base URL: http://localhost:${PORT}/api/v1`);
        console.log(`=======================================================`);
    });
}

startServer().catch(err => {
    console.error('[Server Startup Error]', err);
});

export default app;
