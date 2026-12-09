import { Router } from 'express';
import {
  trackShipmentsHandler,
  detectCourierHandler,
  getDemoSamples,
} from '../controllers/trackingController.js';
import { optionalAuth } from '../middleware/auth.js';
import { trackingLimiter } from '../middleware/rateLimiter.js';

const router = Router();

router.post('/', trackingLimiter, optionalAuth, trackShipmentsHandler);
router.get('/detect', detectCourierHandler);
router.post('/detect', detectCourierHandler);
router.get('/demo-samples', getDemoSamples);

export default router;
