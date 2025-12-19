import * as reminderService from '../services/reminder.service.js';
import { z } from 'zod';
import { updateUserStats } from '../services/user.service.js';

// Validation schemas
export const createReminderSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  dueDate: z.string().datetime().optional(), // Optional if date and time are provided separately
  date: z.string().optional(), // Date in YYYY-MM-DD format
  time: z.string().optional(), // Time in HH:MM format
  caseId: z.string().optional(),
  clientId: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  status: z.enum(['upcoming', 'completed']).optional(),
}).refine((data) => {
  // Either dueDate must be provided, or both date and time must be provided
  return data.dueDate || (data.date && data.time);
}, {
  message: "Either dueDate or both date and time must be provided",
});

export const updateReminderSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  dueDate: z.string().datetime().optional(),
  date: z.string().optional(), // Date in YYYY-MM-DD format
  time: z.string().optional(), // Time in HH:MM format
  caseId: z.string().optional(),
  clientId: z.string().optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  completed: z.boolean().optional(),
  status: z.enum(['upcoming', 'completed']).optional(),
});

/**
 * Get all reminders
 * GET /api/reminders
 */
export const getReminders = async (req, res) => {
  try {
    const userId = req.user.uid;
    const filters = {
      status: req.query.status,
      caseId: req.query.caseId,
      completed: req.query.completed === 'true' ? true : req.query.completed === 'false' ? false : undefined,
    };

    // Remove undefined filters
    Object.keys(filters).forEach((key) => filters[key] === undefined && delete filters[key]);

    const reminders = await reminderService.getUserReminders(userId, filters);

    res.json({
      success: true,
      data: { reminders },
      count: reminders.length,
    });
  } catch (error) {
    console.error('Error getting reminders:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get reminders',
    });
  }
};

/**
 * Get reminder by ID
 * GET /api/reminders/:id
 */
export const getReminderById = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const reminder = await reminderService.getReminderById(userId, id);

    if (!reminder) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Reminder not found',
      });
    }

    res.json({
      success: true,
      data: { reminder },
    });
  } catch (error) {
    console.error('Error getting reminder:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get reminder',
    });
  }
};

/**
 * Create reminder
 * POST /api/reminders
 */
export const createReminder = async (req, res) => {
  try {
    const userId = req.user.uid;
    const reminderData = req.body;

    const reminder = await reminderService.createReminder(userId, reminderData);

    // Update user stats
    await updateUserStats(userId, 'totalReminders', 1);

    res.status(201).json({
      success: true,
      data: { reminder },
      message: 'Reminder created successfully',
    });
  } catch (error) {
    console.error('Error creating reminder:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to create reminder',
    });
  }
};

/**
 * Update reminder
 * PUT /api/reminders/:id
 */
export const updateReminder = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;
    const updates = req.body;

    const reminder = await reminderService.updateReminder(userId, id, updates);

    res.json({
      success: true,
      data: { reminder },
      message: 'Reminder updated successfully',
    });
  } catch (error) {
    console.error('Error updating reminder:', error);
    
    if (error.message === 'Reminder not found') {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to update reminder',
    });
  }
};

/**
 * Delete reminder
 * DELETE /api/reminders/:id
 */
export const deleteReminder = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    await reminderService.deleteReminder(userId, id);

    // Update user stats
    await updateUserStats(userId, 'totalReminders', -1);

    res.json({
      success: true,
      message: 'Reminder deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting reminder:', error);
    
    if (error.message === 'Reminder not found') {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to delete reminder',
    });
  }
};

