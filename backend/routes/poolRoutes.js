const express = require('express');
const router = express.Router();
const {
  getPools,
  getPoolById,
  createPool,
  contributeToPool,
  updatePoolStatus,
} = require('../controllers/poolController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload'); // Adjust if needed to correctly reference your upload middleware

// Public routes for browsing pools
router.route('/').get(getPools);
router.route('/:id').get(getPoolById);

// Protected routes (Farmers only)
router.route('/').post(protect, authorize('farmer'), upload.array('images', 5), createPool);
router.route('/:id/contribute').post(protect, authorize('farmer'), contributeToPool);
router.route('/:id/status').patch(protect, authorize('farmer', 'admin'), updatePoolStatus);

module.exports = router;
