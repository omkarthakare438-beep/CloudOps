const incidentService = require('../services/incidentService');

const createIncident = async (req, res, next) => {
  try {
    const incident = await incidentService.createIncident(req.body, req.user.id);
    res.status(201).json({ success: true, data: { incident } });
  } catch (error) {
    next(error);
  }
};

const listIncidents = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const result = await incidentService.getIncidents(
      req.user.id,
      req.user.role,
      parseInt(page),
      parseInt(limit)
    );
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
};

const updateIncident = async (req, res, next) => {
  try {
    const incident = await incidentService.updateIncident(
      req.params.id,
      req.body,
      req.user.id,
      req.user.role
    );
    if (!incident) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Incident not found' },
      });
    }
    res.json({ success: true, data: { incident } });
  } catch (error) {
    next(error);
  }
};

module.exports = { createIncident, listIncidents, updateIncident };
