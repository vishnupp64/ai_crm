import express from 'express';
import {
  summarizeConversationHandler,
  generateFollowUpEmailHandler,
  analyzeSentimentHandler,
  predictOpportunityHandler,
  suggestNextActionHandler,
  summarizeCustomerHandler,
  runAllAIFunctions,
} from '../controllers/aiController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.post('/summarize-conversation', summarizeConversationHandler);
router.post('/generate-followup-email', generateFollowUpEmailHandler);
router.post('/analyze-sentiment', analyzeSentimentHandler);
router.post('/predict-opportunity', predictOpportunityHandler);
router.post('/suggest-next-action', suggestNextActionHandler);
router.post('/summarize-customer', summarizeCustomerHandler);
router.post('/run-all', runAllAIFunctions);

export default router;
