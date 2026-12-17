const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const { createPurchaseRequests, getMyPurchaseRequests, getPurchaseRequest, updatePurchaseRequestStatus } = require('../controllers/purchaseRequestController');

const router = express.Router();
router.get('/', protect, authorize('buyer', 'farmer'), getMyPurchaseRequests);
router.post('/', protect, authorize('buyer'), createPurchaseRequests);
router.get('/:id', protect, authorize('buyer', 'farmer'), getPurchaseRequest);
router.patch('/:id/status', protect, authorize('buyer', 'farmer'), updatePurchaseRequestStatus);
module.exports = router;
