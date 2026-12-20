const express = require('express');
const { body, param } = require('express-validator');
const { authenticate, authorize, requireOwnershipOrAdmin } = require('../middleware/auth');
const { ingest, getMetrics, agentIngest } = require('../controllers/monitoringController');

const router = express.Router();

// Agent ingestion (authenticated via agent token in header)
router.post(
  '/ingest',
  [
    body('resourceId').isMongoId().withMessage('Valid resource ID required'),
    body('cpu').isFloat({ min: 0, max: 100 }).withMessage('CPU must be 0-100'),
    body('memory').isFloat({ min: 0, max: 100 }).withMessage('Memory must be 0-100'),
    body('disk').isFloat({ min: 0, max: 100 }).withMessage('Disk must be 0-100'),
    body('hostname').trim().notEmpty().withMessage('Hostname is required'),
    body('collectedAt').isISO8601().withMessage('Valid collectedAt timestamp required'),
  ],
  agentIngest
);

// User metric history
router.get(
  '/resources/:id/metrics',
  authenticate,
  [
    param('id').isMongoId().withMessage('Invalid resource ID'),
  ],
  requireOwnershipOrAdmin,
  getMetrics
);

// Manual metric submission (for testing/demo)
router.post(
  '/',
  authenticate,
  [
    body('resourceId').isMongoId().withMessage('Valid resource ID required'),
    body('cpu').isFloat({ min: 0, max: 100 }),
    body('memory').isFloat({ min: 0, max: 100 }),
    body('disk').isFloat({ min: 0, max: 100 }),
    body('hostname').trim().notEmpty(),
    body('collectedAt').isISO8601(),
  ],
  requireOwnershipOrAdmin,
  ingest
);

module.exports = router;
