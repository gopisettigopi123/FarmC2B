const express = require('express');
const router = express.Router();
const { createReview, getFarmerReviews, getFarmerProfile, getProductReviews } = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

router.post('/', protect, authorize('buyer'), createReview);
router.get('/farmer/:farmerId', getFarmerReviews);
router.get('/product/:productId', getProductReviews);
router.get('/farmer-profile/:farmerId', getFarmerProfile);

module.exports = router;
