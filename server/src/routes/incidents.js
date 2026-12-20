const express = require('express');
const { body, param } = require('express-validator');
const { authenticate } = require('../middleware/auth');
const { createIncident, listIncidents, updateIncident } = require('../controllers/incidentController');

const router = express.Router();

router.use(authenticate);

router.get('/', listIncidents);

router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').optional().trim(),
    body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('status').optional().isIn(['Open', 'Acknowledged', 'In Progress', 'Resolved', 'Closed']),
    body('resource').optional().isMongoId().withMessage('Invalid resource ID'),
    body('alert').optional().isMongoId().withMessage('Invalid alert ID'),
  ],
  createIncident
);

router.patch(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid incident ID'),
    body('title').optional().trim().notEmpty(),
    body('description').optional().trim(),
    body('priority').optional().isIn(['low', 'medium', 'high', 'critical']),
    body('status').optional().isIn(['Open', 'Acknowledged', 'In Progress', 'Resolved', 'Closed']),
    body('assignee').optional().isMongoId().withMessage('Invalid assignee ID'),
    body('resolutionNotes').optional().trim(),
  ],
  updateIncident
);

module.exports = router;
