import { Router } from 'express';
import { geoMatchHandler, listCountries } from '../controllers/geoController.js';

const router = Router();

router.get('/countries', listCountries);
router.post('/analyze', geoMatchHandler);

export default router;
