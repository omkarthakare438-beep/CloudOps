const express = require('express');
const { body, param } = require('express-validator');
const { authenticate, authorize } = require('../middleware/auth');
const {
  createAlertRule,
  listAlertRules,
  updateAlertRule,
  deleteAlertRule,
  listAlerts,
  acknowledgeAlert,
  resolveAlert,
} = require('../controllers/alertController');

const router = express.Router();

router.use(authenticate);

// Alert rules
router.get('/alert-rules', listAlertRules);

router.post(
  '/alert-rules',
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
  '/alert-rules/:id',
  authorize('Administrator', 'Operator'),
  [param('id').isMongoId().withMessage('Invalid alert rule ID')],
  updateAlertRule
);

router.delete(
  '/alert-rules/:id',
  authorize('Administrator', 'Operator'),
  [param('id').isMongoId().withMessage('Invalid alert rule ID')],
  deleteAlertRule
);

// Alerts
router.get('/alerts', listAlerts);

router.patch(
  '/alerts/:id/acknowledge',
  [param('id').isMongoId().withMessage('Invalid alert ID')],
  acknowledgeAlert
);

router.patch(
  '/alerts/:id/resolve',
  [param('id').isMongoId().withMessage('Invalid alert ID')],
  resolveAlert
);

module.exports = router;
