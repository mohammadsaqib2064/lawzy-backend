import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';

dotenv.config();

const NODE_ENV = process.env.NODE_ENV || 'development';

// Development mode: Higher limits for easier testing
// Production mode: Stricter limits for security
const windowMs = parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000'); // 15 minutes default
const maxRequests = NODE_ENV === 'development' 
  ? parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '1000') // 1000 requests in development
  : parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100'); // 100 requests in production

/**
 * General API rate limiter
 * In development mode, skip rate limiting to avoid issues during testing
 */
export const apiLimiter = rateLimit({
  windowMs,
  max: maxRequests,
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
  // Skip rate limiting in development mode or if explicitly disabled
  skip: (req) => {
    return NODE_ENV === 'development' || process.env.DISABLE_RATE_LIMIT === 'true';
  },
});

/**
 * Strict rate limiter for authentication endpoints
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 requests per window
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Too many authentication attempts, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * File upload rate limiter
 */
export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 20, // 20 uploads per hour
  message: {
    success: false,
    error: 'Too Many Requests',
    message: 'Too many file uploads, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

