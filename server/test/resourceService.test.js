const assert = require('node:assert');
const { describe, it, beforeEach } = require('node:test');
const path = require('node:path');

const serverRoot = path.resolve(__dirname, '..');
const resourceModelPath = path.join(serverRoot, 'src/models/Resource.js');

// In-memory mock Resource store
let resources = [];

// Mock Resource model
const MockResource = {
  findById: async (id) => resources.find((r) => r._id === id) || null,
};

// Pre-populate require.cache so resourceService gets the mock
require.cache[resourceModelPath] = {
  id: resourceModelPath,
  filename: resourceModelPath,
  loaded: true,
  exports: MockResource,
};

const resourceService = require('../src/services/resourceService');

function resetStore() {
  resources = [
    {
      _id: 'res1',
      owner: 'u1',
      name: 'Original Name',
      hostname: 'orig.example.com',
      os: 'linux',
      status: 'offline',
      save: async function () {
        const idx = resources.findIndex((r) => r._id === this._id);
        if (idx !== -1) resources[idx] = { ...this };
        return this;
      },
    },
  ];
}

beforeEach(() => {
  resetStore();
});

describe('resourceService.updateResource mass-assignment protection', () => {
  it('allows updating permitted fields (name, hostname, os, status)', async () => {
    const result = await resourceService.updateResource(
      'res1',
      { name: 'New Name', hostname: 'new.example.com', os: 'windows', status: 'online' },
      'u1',
      'Viewer'
    );

    assert.equal(result.name, 'New Name');
    assert.equal(result.hostname, 'new.example.com');
    assert.equal(result.os, 'windows');
    assert.equal(result.status, 'online');
    assert.equal(result.owner, 'u1');
    assert.equal(result._id, 'res1');
  });

  it('ignores a client-supplied owner field (cannot transfer ownership)', async () => {
    const result = await resourceService.updateResource(
      'res1',
      { owner: 'attacker-id' },
      'u1',
      'Viewer'
    );

    assert.equal(result.owner, 'u1');
    assert.notEqual(result.owner, 'attacker-id');
  });

  it('ignores a client-supplied _id field', async () => {
    const result = await resourceService.updateResource(
      'res1',
      { _id: 'res999' },
      'u1',
      'Viewer'
    );

    assert.equal(result._id, 'res1');
    assert.notEqual(result._id, 'res999');
  });

  it('ignores a client-supplied lastSeen field (system-managed)', async () => {
    const fakeDate = new Date('2020-01-01');
    const result = await resourceService.updateResource(
      'res1',
      { lastSeen: fakeDate },
      'u1',
      'Viewer'
    );

    assert.notEqual(result.lastSeen, fakeDate);
  });

  it('administrator cannot change owner via updateResource', async () => {
    const result = await resourceService.updateResource(
      'res1',
      { owner: 'attacker-id' },
      'u1',
      'Administrator'
    );

    assert.equal(result.owner, 'u1');
    assert.equal(result.name, 'Original Name');
  });

  it('returns null for missing resource', async () => {
    const result = await resourceService.updateResource(
      'res-missing',
      { name: 'x' },
      'u1',
      'Viewer'
    );
    assert.equal(result, null);
  });

  it('denies non-owner non-admin update (403)', async () => {
    await assert.rejects(
      () =>
        resourceService.updateResource('res1', { name: 'x' }, 'u2', 'Viewer'),
      (err) => {
        assert.equal(err.code, 403);
        assert.equal(err.message, 'Access denied');
        return true;
      }
    );
  });
});
