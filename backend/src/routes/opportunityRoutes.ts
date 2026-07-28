import express from 'express';
import {
  getOpportunities,
  getOpportunity,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
} from '../controllers/opportunityController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.route('/').get(getOpportunities).post(createOpportunity);
router.route('/:id').get(getOpportunity).put(updateOpportunity).delete(deleteOpportunity);

export default router;
