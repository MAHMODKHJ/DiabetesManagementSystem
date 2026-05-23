import { Router } from 'express';
import { getDashboardSummary, generateReport } from '../controllers/reportController';
import { protect } from '../middleware/auth';

const router = Router();

router.use(protect);

router.get('/dashboard', getDashboardSummary);
router.get('/generate', generateReport);

export default router;
