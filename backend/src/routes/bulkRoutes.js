import { Router } from 'express';
import multer from 'multer';
import {
  submitManualBulk,
  submitCsvBulk,
  getBulkJob,
  listUserBulkJobs,
  exportBulkJobCsv,
} from '../controllers/bulkController.js';
import { optionalAuth, protect } from '../middleware/auth.js';
import { bulkTrackingLimiter } from '../middleware/rateLimiter.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 }, // 2 MB CSV max
  fileFilter: (_req, file, cb) => {
    const allowed =
      file.mimetype === 'text/csv' ||
      file.mimetype === 'application/vnd.ms-excel' ||
      file.mimetype === 'text/plain' ||
      file.originalname.toLowerCase().endsWith('.csv');
    if (!allowed) {
      return cb(new Error('Only CSV files are accepted for bulk tracking uploads.'));
    }
    return cb(null, true);
  },
});

router.post('/manual', bulkTrackingLimiter, optionalAuth, submitManualBulk);
router.post('/csv', bulkTrackingLimiter, optionalAuth, upload.single('file'), submitCsvBulk);
router.get('/history', protect, listUserBulkJobs);
router.get('/:id', optionalAuth, getBulkJob);
router.get('/:id/export', optionalAuth, exportBulkJobCsv);

export default router;
