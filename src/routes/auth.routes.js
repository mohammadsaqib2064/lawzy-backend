import express from 'express';
import { verifyToken, sendWelcomeEmailController, sendFeedbackController } from '../controllers/auth.controller.js';
import { verifyToken as authMiddleware } from '../middlewares/auth.js';
import { authLimiter } from '../middlewares/rateLimiter.js';
import { validate } from '../middlewares/validate.js';
import { sendFeedbackSchema } from '../controllers/auth.controller.js';

const router = express.Router();

/**
 * @route   POST /api/auth/verify
 * @desc    Verify Firebase ID token
 * @access  Public (but requires token in header)
 */
router.post('/verify', authLimiter, authMiddleware, verifyToken);

/**
 * @route   POST /api/auth/welcome-email
 * @desc    Send welcome email to new user
 * @access  Private (requires token to prevent abuse)
 */
router.post('/welcome-email', authLimiter, authMiddleware, sendWelcomeEmailController);

/**
 * @route   POST /api/auth/feedback
 * @desc    Send feedback/contact form email
 * @access  Public
 */
router.post('/feedback', authLimiter, validate(sendFeedbackSchema), sendFeedbackController);

export default router;

