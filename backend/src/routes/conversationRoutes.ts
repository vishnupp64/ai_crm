import express from 'express';
import {
  getConversations,
  getConversation,
  createConversation,
  updateConversation,
  deleteConversation,
} from '../controllers/conversationController';
import { protect } from '../middleware/authMiddleware';

const router = express.Router();

router.use(protect);

router.route('/').get(getConversations).post(createConversation);
router.route('/:id').get(getConversation).put(updateConversation).delete(deleteConversation);

export default router;
