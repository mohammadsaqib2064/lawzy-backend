import { db } from '../config/firebase.js';
import { z } from 'zod';
import { updateUserStats } from '../services/user.service.js';

// Validation schemas
export const createCaseSchema = z.object({
  title: z.string().min(1).max(200),
  caseNumber: z.string().max(100).optional(),
  clientId: z.string().min(1).optional(),
  clientName: z.string().max(200).optional(), // Add clientName field
  status: z.enum(['active', 'closed', 'pending']).default('active'),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  description: z.string().max(5000).optional(),
  courtName: z.string().max(200).optional(),
  judgeName: z.string().max(200).optional(),
  nextHearingDate: z.string().optional(),
});

export const updateCaseSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  caseNumber: z.string().max(100).optional(),
  clientId: z.string().min(1).optional(),
  clientName: z.string().max(200).optional(), // Add clientName field
  status: z.enum(['active', 'closed', 'pending']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  description: z.string().max(5000).optional(),
  courtName: z.string().max(200).optional(),
  judgeName: z.string().max(200).optional(),
  nextHearingDate: z.string().optional(),
});

/**
 * Get all cases
 * GET /api/cases
 */
export const getCases = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { status, clientId } = req.query;

    let query = db
      .collection('users')
      .doc(userId)
      .collection('cases')
      .orderBy('createdAt', 'desc');

    if (status) {
      query = query.where('status', '==', status);
    }
    if (clientId) {
      query = query.where('clientId', '==', clientId);
    }

    const casesSnapshot = await query.get();

    const cases = [];
    casesSnapshot.forEach((doc) => {
      cases.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    res.json({
      success: true,
      data: { cases },
      count: cases.length,
    });
  } catch (error) {
    console.error('Error getting cases:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get cases',
    });
  }
};

/**
 * Get case by ID
 * GET /api/cases/:id
 */
export const getCaseById = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const caseDoc = await db
      .collection('users')
      .doc(userId)
      .collection('cases')
      .doc(id)
      .get();

    if (!caseDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Case not found',
      });
    }

    res.json({
      success: true,
      data: {
        case: {
          id: caseDoc.id,
          ...caseDoc.data(),
        },
      },
    });
  } catch (error) {
    console.error('Error getting case:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get case',
    });
  }
};

/**
 * Create case
 * POST /api/cases
 */
export const createCase = async (req, res) => {
  try {
    const userId = req.user.uid;
    const caseData = req.body;

    const caseRef = db
      .collection('users')
      .doc(userId)
      .collection('cases')
      .doc();

    const dataToSave = {
      ...caseData,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await caseRef.set(dataToSave);

    // Update user stats
    await updateUserStats(userId, 'totalCases', 1);

    const createdDoc = await caseRef.get();
    res.status(201).json({
      success: true,
      data: {
        case: {
          id: createdDoc.id,
          ...createdDoc.data(),
        },
      },
      message: 'Case created successfully',
    });
  } catch (error) {
    console.error('Error creating case:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to create case',
    });
  }
};

/**
 * Update case
 * PUT /api/cases/:id
 */
export const updateCase = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;
    const updates = req.body;

    const caseRef = db
      .collection('users')
      .doc(userId)
      .collection('cases')
      .doc(id);

    const caseDoc = await caseRef.get();
    if (!caseDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Case not found',
      });
    }

    const dataToUpdate = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    await caseRef.update(dataToUpdate);

    const updatedDoc = await caseRef.get();
    res.json({
      success: true,
      data: {
        case: {
          id: updatedDoc.id,
          ...updatedDoc.data(),
        },
      },
      message: 'Case updated successfully',
    });
  } catch (error) {
    console.error('Error updating case:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to update case',
    });
  }
};

/**
 * Delete case
 * DELETE /api/cases/:id
 */
export const deleteCase = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const caseRef = db
      .collection('users')
      .doc(userId)
      .collection('cases')
      .doc(id);

    const caseDoc = await caseRef.get();
    if (!caseDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Case not found',
      });
    }

    await caseRef.delete();

    // Update user stats
    await updateUserStats(userId, 'totalCases', -1);

    res.json({
      success: true,
      message: 'Case deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting case:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to delete case',
    });
  }
};

