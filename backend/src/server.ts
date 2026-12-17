import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

import connectDB from './config/database';
import logger from './utils/logger';
import { errorHandler, notFound } from './middleware/errorHandler';
import { startMedicationReminderScheduler } from './services/medicationReminderService';

// Route imports
import authRoutes from './routes/auth';
import glucoseRoutes from './routes/glucose';
import medicationRoutes from './routes/medications';
import mealRoutes from './routes/meals';
import activityRoutes from './routes/activities';
import notificationRoutes from './routes/notifications';
import reportRoutes from './routes/reports';

// Load environment variables
dotenv.config();

const jwtSecret = process.env.JWT_SECRET || '';
if (process.env.NODE_ENV === 'production' &&
    (jwtSecret.length < 32 || jwtSecret.includes('change_in_production'))) {
  throw new Error('Production JWT_SECRET must be a non-placeholder secret of at least 32 characters');
}

// Connect to MongoDB
connectDB();

const app = express();

// ===================== Security Middleware =====================
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

// CORS must run before the rate limiters so a 429 still carries CORS headers;
// otherwise the browser hides it and the app reports it as a network error.
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Rate limiting is skipped in development, where one page view fires several API calls
const isDev = process.env.NODE_ENV === 'development';

// Rate limiting - 1000 requests per 15 minutes per IP
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  skip: () => isDev,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

// Stricter rate limit for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  skip: () => isDev,
  message: { success: false, message: 'Too many authentication attempts, please try again later.' },
});

app.use('/api/', limiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// ===================== General Middleware =====================

app.use(compression());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logging
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined', {
    stream: { write: (message) => logger.info(message.trim()) },
  }));
}

// ===================== Routes =====================
app.get('/api/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'DiabetesManager API is running',
    timestamp: new Date(),
    environment: process.env.NODE_ENV,
  });
});

app.get('/api', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'DiabetesManager API',
    endpoints: [
      '/api/health', '/api/auth', '/api/glucose', '/api/medications',
      '/api/meals', '/api/activities', '/api/notifications', '/api/reports',
    ],
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/glucose', glucoseRoutes);
app.use('/api/medications', medicationRoutes);
app.use('/api/meals', mealRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/reports', reportRoutes);

// ===================== Error Handling =====================
app.use(notFound);
app.use(errorHandler);

// ===================== Start Server =====================
const PORT = parseInt(process.env.PORT || '5000', 10);

const server = app.listen(PORT, () => {
  logger.info(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  logger.info(`Health check: http://localhost:${PORT}/api/health`);
});

const reminderTimer = process.env.NODE_ENV !== 'test' ? startMedicationReminderScheduler() : undefined;

// A closed console (e.g. the dev runner exited) must not take the API down; logs still go to files
const ignoreBrokenPipe = (err: NodeJS.ErrnoException) => {
  if (err.code !== 'EPIPE') throw err;
};
process.stdout.on('error', ignoreBrokenPipe);
process.stderr.on('error', ignoreBrokenPipe);

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  logger.error(`Unhandled Rejection: ${err.message}`);
  server.close(() => process.exit(1));
});

const shutdown = () => {
  if (reminderTimer) clearInterval(reminderTimer);
  server.close(() => process.exit(0));
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  logger.error(`Uncaught Exception: ${err.message}`);
  process.exit(1);
});

export default app;
