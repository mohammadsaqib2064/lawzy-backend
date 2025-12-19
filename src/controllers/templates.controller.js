import { db } from '../config/firebase.js';
import { z } from 'zod';
import { updateUserStats } from '../services/user.service.js';

// Validation schemas
export const createTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(2000).optional(),
  content: z.string().max(50000).optional(),
});

export const updateTemplateSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
  content: z.string().max(50000).optional(),
});

/**
 * Get all templates
 * GET /api/templates
 */
export const getTemplates = async (req, res) => {
  try {
    const userId = req.user.uid;
    const templatesSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('templates')
      .orderBy('createdAt', 'desc')
      .get();

    const templates = [];
    templatesSnapshot.forEach((doc) => {
      templates.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    res.json({
      success: true,
      data: { templates },
      count: templates.length,
    });
  } catch (error) {
    console.error('Error getting templates:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get templates',
    });
  }
};

/**
 * Get template by ID
 * GET /api/templates/:id
 */
export const getTemplateById = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const templateDoc = await db
      .collection('users')
      .doc(userId)
      .collection('templates')
      .doc(id)
      .get();

    if (!templateDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Template not found',
      });
    }

    res.json({
      success: true,
      data: {
        template: {
          id: templateDoc.id,
          ...templateDoc.data(),
        },
      },
    });
  } catch (error) {
    console.error('Error getting template:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get template',
    });
  }
};

/**
 * Create template
 * POST /api/templates
 */
export const createTemplate = async (req, res) => {
  try {
    const userId = req.user.uid;
    const templateData = req.body;

    const templateRef = db
      .collection('users')
      .doc(userId)
      .collection('templates')
      .doc();

    const dataToSave = {
      ...templateData,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await templateRef.set(dataToSave);

    // Update user stats
    await updateUserStats(userId, 'totalTemplates', 1);

    const createdDoc = await templateRef.get();
    res.status(201).json({
      success: true,
      data: {
        template: {
          id: createdDoc.id,
          ...createdDoc.data(),
        },
      },
      message: 'Template created successfully',
    });
  } catch (error) {
    console.error('Error creating template:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'Failed to create template',
    });
  }
};

/**
 * Update template
 * PUT /api/templates/:id
 */
export const updateTemplate = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;
    const updates = req.body;

    const templateRef = db
      .collection('users')
      .doc(userId)
      .collection('templates')
      .doc(id);

    const templateDoc = await templateRef.get();
    if (!templateDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Template not found',
      });
    }

    const dataToUpdate = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    await templateRef.update(dataToUpdate);

    const updatedDoc = await templateRef.get();
    res.json({
      success: true,
      data: {
        template: {
          id: updatedDoc.id,
          ...updatedDoc.data(),
        },
      },
      message: 'Template updated successfully',
    });
  } catch (error) {
    console.error('Error updating template:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'Failed to update template',
    });
  }
};

/**
 * Delete template
 * DELETE /api/templates/:id
 */
export const deleteTemplate = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const templateRef = db
      .collection('users')
      .doc(userId)
      .collection('templates')
      .doc(id);

    const templateDoc = await templateRef.get();
    if (!templateDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Template not found',
      });
    }

    await templateRef.delete();

    // Update user stats
    await updateUserStats(userId, 'totalTemplates', -1);

    res.json({
      success: true,
      message: 'Template deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting template:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'Failed to delete template',
    });
  }
};

