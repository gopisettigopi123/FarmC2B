const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { list, markRead } = require('../controllers/notificationController');

router.get('/', protect, list);
router.patch('/:id/read', protect, markRead);

module.exports = router;
