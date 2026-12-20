require('dotenv').config();

const requiredEnv = [
  'MONGODB_URI',
  'JWT_ACCESS_SECRET',
  'JWT_REFRESH_SECRET',
  'REFRESH_TOKEN_SECRET',
  'FRONTEND_ORIGIN',
];

for (const key of requiredEnv) {
  if (!process.env[key]) {
    console.error(`FATAL: Missing required environment variable: ${key}`);
    process.exit(1);
  }
}

module.exports = {
  PORT: process.env.PORT || 5000,
  MONGODB_URI: process.env.MONGODB_URI,
  JWT_ACCESS_SECRET: process.env.JWT_ACCESS_SECRET,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET,
  REFRESH_TOKEN_SECRET: process.env.REFRESH_TOKEN_SECRET,
  ACCESS_TOKEN_EXPIRY: process.env.ACCESS_TOKEN_EXPIRY || '15m',
  REFRESH_TOKEN_EXPIRY: process.env.REFRESH_TOKEN_EXPIRY || '7d',
  FRONTEND_ORIGIN: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  BCRYPT_SALT_ROUNDS: parseInt(process.env.BCRYPT_SALT_ROUNDS || '12', 10),
  AGENT_RATE_LIMIT_WINDOW_MS: parseInt(process.env.AGENT_RATE_LIMIT_WINDOW_MS || '60000', 10),
  AGENT_RATE_LIMIT_MAX: parseInt(process.env.AGENT_RATE_LIMIT_MAX || '120', 10),
  LOGIN_RATE_LIMIT_WINDOW_MS: parseInt(process.env.LOGIN_RATE_LIMIT_WINDOW_MS || '900000', 10),
  LOGIN_RATE_LIMIT_MAX: parseInt(process.env.LOGIN_RATE_LIMIT_MAX || '5', 10),
  REGISTER_RATE_LIMIT_WINDOW_MS: parseInt(process.env.REGISTER_RATE_LIMIT_WINDOW_MS || '3600000', 10),
  REGISTER_RATE_LIMIT_MAX: parseInt(process.env.REGISTER_RATE_LIMIT_MAX || '5', 10),
  METRIC_RETENTION_DAYS: parseInt(process.env.METRIC_RETENTION_DAYS || '30', 10),
};
