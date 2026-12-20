const resourceService = require('../services/resourceService');

const createResource = async (req, res, next) => {
  try {
    const { name, hostname, os } = req.body;
    const resource = await resourceService.createResource({
      name,
      hostname,
      os,
      owner: req.user.id,
    });
    res.status(201).json({ success: true, data: { resource } });
  } catch (error) {
    next(error);
  }
};

const listResources = async (req, res, next) => {
  try {
    const resources = await resourceService.getResources(req.user.id, req.user.role);
    res.json({ success: true, data: { resources } });
  } catch (error) {
    next(error);
  }
};

const getResource = async (req, res, next) => {
  try {
    const resource = await resourceService.getResourceById(req.params.id);
    if (!resource) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resource not found' },
      });
    }
    res.json({ success: true, data: { resource } });
  } catch (error) {
    next(error);
  }
};

const updateResource = async (req, res, next) => {
  try {
    const resource = await resourceService.updateResource(
      req.params.id,
      req.body,
      req.user.id,
      req.user.role
    );
    if (!resource) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resource not found' },
      });
    }
    res.json({ success: true, data: { resource } });
  } catch (error) {
    next(error);
  }
};

const deactivateResource = async (req, res, next) => {
  try {
    const resource = await resourceService.deactivateResource(
      req.params.id,
      req.user.id,
      req.user.role
    );
    if (!resource) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resource not found' },
      });
    }
    res.json({ success: true, data: { resource } });
  } catch (error) {
    next(error);
  }
};

const provisionAgent = async (req, res, next) => {
  try {
    const result = await resourceService.provisionAgent(req.params.id);
    if (!result) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Resource not found' },
      });
    }
    res.json({ success: true, data: { agentToken: result.agentToken } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createResource,
  listResources,
  getResource,
  updateResource,
  deactivateResource,
  provisionAgent,
};
