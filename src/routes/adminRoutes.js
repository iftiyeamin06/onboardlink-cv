import { Router } from 'express';
import * as adminController from '../controllers/adminController.js';
import { authenticateToken, requireRole } from '../middlewares/authMiddleware.js';

const router = Router();

// Mounted at /admin in app.js. Every admin route requires a valid JWT with the admin role.
router.use(authenticateToken, requireRole('admin'));
router.get('/submissions', adminController.listSubmissions);

export default router;
