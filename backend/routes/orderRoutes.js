const express = require('express');
const router = express.Router();
const {
  placeOrder, getMyOrders, getOrder, updateOrderStatus, getFarmerStats, releaseEscrow
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, authorize('buyer'), placeOrder);
router.get('/stats/farmer', protect, authorize('farmer'), getFarmerStats);
router.get('/', protect, getMyOrders);
router.get('/:id', protect, getOrder);
router.put('/:id/status', protect, updateOrderStatus);
router.post('/:id/release-escrow', protect, releaseEscrow);

module.exports = router;
