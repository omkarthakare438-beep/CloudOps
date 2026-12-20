const assert = require('node:assert');
const { describe, it, beforeEach } = require('node:test');
const path = require('node:path');

const serverRoot = path.resolve(__dirname, '..');
const alertRuleModelPath = path.join(serverRoot, 'src/models/AlertRule.js');

// In-memory mock AlertRule store
let rules = [];

// Mock AlertRule model
const MockAlertRule = {
  findById: async (id) => rules.find((r) => r._id === id) || null,
};

// Pre-populate require.cache so alertService gets the mock
require.cache[alertRuleModelPath] = {
  id: alertRuleModelPath,
  filename: alertRuleModelPath,
  loaded: true,
  exports: MockAlertRule,
};

const alertService = require('../src/services/alertService');

function resetStore() {
  rules = [
    {
      _id: 'rule1',
      owner: 'u1',
      resource: 'res1',
      metric: 'cpu',
      operator: 'gt',
      threshold: 80,
      severity: 'medium',
      enabled: true,
      cooldownMinutes: 5,
      save: async function () {
        const idx = rules.findIndex((r) => r._id === this._id);
        if (idx !== -1) rules[idx] = { ...this };
        return this;
      },
    },
  ];
}

beforeEach(() => {
  resetStore();
});

describe('alertService.updateAlertRule mass-assignment protection', () => {
  it('allows updating permitted fields (metric, operator, threshold, severity, enabled, cooldownMinutes)', async () => {
    const result = await alertService.updateAlertRule(
      'rule1',
      {
        metric: 'memory',
        operator: 'gte',
        threshold: 90,
        severity: 'critical',
        enabled: false,
        cooldownMinutes: 10,
      },
      'u1',
      'Viewer'
    );

    assert.equal(result.metric, 'memory');
    assert.equal(result.operator, 'gte');
    assert.equal(result.threshold, 90);
    assert.equal(result.severity, 'critical');
    assert.equal(result.enabled, false);
    assert.equal(result.cooldownMinutes, 10);
    assert.equal(result.owner, 'u1');
    assert.equal(result.resource, 'res1');
  });

  it('ignores a client-supplied owner field', async () => {
    const result = await alertService.updateAlertRule(
      'rule1',
      { owner: 'attacker-id' },
      'u1',
      'Viewer'
    );

    assert.equal(result.owner, 'u1');
    assert.notEqual(result.owner, 'attacker-id');
  });

  it('ignores a client-supplied resource field (cannot repoint rule to another resource)', async () => {
    const result = await alertService.updateAlertRule(
      'rule1',
      { resource: 'res-other' },
      'u1',
      'Viewer'
    );

    assert.equal(result.resource, 'res1');
    assert.notEqual(result.resource, 'res-other');
  });

  it('ignores a client-supplied _id field', async () => {
    const result = await alertService.updateAlertRule(
      'rule1',
      { _id: 'rule999' },
      'u1',
      'Viewer'
    );

    assert.equal(result._id, 'rule1');
    assert.notEqual(result._id, 'rule999');
  });

  it('administrator cannot change owner via updateAlertRule', async () => {
    const result = await alertService.updateAlertRule(
      'rule1',
      { owner: 'attacker-id' },
      'u1',
      'Administrator'
    );

    assert.equal(result.owner, 'u1');
    assert.equal(result.metric, 'cpu');
  });

  it('returns null for missing rule', async () => {
    const result = await alertService.updateAlertRule(
      'rule-missing',
      { metric: 'disk' },
      'u1',
      'Viewer'
    );
    assert.equal(result, null);
  });

  it('denies non-owner non-admin update (403)', async () => {
    await assert.rejects(
      () => alertService.updateAlertRule('rule1', { metric: 'disk' }, 'u2', 'Viewer'),
      (err) => {
        assert.equal(err.code, 403);
        assert.equal(err.message, 'Access denied');
        return true;
      }
    );
  });
});
