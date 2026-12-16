const express = require('express');
const router = express.Router();
const {
  getProducts, getProduct, createProduct, updateProduct, deleteProduct,
  getMyProducts, getFeaturedProducts,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.get('/featured', getFeaturedProducts);
router.get('/my-products', protect, authorize('farmer'), getMyProducts);
router.get('/', getProducts);
router.get('/:id', getProduct);
router.post('/', protect, authorize('farmer'), upload.array('images', 5), createProduct);
router.put('/:id', protect, authorize('farmer'), upload.array('images', 5), updateProduct);
router.delete('/:id', protect, authorize('farmer'), deleteProduct);

module.exports = router;
