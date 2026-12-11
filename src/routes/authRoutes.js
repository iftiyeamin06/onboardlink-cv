import { Router } from 'express';
import * as authController from '../controllers/authController.js';

const router = Router(); // mounted at root in app.js

router.get('/login', authController.loginPage);
router.post('/api/auth/login', authController.login);
router.post('/logout', authController.logout);

export default router;
