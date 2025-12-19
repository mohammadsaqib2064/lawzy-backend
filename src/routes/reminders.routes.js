import express from 'express';
import {
  getReminders,
  getReminderById,
  createReminder,
  updateReminder,
  deleteReminder,
  createReminderSchema,
  updateReminderSchema,
} from '../controllers/reminders.controller.js';
import { verifyToken } from '../middlewares/auth.js';
import { validate, validateParams } from '../middlewares/validate.js';
import { apiLimiter } from '../middlewares/rateLimiter.js';
import { z } from 'zod';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);
router.use(apiLimiter);

// Params validation schema
const idParamSchema = z.object({
  id: z.string().min(1),
});

/**
 * @route   GET /api/reminders
 * @desc    Get all reminders
 * @access  Private
 */
router.get('/', getReminders);

/**
 * @route   GET /api/reminders/:id
 * @desc    Get reminder by ID
 * @access  Private
 */
router.get('/:id', validateParams(idParamSchema), getReminderById);

/**
 * @route   POST /api/reminders
 * @desc    Create new reminder
 * @access  Private
 */
router.post('/', validate(createReminderSchema), createReminder);

/**
 * @route   PUT /api/reminders/:id
 * @desc    Update reminder
 * @access  Private
 */
router.put('/:id', validateParams(idParamSchema), validate(updateReminderSchema), updateReminder);

/**
 * @route   DELETE /api/reminders/:id
 * @desc    Delete reminder
 * @access  Private
 */
router.delete('/:id', validateParams(idParamSchema), deleteReminder);

export default router;

