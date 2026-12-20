const express = require('express');
const { body, param } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createAlertRule,
  listAlertRules,
  updateAlertRule,
  deleteAlertRule,
} = require('../controllers/alertController');

const router = express.Router();

router.use(authenticate);

router.get('/', listAlertRules);

router.post(
  '/',
  authorize('Administrator', 'Operator'),
  [
    body('resource').isMongoId().withMessage('Valid resource ID required'),
    body('metric').isIn(['cpu', 'memory', 'disk']).withMessage('Valid metric required'),
    body('operator').isIn(['gt', 'gte', 'lt', 'lte']).withMessage('Valid operator required'),
    body('threshold').isFloat({ min: 0, max: 100 }).withMessage('Threshold must be 0-100'),
    body('severity').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('enabled').optional().isBoolean(),
  ],
  createAlertRule
);

router.patch(
  '/:id',
  authorize('Administrator', 'Operator'),
  [param('id').isMongoId().withMessage('Invalid alert rule ID')],
  updateAlertRule
);

router.delete(
  '/:id',
  authorize('Administrator', 'Operator'),
  [param('id').isMongoId().withMessage('Invalid alert rule ID')],
  deleteAlertRule
);

module.exports = router;
