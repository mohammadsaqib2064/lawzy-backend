import { auth } from '../config/firebase.js';
import { sendWelcomeEmail } from '../services/email.service.js';
import { sendFeedbackEmail } from '../services/email.service.js';
import { z } from 'zod';

// Validation schemas
export const sendWelcomeEmailSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(1).max(200),
});

export const sendPasswordResetEmailSchema = z.object({
  email: z.string().email(),
  resetLink: z.string().url(),
  fullName: z.string().max(200).optional(),
});

export const sendFeedbackSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name too long'),
  email: z.string().email('Invalid email address'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000, 'Message too long'),
  rating: z.number().min(0).max(5).optional(), // Add rating as optional
});

/**
 * Verify Firebase ID token
 * POST /api/auth/verify
 */
export const verifyToken = async (req, res) => {
  try {
    // Token is already verified by middleware, just return user info
    res.json({
      success: true,
      data: {
        user: req.user,
      },
    });
  } catch (error) {
    console.error('Error verifying token:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to verify token',
    });
  }
};

/**
 * Send welcome email to new user
 * POST /api/auth/welcome-email
 */
export const sendWelcomeEmailController = async (req, res) => {
  try {
    const { email, fullName } = sendWelcomeEmailSchema.parse(req.body);

    if (req.user?.email && req.user.email.toLowerCase() !== email.toLowerCase()) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden',
        message: 'Email does not match authenticated user.',
      });
    }

    await sendWelcomeEmail(email, fullName);

    res.json({
      success: true,
      message: 'Welcome email sent successfully',
    });
  } catch (error) {
    console.error('Error sending welcome email:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.errors[0].message,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to send welcome email',
    });
  }
};

/**
 * Send custom password reset email
 * POST /api/auth/password-reset-email
 */
export const sendPasswordResetEmailController = async (req, res) => {
  try {
    const { email, resetLink, fullName } = sendPasswordResetEmailSchema.parse(req.body);

    // The sendPasswordResetEmail function was removed from email.service.js
    // This controller will now be empty or will need to be refactored
    // For now, we'll just return a placeholder message
    res.json({
      success: true,
      message: 'Password reset functionality is currently unavailable.',
    });
  } catch (error) {
    console.error('Error sending password reset email:', error);
    
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.errors[0].message,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to send password reset email',
    });
  }
};

export const sendFeedbackController = async (req, res) => {
  try {
    const validatedData = sendFeedbackSchema.parse(req.body);
    const { name, email, message, rating } = validatedData;

    // Send feedback email to your Gmail with unique subject
    await sendFeedbackEmail(email, name, message, rating || null);

    res.json({
      success: true,
      message: 'Thank you for your feedback! We will get back to you soon.',
    });
  } catch (error) {
    if (error.name === 'ZodError') {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'Please check your input',
        errors: error.errors,
      });
    }

    console.error('Error sending feedback:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send feedback',
      message: 'Please try again later',
    });
  }
};

