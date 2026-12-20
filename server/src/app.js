const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');
const errorHandler = require('./middleware/error');

const env = require('./config/env');

const authRoutes = require('./routes/auth');
const resourceRoutes = require('./routes/resources');
const monitoringRoutes = require('./routes/monitoring');
const alertRoutes = require('./routes/alerts');
const alertRuleRoutes = require('./routes/alert-rules');
const incidentRoutes = require('./routes/incidents');

const app = express();

app.set('trust proxy', 1);

app.use(
  cors({
    origin: env.FRONTEND_ORIGIN,
    credentials: true,
  })
);

app.use(express.json());
app.use(cookieParser());

// Health endpoint
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, status: 'ok', service: 'cloudops-api' });
});

// Rate-limited auth routes
const authLimiter = rateLimit({
  windowMs: env.LOGIN_RATE_LIMIT_WINDOW_MS,
  max: env.LOGIN_RATE_LIMIT_MAX,
  message: { success: false, error: { code: 'RATE_LIMITED', message: 'Too many requests, try again later' } },
});
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/resources', resourceRoutes);
app.use('/api/v1/monitoring', monitoringRoutes);
app.use('/api/v1/alerts', alertRoutes);
app.use('/api/v1/alert-rules', alertRuleRoutes);
app.use('/api/v1/incidents', incidentRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Endpoint not found' } });
});

// Centralized error handler
app.use(errorHandler);

module.exports = app;
