const express = require('express');
const router = express.Router();
const { register, login, getMe, updateProfile, changePassword, requestPasswordReset, resetPasswordWithOtp, saveSeller, removeSavedSeller, getSavedSellers, saveCustomer, removeSavedCustomer, getSavedCustomers } = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');
const { authLimiter } = require('../middleware/rateLimiter');

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/forgot-password', authLimiter, requestPasswordReset);
router.post('/reset-password', authLimiter, resetPasswordWithOtp);
router.get('/me', protect, getMe);
router.put('/profile', protect, upload.single('avatar'), updateProfile);
router.put('/change-password', protect, changePassword);

// Saved Sellers routes (buyer only realistically, but protected)
router.post('/save-seller/:sellerId', protect, saveSeller);
router.delete('/remove-seller/:sellerId', protect, removeSavedSeller);
router.get('/saved-sellers', protect, getSavedSellers);

// Saved Customers routes (farmer only, but protected)
router.post('/save-customer/:customerId', protect, saveCustomer);
router.delete('/remove-customer/:customerId', protect, removeSavedCustomer);
router.get('/saved-customers', protect, getSavedCustomers);

module.exports = router;
