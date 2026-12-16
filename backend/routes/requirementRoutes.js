const express = require('express');
const {
  getRequirements,
  getRequirement,
  createRequirement,
  closeRequirement,
  getRequirementQuotations,
} = require('../controllers/requirementController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.get('/', getRequirements);
router.post('/', protect, authorize('buyer'), createRequirement);
router.get('/:id/quotations', protect, getRequirementQuotations);
router.get('/:id', getRequirement);
router.patch('/:id/close', protect, authorize('buyer'), closeRequirement);

module.exports = router;
