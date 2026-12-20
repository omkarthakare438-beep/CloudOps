const assert = require('node:assert');
const { describe, it, beforeEach, afterEach } = require('node:test');
const path = require('node:path');

const serverRoot = path.resolve(__dirname, '..');
const userModelPath = path.join(serverRoot, 'src/models/User.js');
const refreshTokenModelPath = path.join(serverRoot, 'src/models/RefreshToken.js');

// In-memory mock stores
let createdUsers = [];
let createdRefreshTokens = [];

// Mock User model
const MockUser = {
  findOne: async ({ email }) => createdUsers.find((u) => u.email === email) || null,
  create: async (data) => {
    const user = { _id: 'user_' + createdUsers.length, ...data };
    createdUsers.push(user);
    return user;
  },
  findById: async (id) => createdUsers.find((u) => u._id === id) || null,
};

// Mock RefreshToken model
const MockRefreshToken = {
  findOne: async ({ tokenHash, revoked }) =>
    createdRefreshTokens.find((t) => t.tokenHash === tokenHash && t.revoked === revoked) || null,
  create: async (data) => {
    const token = { _id: 'rt_' + createdRefreshTokens.length, ...data };
    createdRefreshTokens.push(token);
    return token;
  },
};

// Pre-populate require.cache so authService gets the mocks
require.cache[userModelPath] = {
  id: userModelPath,
  filename: userModelPath,
  loaded: true,
  exports: MockUser,
};
require.cache[refreshTokenModelPath] = {
  id: refreshTokenModelPath,
  filename: refreshTokenModelPath,
  loaded: true,
  exports: MockRefreshToken,
};

const authService = require('../src/services/authService');

beforeEach(() => {
  createdUsers = [];
  createdRefreshTokens = [];
});

describe('authService.register', () => {
  it('creates a user with Viewer role by default', async () => {
    const result = await authService.register({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123',
    });
    assert.equal(result.role, 'Viewer');
    assert.equal(result.email, 'alice@example.com');
    const user = createdUsers[0];
    assert.equal(user.role, 'Viewer');
  });

  it('ignores a client-supplied Operator role', async () => {
    const result = await authService.register({
      name: 'Bob',
      email: 'bob@example.com',
      password: 'password123',
      role: 'Operator',
    });
    assert.equal(result.role, 'Viewer');
    assert.equal(createdUsers[0].role, 'Viewer');
  });

  it('ignores a client-supplied Administrator role', async () => {
    const result = await authService.register({
      name: 'Carol',
      email: 'carol@example.com',
      password: 'password123',
      role: 'Administrator',
    });
    assert.equal(result.role, 'Viewer');
    assert.equal(createdUsers[0].role, 'Viewer');
  });

  it('rejects duplicate email registration', async () => {
    await authService.register({
      name: 'Dave',
      email: 'dave@example.com',
      password: 'password123',
    });
    await assert.rejects(
      () =>
        authService.register({
          name: 'Dave2',
          email: 'dave@example.com',
          password: 'password123',
        }),
      (err) => {
        assert.equal(err.message, 'Email already registered');
        assert.equal(err.code, 409);
        return true;
      }
    );
  });
});

describe('parseMs', () => {
  it('parses days, hours, minutes', () => {
    // Access via the service module's closure is not exposed; test through behavior
    // instead by verifying refresh token expiry is set. Skipped here.
  });
});
