const assert = require('node:assert');
const { describe, it, beforeEach } = require('node:test');
const path = require('node:path');

const serverRoot = path.resolve(__dirname, '..');

// Mock authService before requiring the controller
const servicePath = path.join(serverRoot, 'src/services/authService.js');
const captured = {};
require.cache[servicePath] = {
  id: servicePath,
  filename: servicePath,
  loaded: true,
  exports: {
    register: async (data) => {
      captured.input = data;
      return { id: 'u1', email: data.email, role: 'Viewer' };
    },
  },
};

const { register } = require('../src/controllers/authController');

function makeRes() {
  const res = {};
  res.status = (code) => {
    res.code = code;
    return res;
  };
  res.json = (body) => {
    res.body = body;
    return res;
  };
  return res;
}

describe('authController.register', () => {
  beforeEach(() => {
    captured.input = undefined;
  });

  it('strips role from client input before calling service', async () => {
    const req = {
      body: { name: 'Eve', email: 'eve@example.com', password: 'pw123', role: 'Administrator' },
    };
    const res = makeRes();
    let nextCalled = false;
    const next = () => { nextCalled = true; };

    await register(req, res, next);

    assert.equal(nextCalled, false);
    assert.equal(res.code, 201);
    // The service should never receive a role property
    assert.equal(captured.input.role, undefined);
    assert.equal(captured.input.email, 'eve@example.com');
  });

  it('works when no role is supplied at all', async () => {
    const req = {
      body: { name: 'Eve', email: 'eve@example.com', password: 'pw123' },
    };
    const res = makeRes();
    await register(req, res, () => {});
    assert.equal(captured.input.role, undefined);
    assert.equal(res.code, 201);
  });
});
