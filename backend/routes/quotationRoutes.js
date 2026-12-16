const express = require('express');
const {
  getMyQuotations,
  getQuotation,
  createQuotation,
  respondToQuotation,
  convertQuotationToOrder,
} = require('../controllers/quotationController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/mine', protect, getMyQuotations);
router.post('/', protect, createQuotation);
router.post('/:id/respond', protect, respondToQuotation);
router.post('/:id/convert', protect, authorize('buyer'), convertQuotationToOrder);
router.get('/:id', protect, getQuotation);

module.exports = router;
