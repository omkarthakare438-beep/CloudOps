const Resource = require('../models/Resource');
const AgentCredential = require('../models/AgentCredential');
const crypto = require('crypto');

const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

// Fields that a resource owner/administrator is permitted to update via PATCH.
// All other fields (owner, _id, lastSeen, timestamps, credentials) are system-managed
// and are never writable through this path, preventing mass-assignment / ownership
// escalation attacks.
const UPDATABLE_RESOURCE_FIELDS = ['name', 'hostname', 'os', 'status'];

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

const createResource = async ({ name, hostname, os, owner }) => {
  const resource = await Resource.create({
    name,
    hostname,
    os,
    owner,
    status: 'offline',
  });
  return resource;
};

const getResources = async (owner, role) => {
  if (role === 'Administrator') {
    return Resource.find().sort({ createdAt: -1 });
  }
  return Resource.find({ owner }).sort({ createdAt: -1 });
};

const getResourceById = async (id) => {
  return Resource.findById(id);
};

const updateResource = async (id, updates, userId, role) => {
  const resource = await Resource.findById(id);
  if (!resource) return null;

  if (role !== 'Administrator' && resource.owner.toString() !== userId) {
    const error = new Error('Access denied');
    error.code = 403;
    throw error;
  }

  const safeUpdates = pickAllowed(updates, UPDATABLE_RESOURCE_FIELDS);
  Object.assign(resource, safeUpdates);
  await resource.save();
  return resource;
};

const deactivateResource = async (id, userId, role) => {
  const resource = await Resource.findById(id);
  if (!resource) return null;

  if (role !== 'Administrator' && resource.owner.toString() !== userId) {
    const error = new Error('Access denied');
    error.code = 403;
    throw error;
  }

  resource.status = 'inactive';
  await resource.save();
  return resource;
};

const provisionAgent = async (resourceId) => {
  const resource = await Resource.findById(resourceId);
  if (!resource) return null;

  const plainToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(plainToken);

  let credential = await AgentCredential.findOne({ resource: resourceId });
  if (credential) {
    credential.tokenHash = tokenHash;
    credential.status = 'active';
    credential.lastUsedAt = undefined;
    await credential.save();
  } else {
    credential = await AgentCredential.create({
      resource: resourceId,
      tokenHash,
      status: 'active',
    });
  }

  return { agentToken: plainToken, resourceId: resource._id };
};

const authenticateAgent = async (token) => {
  const tokenHash = hashToken(token);
  const credential = await AgentCredential.findOne({
    tokenHash,
    status: 'active',
  }).populate('resource');

  if (!credential) return null;

  credential.lastUsedAt = new Date();
  await credential.save();

  const resource = credential.resource;
  resource.status = 'online';
  resource.lastSeen = new Date();
  await resource.save();

  return { resourceId: resource._id, resource };
};

const revokeAgent = async (resourceId) => {
  await AgentCredential.updateMany({ resource: resourceId }, { status: 'revoked' });
};

module.exports = {
  createResource,
  getResources,
  getResourceById,
  updateResource,
  deactivateResource,
  provisionAgent,
  authenticateAgent,
  revokeAgent,
};
