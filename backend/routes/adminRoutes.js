const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const { getOverview, listUsers, updateUser, moderateProduct, listActivity } = require('../controllers/adminController');

router.use(protect, authorize('admin'));
router.get('/overview', getOverview);
router.get('/users', listUsers);
router.patch('/users/:id', updateUser);
router.patch('/products/:id/moderate', moderateProduct);
router.get('/activity', listActivity);

module.exports = router;
