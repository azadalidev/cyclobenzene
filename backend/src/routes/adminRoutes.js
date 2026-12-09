import { Router } from 'express';
import { body } from 'express-validator';
import {
  getAdminOverview,
  listUsers,
  updateUserByAdmin,
  listAllShipments,
  deleteShipmentByAdmin,
  listAdminCouriers,
  createCourier,
  updateCourier,
  getApiConfigs,
  updateApiConfig,
  getApiLogs,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(protect, requireAdmin);

router.get('/overview', getAdminOverview);

router.get('/users', listUsers);
router.patch('/users/:id', updateUserByAdmin);

router.get('/shipments', listAllShipments);
router.delete('/shipments/:id', deleteShipmentByAdmin);

router.get('/couriers', listAdminCouriers);
router.post(
  '/couriers',
  [
    body('name').trim().notEmpty().withMessage('Courier name is required'),
    body('slug').trim().notEmpty().withMessage('Courier slug is required'),
    body('code').trim().notEmpty().withMessage('Courier code is required'),
  ],
  handleValidation,
  createCourier
);
router.patch('/couriers/:id', updateCourier);

router.get('/api-configs', getApiConfigs);
router.put('/api-configs/:providerKey', updateApiConfig);

router.get('/logs', getApiLogs);

export default router;
