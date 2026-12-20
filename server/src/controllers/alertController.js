const alertService = require('../services/alertService');

const createAlertRule = async (req, res, next) => {
  try {
    const rule = await alertService.createAlertRule({
      ...req.body,
      owner: req.user.id,
    });
    res.status(201).json({ success: true, data: { rule } });
  } catch (error) {
    next(error);
  }
};

const listAlertRules = async (req, res, next) => {
  try {
    const rules = await alertService.getAlertRules(req.user.id, req.user.role);
    res.json({ success: true, data: { rules } });
  } catch (error) {
    next(error);
  }
};

const updateAlertRule = async (req, res, next) => {
  try {
    const rule = await alertService.updateAlertRule(
      req.params.id,
      req.body,
      req.user.id,
      req.user.role
    );
    if (!rule) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Alert rule not found' },
      });
    }
    res.json({ success: true, data: { rule } });
  } catch (error) {
    next(error);
  }
};

const deleteAlertRule = async (req, res, next) => {
  try {
    const deleted = await alertService.deleteAlertRule(
      req.params.id,
      req.user.id,
      req.user.role
    );
    if (!deleted) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Alert rule not found' },
      });
    }
    res.json({ success: true, message: 'Alert rule deleted' });
  } catch (error) {
    next(error);
  }
};

const listAlerts = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const result = await alertService.getAlerts(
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

const acknowledgeAlert = async (req, res, next) => {
  try {
    const alert = await alertService.acknowledgeAlert(
      req.params.id,
      req.user.id,
      req.user.role
    );
    if (!alert) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Alert not found' },
      });
    }
    res.json({ success: true, data: { alert } });
  } catch (error) {
    next(error);
  }
};

const resolveAlert = async (req, res, next) => {
  try {
    const alert = await alertService.resolveAlert(
      req.params.id,
      req.user.id,
      req.user.role
    );
    if (!alert) {
      return res.status(404).json({
        success: false,
        error: { code: 'NOT_FOUND', message: 'Alert not found' },
      });
    }
    res.json({ success: true, data: { alert } });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createAlertRule,
  listAlertRules,
  updateAlertRule,
  deleteAlertRule,
  listAlerts,
  acknowledgeAlert,
  resolveAlert,
};
