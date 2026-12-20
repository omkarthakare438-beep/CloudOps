const Alert = require('../models/Alert');
const AlertRule = require('../models/AlertRule');

// Fields that an alert-rule owner/administrator is permitted to update via PATCH.
// All other fields (owner, resource, _id, timestamps) are system-managed and are
// never writable through this path, preventing mass-assignment / ownership
// escalation attacks.
const UPDATABLE_ALERT_RULE_FIELDS = [
  'metric',
  'operator',
  'threshold',
  'severity',
  'enabled',
  'cooldownMinutes',
];

const pickAllowed = (updates, allowedFields) => {
  const allowed = {};
  if (!updates || typeof updates !== 'object') {
    return allowed;
  }
  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(updates, field)) {
      allowed[field] = updates[field];
    }
  }
  return allowed;
};

const createAlertRule = async (data) => {
  return AlertRule.create(data);
};

const getAlertRules = async (owner, role) => {
  if (role === 'Administrator') {
    return AlertRule.find().sort({ createdAt: -1 });
  }
  return AlertRule.find({ owner }).sort({ createdAt: -1 });
};

const updateAlertRule = async (id, updates, userId, role) => {
  const rule = await AlertRule.findById(id);
  if (!rule) return null;
  if (role !== 'Administrator' && rule.owner.toString() !== userId) {
    const error = new Error('Access denied');
    error.code = 403;
    throw error;
  }
  const safeUpdates = pickAllowed(updates, UPDATABLE_ALERT_RULE_FIELDS);
  Object.assign(rule, safeUpdates);
  await rule.save();
  return rule;
};

const deleteAlertRule = async (id, userId, role) => {
  const rule = await AlertRule.findById(id);
  if (!rule) return false;
  if (role !== 'Administrator' && rule.owner.toString() !== userId) {
    const error = new Error('Access denied');
    error.code = 403;
    throw error;
  }
  await rule.deleteOne();
  return true;
};

const getAlerts = async (userId, role, page, limit) => {
  const skip = (page - 1) * limit;
  let query = {};
  if (role !== 'Administrator') {
    // Operator/Viewer: alerts for resources they own
    const Resource = require('../models/Resource');
    const resources = await Resource.find({ owner: userId }).select('_id');
    const resourceIds = resources.map((r) => r._id);
    query = { resource: { $in: resourceIds } };
  }

  const [alerts, total] = await Promise.all([
    Alert.find(query)
      .populate('resource', 'name hostname')
      .populate('rule', 'metric threshold severity')
      .sort({ triggeredAt: -1 })
      .skip(skip)
      .limit(limit),
    Alert.countDocuments(query),
  ]);

  return { alerts, total, page, limit };
};

const acknowledgeAlert = async (id, userId, role) => {
  return updateAlertStatus(id, 'acknowledged', userId, role);
};

const resolveAlert = async (id, userId, role) => {
  return updateAlertStatus(id, 'resolved', userId, role);
};

const updateAlertStatus = async (id, status, userId, role) => {
  const alert = await Alert.findById(id);
  if (!alert) return null;

  // Check ownership through resource
  const Resource = require('../models/Resource');
  const resource = await Resource.findById(alert.resource);
  if (!resource) return null;

  if (role !== 'Administrator' && resource.owner.toString() !== userId) {
    const error = new Error('Access denied');
    error.code = 403;
    throw error;
  }

  alert.status = status;
  if (status === 'acknowledged') alert.acknowledgedAt = new Date();
  if (status === 'resolved') alert.resolvedAt = new Date();
  await alert.save();
  return alert;
};

module.exports = {
  createAlertRule,
  getAlertRules,
  updateAlertRule,
  deleteAlertRule,
  getAlerts,
  acknowledgeAlert,
  resolveAlert,
};
