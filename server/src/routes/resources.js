const express = require('express');
const { body, param } = require('express-validator');
const { authenticate, authorize, requireOwnershipOrAdmin } = require('../middleware/auth');
const {
  createResource,
  listResources,
  getResource,
  updateResource,
  deactivateResource,
  provisionAgent,
} = require('../controllers/resourceController');

const router = express.Router();

router.use(authenticate);

router.get('/', listResources);

router.post(
  '/',
  [
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('hostname').trim().notEmpty().withMessage('Hostname is required'),
    body('os').optional().trim(),
  ],
  createResource
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid resource ID')],
  requireOwnershipOrAdmin,
  getResource
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid resource ID'),
    body('name').optional().trim().notEmpty(),
    body('hostname').optional().trim().notEmpty(),
    body('os').optional().trim(),
    body('status').optional().isIn(['online', 'offline', 'inactive']),
  ],
  requireOwnershipOrAdmin,
  updateResource
);

router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid resource ID')],
  requireOwnershipOrAdmin,
  deactivateResource
);

router.post(
  '/:id/provision',
  [param('id').isMongoId().withMessage('Invalid resource ID')],
  authorize('Administrator', 'Operator'),
  requireOwnershipOrAdmin,
  provisionAgent
);

module.exports = router;
