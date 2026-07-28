import express from 'express';
import {
  getDashboardStats,
  getPipelineData,
  getMonthlyRevenue,
  getCustomerGrowth,
  getSentimentDistribution,
  getDealStatusBreakdown,
} from '../controllers/dashboardController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.get('/stats', getDashboardStats);
router.get('/pipeline', getPipelineData);
router.get('/monthly-revenue', getMonthlyRevenue);
router.get('/customer-growth', getCustomerGrowth);
router.get('/sentiment', getSentimentDistribution);
router.get('/deal-status', getDealStatusBreakdown);

export default router;
