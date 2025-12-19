import * as userService from '../services/user.service.js';
import { z } from 'zod';

// Validation schemas
export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  phone: z.string().max(20).optional(),
  fullName: z.string().min(1).max(200).optional(),
  preferences: z.object({
    dateFormat: z.string().optional(),
    emailNotifications: z.boolean().optional(),
  }).optional(),
}).passthrough();

/**
 * Get user profile
 * GET /api/users/profile
 */
export const getProfile = async (req, res) => {
  try {
    const userId = req.user.uid;
    const profile = await userService.getUserProfile(userId);

    if (!profile) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'User profile not found',
      });
    }

    res.json({
      success: true,
      data: { profile },
    });
  } catch (error) {
    console.error('Error getting profile:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get user profile',
    });
  }
};

/**
 * Update user profile
 * PUT /api/users/profile
 */
export const updateProfile = async (req, res) => {
  try {
    const userId = req.user.uid;
    const updates = req.body;

    const updatedProfile = await userService.updateUserProfile(userId, updates);

    res.json({
      success: true,
      data: { profile: updatedProfile },
      message: 'Profile updated successfully',
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    
    if (error.message === 'User not found') {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to update user profile',
    });
  }
};

