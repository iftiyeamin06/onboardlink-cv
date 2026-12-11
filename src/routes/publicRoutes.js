import { Router } from 'express';
import * as homeController from '../controllers/homeController.js';
import * as pageController from '../controllers/pageController.js';

const router = Router();

router.get('/health', homeController.health);
router.get('/', homeController.home);
router.get('/w/:token', pageController.renderClientForm);
router.post('/api/submit/:token', pageController.submitOnboarding); // handler is asyncHandler-wrapped

export default router;
