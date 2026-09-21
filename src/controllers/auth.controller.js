import { sendWelcomeEmail } from '../services/email.service.js';
import { sendFeedbackEmail } from '../services/email.service.js';
import { z } from 'zod';

export const sendWelcomeEmailSchema = z.object({
  email: z.string().email(),
  fullName: z.string().min(1).max(200),
});

export const sendFeedbackSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100, 'Name too long'),
  email: z.string().email('Invalid email address'),
  message: z.string().min(10, 'Message must be at least 10 characters').max(2000, 'Message too long'),
  rating: z.number().min(0).max(5).optional(),
});

export const verifyToken = async (req, res) => {
  try {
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

export const sendFeedbackController = async (req, res) => {
  try {
    const validatedData = sendFeedbackSchema.parse(req.body);
    const { name, email, message, rating } = validatedData;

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

