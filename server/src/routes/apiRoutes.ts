import { Router } from 'express';
import {
    registerUser,
    loginUser,
    getCurrentUser,
    getRegions,
    createRegion,
    updateRegion,
    updateRegionWeights,
    getRegionReadingHistory,
    ingestRiverReading,
    triggerWeatherIngestion,
    subscribeSMS,
    getAlertLogs,
    overrideAlert,
    getUserLocations,
    addUserLocation,
    deleteUserLocation,
    getCitizenNotificationLogs,
    getGovernmentResources,
    getGatewayConfig,
    setGatewayConfig,
    getDynamicLocationRisk,
    submitSosReport,
    getActiveSosReports,
    updateSosStatus,
    exportAuditLogsCsv
} from '../controllers/apiControllers';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = Router();

// --- Auth Routes ---
router.post('/auth/register', registerUser);
router.post('/auth/login', loginUser);
router.get('/auth/me', authenticateToken, getCurrentUser);

// --- Public / General Region Routes ---
router.get('/regions', getRegions);
router.get('/readings/:regionId/history', getRegionReadingHistory);
router.get('/resources', getGovernmentResources);
router.post('/subscribers/subscribe', subscribeSMS);
router.post('/locations/dynamic-risk', getDynamicLocationRisk);
router.get('/gateway/config', getGatewayConfig);
router.post('/gateway/config', authenticateToken, requireRole('admin'), setGatewayConfig);

// --- Citizen SOS Emergency Routes ---
router.post('/sos/report', submitSosReport);
router.get('/sos/active', getActiveSosReports);
router.put('/sos/:id/status', authenticateToken, requireRole('admin'), updateSosStatus);

// --- River Gauge Ingestion ---
router.post('/readings/ingest/river', ingestRiverReading);
router.post('/ingest/trigger', triggerWeatherIngestion);

// --- Protected Citizen Routes ---
router.get('/user/locations', authenticateToken, getUserLocations);
router.post('/user/locations', authenticateToken, addUserLocation);
router.delete('/user/locations/:id', authenticateToken, deleteUserLocation);
router.get('/user/notifications', authenticateToken, getCitizenNotificationLogs);

// --- Protected Official / Admin Routes ---
router.post('/regions', authenticateToken, requireRole('admin'), createRegion);
router.put('/regions/:id', authenticateToken, requireRole('admin'), updateRegion);
router.put('/regions/:id/weights', authenticateToken, requireRole('admin'), updateRegionWeights);
router.get('/alerts/logs', authenticateToken, requireRole('admin'), getAlertLogs);
router.get('/alerts/export-csv', authenticateToken, requireRole('admin'), exportAuditLogsCsv);
router.post('/alerts/override', authenticateToken, requireRole('admin'), overrideAlert);

export default router;
