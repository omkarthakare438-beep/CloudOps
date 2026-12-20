const Incident = require('../models/Incident');
const Resource = require('../models/Resource');
const Alert = require('../models/Alert');

const createIncident = async (data, userId) => {
  const incident = await Incident.create({
    ...data,
    createdBy: userId,
  });
  return incident;
};

const getIncidents = async (userId, role, page, limit) => {
  const skip = (page - 1) * limit;
  let query = {};
  if (role !== 'Administrator') {
    query = { $or: [{ createdBy: userId }, { assignee: userId }] };
  }

  const [incidents, total] = await Promise.all([
    Incident.find(query)
      .populate('resource', 'name hostname')
      .populate('alert', 'metric observedValue severity')
      .populate('createdBy', 'name email')
      .populate('assignee', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Incident.countDocuments(query),
  ]);

  return { incidents, total, page, limit };
};

const updateIncident = async (id, updates, userId, role) => {
  const incident = await Incident.findById(id);
  if (!incident) return null;

  // Check permissions: creator, assignee, or admin
  if (
    role !== 'Administrator' &&
    incident.createdBy.toString() !== userId &&
    incident.assignee?.toString() !== userId
  ) {
    const error = new Error('Access denied');
    error.code = 403;
    throw error;
  }

  if (updates.status && updates.status !== incident.status) {
    if (!Incident.isValidTransition(incident.status, updates.status)) {
      const error = new Error(`Invalid transition: ${incident.status} → ${updates.status}`);
      error.code = 400;
      throw error;
    }
    if (updates.status === 'Resolved') incident.resolvedAt = new Date();
    if (updates.status === 'Closed') incident.closedAt = new Date();
  }

  Object.assign(incident, updates);
  await incident.save();
  return incident;
};

module.exports = { createIncident, getIncidents, updateIncident };
