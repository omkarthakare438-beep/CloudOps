const assert = require('node:assert');
const { describe, it } = require('node:test');
const jwt = require('jsonwebtoken');
const path = require('node:path');

const serverRoot = path.resolve(__dirname, '..');
const resourceModelPath = path.join(serverRoot, 'src/models/Resource.js');

// Mock Resource model
const resourcesById = {};
const MockResource = {
  findById: async (id) => resourcesById[id] || null,
};

// Pre-populate require.cache so middleware gets the mock
require.cache[resourceModelPath] = {
  id: resourceModelPath,
  filename: resourceModelPath,
  loaded: true,
  exports: MockResource,
};

const { JWT_ACCESS_SECRET } = require('../src/config/env');
const { authenticate, authorize, requireOwnershipOrAdmin } = require('../src/middleware/auth');

function makeToken(payload) {
  return jwt.sign(payload, JWT_ACCESS_SECRET, { expiresIn: '15m' });
}

describe('authorize middleware', () => {
  it('allows access when user role matches', () => {
    const req = { user: { id: 'u1', email: 'a@b.com', role: 'Administrator' } };
    let nextCalled = false;
    const res = { status: () => ({ json: () => res }) };
    const next = () => { nextCalled = true; };
    const mw = authorize('Administrator', 'Operator');
    mw(req, res, next);
    assert.equal(nextCalled, true);
  });

  it('denies access when user role does not match', () => {
    const req = { user: { id: 'u1', email: 'a@b.com', role: 'Viewer' } };
    let sent = null;
    const res = { status: (code) => ({ json: (body) => { sent = { code, body }; return res; } }) };
    const mw = authorize('Administrator', 'Operator');
    mw(req, res, () => { assert.fail('next should not be called'); });
    assert.equal(sent.code, 403);
    assert.equal(sent.body.error.code, 'FORBIDDEN');
  });

  it('denies unauthenticated request', () => {
    const req = {};
    let sent = null;
    const res = { status: (code) => ({ json: (body) => { sent = { code, body }; return res; } }) };
    const mw = authorize('Administrator');
    mw(req, res, () => { assert.fail('next should not be called'); });
    assert.equal(sent.code, 401);
    assert.equal(sent.body.error.code, 'UNAUTHENTICATED');
  });
});

describe('requireOwnershipOrAdmin middleware', () => {
  it('lets Administrator through without ownership check', async () => {
    const req = { user: { id: 'u1', role: 'Administrator' }, params: { id: 'res1' } };
    let nextCalled = false;
    const res = { status: () => ({ json: () => res }) };
    const next = () => { nextCalled = true; };
    await requireOwnershipOrAdmin(req, res, next);
    assert.equal(nextCalled, true);
  });

  it('lets resource owner through', async () => {
    resourcesById['res1'] = { _id: 'res1', owner: 'u1' };
    const req = { user: { id: 'u1', role: 'Viewer' }, params: { id: 'res1' } };
    let nextCalled = false;
    const res = { status: () => ({ json: () => res }) };
    const next = () => { nextCalled = true; };
    await requireOwnershipOrAdmin(req, res, next);
    assert.equal(nextCalled, true);
  });

  it('denies non-owner non-admin', async () => {
    resourcesById['res2'] = { _id: 'res2', owner: 'other' };
    const req = { user: { id: 'u1', role: 'Viewer' }, params: { id: 'res2' } };
    let sent = null;
    const res = { status: (code) => ({ json: (body) => { sent = { code, body }; return res; } }) };
    const next = () => { assert.fail('next should not be called'); };
    await requireOwnershipOrAdmin(req, res, next);
    assert.equal(sent.code, 403);
    assert.equal(sent.body.error.code, 'FORBIDDEN');
  });

  it('returns 404 for missing resource', async () => {
    const req = { user: { id: 'u1', role: 'Viewer' }, params: { id: 'res3' } };
    let sent = null;
    const res = { status: (code) => ({ json: (body) => { sent = { code, body }; return res; } }) };
    const next = () => { assert.fail('next should not be called'); };
    await requireOwnershipOrAdmin(req, res, next);
    assert.equal(sent.code, 404);
    assert.equal(sent.body.error.code, 'NOT_FOUND');
  });

  it('reads resourceId from body.resourceId for monitoring ingest', async () => {
    resourcesById['res4'] = { _id: 'res4', owner: 'u1' };
    const req = { user: { id: 'u1', role: 'Viewer' }, body: { resourceId: 'res4' } };
    let nextCalled = false;
    const res = { status: () => ({ json: () => res }) };
    const next = () => { nextCalled = true; };
    await requireOwnershipOrAdmin(req, res, next);
    assert.equal(nextCalled, true);
  });
});
