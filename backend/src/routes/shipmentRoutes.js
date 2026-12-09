import { Router } from 'express';
import { body } from 'express-validator';
import {
  getDashboardStats,
  listUserShipments,
  getShipmentDetail,
  refreshShipment,
  deleteShipment,
  exportShipmentsCsv,
  getCreationProviderStatus,
  createShipmentHandler,
} from '../controllers/shipmentController.js';
import { protect } from '../middleware/auth.js';
import { handleValidation } from '../middleware/validate.js';

const router = Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/export', exportShipmentsCsv);
router.get('/creation-status', getCreationProviderStatus);
router.get('/', listUserShipments);
router.post(
  '/',
  [
    body('sender.name').trim().notEmpty().withMessage('Sender name is required'),
    body('sender.street1').trim().notEmpty().withMessage('Sender street address is required'),
    body('sender.city').trim().notEmpty().withMessage('Sender city is required'),
    body('sender.country').trim().isLength({ min: 2, max: 3 }).withMessage('Sender country code is required'),
    body('receiver.name').trim().notEmpty().withMessage('Receiver name is required'),
    body('receiver.street1').trim().notEmpty().withMessage('Receiver street address is required'),
    body('receiver.city').trim().notEmpty().withMessage('Receiver city is required'),
    body('receiver.country').trim().isLength({ min: 2, max: 3 }).withMessage('Receiver country code is required'),
    body('parcel.weight').isFloat({ gt: 0 }).withMessage('Parcel weight must be greater than 0'),
  ],
  handleValidation,
  createShipmentHandler
);
router.get('/:id', getShipmentDetail);
router.post('/:id/refresh', refreshShipment);
router.delete('/:id', deleteShipment);

export default router;
