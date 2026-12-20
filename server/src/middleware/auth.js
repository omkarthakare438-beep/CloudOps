const jwt = require('jsonwebtoken');
const RefreshToken = require('../models/RefreshToken');
const { JWT_ACCESS_SECRET } = require('../config/env');

const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Access token required' },
      });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_ACCESS_SECRET);

    req.user = {
      id: decoded.userId,
      email: decoded.email,
      role: decoded.role,
    };

    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        error: { code: 'TOKEN_EXPIRED', message: 'Access token expired' },
      });
    }
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHENTICATED', message: 'Invalid access token' },
    });
  }
};

const authorize = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: { code: 'UNAUTHENTICATED', message: 'Authentication required' },
      });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Insufficient permissions' },
      });
    }
    next();
  };
};

const requireOwnershipOrAdmin = async (req, res, next) => {
  try {
    const resourceId = req.params.id || req.body.resource || req.body.resourceId;
    if (!resourceId) {
      return res.status(400).json({
        success: false,
        error: { code: 'BAD_REQUEST', message: 'Resource ID required' },
      });
    }

    if (req.user.role === 'Administrator') {
      return next();
    }

    const Resource = require('../models/Resource');
    const resource = await Resource.findById(resourceId);
    if (!resource) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resource not found' },
      });
    }

    if (resource.owner.toString() !== req.user.id && req.user.role !== 'Administrator') {
      return res.status(403).json({
        success: false,
        error: { code: 'FORBIDDEN', message: 'Access denied to this resource' },
      });
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { authenticate, authorize, requireOwnershipOrAdmin };
