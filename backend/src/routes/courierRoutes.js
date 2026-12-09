import { Router } from 'express';
import { listCouriers } from '../controllers/courierController.js';

const router = Router();

router.get('/', listCouriers);

export default router;
