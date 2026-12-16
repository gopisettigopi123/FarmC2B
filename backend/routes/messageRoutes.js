const express = require('express');
const router = express.Router();
const {
  getConversation, sendMessage, getConversations, respondToOffer, sendVoiceMessage, sendAttachment
} = require('../controllers/messageController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/conversations', protect, getConversations);
router.get('/:userId', protect, getConversation);
router.get('/:userId/:productId', protect, getConversation);
router.post('/', protect, sendMessage);
router.post('/voice', protect, upload.single('voice'), sendVoiceMessage);
router.post('/attachment', protect, upload.single('attachment'), sendAttachment);
router.put('/:id/offer', protect, respondToOffer);

module.exports = router;
