const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const RefreshToken = require('../models/RefreshToken');
const { BCRYPT_SALT_ROUNDS, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, REFRESH_TOKEN_SECRET, ACCESS_TOKEN_EXPIRY, REFRESH_TOKEN_EXPIRY } = require('../config/env');

const generateAccessToken = (user) => {
  return jwt.sign(
    { userId: user._id, email: user.email, role: user.role },
    JWT_ACCESS_SECRET,
    { expiresIn: ACCESS_TOKEN_EXPIRY }
  );
};

const hashToken = (token) => {
  return crypto.createHash('sha256').update(token).digest('hex');
};

const generateRefreshToken = () => {
  return crypto.randomBytes(40).toString('hex');
};

const register = async ({ name, email, password }) => {
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    const error = new Error('Email already registered');
    error.code = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  const user = await User.create({
    name,
    email,
    passwordHash,
    // Public registration always defaults to Viewer. Any role value
    // supplied by the client is ignored and never trusted.
    role: 'Viewer',
  });

  return { id: user._id, email: user.email, role: user.role };
};

const login = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    const error = new Error('Invalid credentials');
    error.code = 401;
    throw error;
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    const error = new Error('Invalid credentials');
    error.code = 401;
    throw error;
  }

  const accessToken = generateAccessToken(user);
  const refreshTokenPlain = generateRefreshToken();
  const tokenHash = hashToken(refreshTokenPlain);
  const expiresAt = new Date(Date.now() + parseMs(REFRESH_TOKEN_EXPIRY));

  await RefreshToken.create({
    user: user._id,
    tokenHash,
    expiresAt,
    revoked: false,
  });

  return {
    accessToken,
    refreshToken: refreshTokenPlain,
    user: { id: user._id, email: user.email, role: user.role },
  };
};

const refreshAccessToken = async (refreshToken) => {
  const tokenHash = hashToken(refreshToken);
  const stored = await RefreshToken.findOne({ tokenHash, revoked: false });

  if (!stored || stored.expiresAt < new Date()) {
    const error = new Error('Invalid or expired refresh token');
    error.code = 401;
    throw error;
  }

  // Rotation: revoke old, create new
  stored.revoked = true;
  await stored.save();

  const user = await User.findById(stored.user);
  const accessToken = generateAccessToken(user);
  const newRefreshTokenPlain = generateRefreshToken();
  const newTokenHash = hashToken(newRefreshTokenPlain);
  const newExpiresAt = new Date(Date.now() + parseMs(REFRESH_TOKEN_EXPIRY));

  await RefreshToken.create({
    user: user._id,
    tokenHash: newTokenHash,
    expiresAt: newExpiresAt,
    revoked: false,
  });

  return {
    accessToken,
    refreshToken: newRefreshTokenPlain,
    user: { id: user._id, email: user.email, role: user.role },
  };
};

const logout = async (refreshToken) => {
  if (refreshToken) {
    const tokenHash = hashToken(refreshToken);
    await RefreshToken.updateOne({ tokenHash }, { revoked: true });
  }
};

const parseMs = (str) => {
  const match = String(str).match(/^(\d+)([mhd])$/);
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const value = parseInt(match[1], 10);
  const unit = match[2];
  const mult = { m: 60 * 1000, h: 60 * 60 * 1000, d: 24 * 60 * 60 * 1000 };
  return value * mult[unit];
};

module.exports = { register, login, refreshAccessToken, logout };
