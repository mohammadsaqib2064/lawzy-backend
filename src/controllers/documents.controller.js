import { db } from '../config/firebase.js';
import { z } from 'zod';
import { updateUserStats } from '../services/user.service.js';

// Validation schemas
export const createDocumentSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.enum(['case', 'client', 'general']).optional(),
  description: z.union([z.string().max(2000), z.literal('')]).optional(),
  fileUrl: z.union([z.string().url(), z.literal('')]).optional(),
});

export const updateDocumentSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  type: z.enum(['case', 'client', 'general']).optional(),
  description: z.string().max(2000).optional(),
  fileUrl: z.string().url().optional(),
});

/**
 * Get all documents
 * GET /api/documents
 */
export const getDocuments = async (req, res) => {
  try {
    const userId = req.user.uid;
    const documentsSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('documents')
      .orderBy('createdAt', 'desc')
      .get();

    const documents = [];
    documentsSnapshot.forEach((doc) => {
      documents.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    res.json({
      success: true,
      data: { documents },
      count: documents.length,
    });
  } catch (error) {
    console.error('Error getting documents:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get documents',
    });
  }
};

/**
 * Get document by ID
 * GET /api/documents/:id
 */
export const getDocumentById = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const documentDoc = await db
      .collection('users')
      .doc(userId)
      .collection('documents')
      .doc(id)
      .get();

    if (!documentDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Document not found',
      });
    }

    res.json({
      success: true,
      data: {
        document: {
          id: documentDoc.id,
          ...documentDoc.data(),
        },
      },
    });
  } catch (error) {
    console.error('Error getting document:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get document',
    });
  }
};

/**
 * Create document
 * POST /api/documents
 */
export const createDocument = async (req, res) => {
  try {
    const userId = req.user.uid;
    const documentData = req.body;

    const documentRef = db
      .collection('users')
      .doc(userId)
      .collection('documents')
      .doc();

    const dataToSave = {
      ...documentData,
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await documentRef.set(dataToSave);

    // Update user stats
    await updateUserStats(userId, 'totalDocuments', 1);

    const createdDoc = await documentRef.get();
    res.status(201).json({
      success: true,
      data: {
        document: {
          id: createdDoc.id,
          ...createdDoc.data(),
        },
      },
      message: 'Document created successfully',
    });
  } catch (error) {
    console.error('Error creating document:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'Failed to create document',
    });
  }
};

/**
 * Update document
 * PUT /api/documents/:id
 */
export const updateDocument = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;
    const updates = req.body;

    const documentRef = db
      .collection('users')
      .doc(userId)
      .collection('documents')
      .doc(id);

    const documentDoc = await documentRef.get();
    if (!documentDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Document not found',
      });
    }

    const dataToUpdate = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    await documentRef.update(dataToUpdate);

    const updatedDoc = await documentRef.get();
    res.json({
      success: true,
      data: {
        document: {
          id: updatedDoc.id,
          ...updatedDoc.data(),
        },
      },
      message: 'Document updated successfully',
    });
  } catch (error) {
    console.error('Error updating document:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'Failed to update document',
    });
  }
};

/**
 * Delete document
 * DELETE /api/documents/:id
 */
export const deleteDocument = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const documentRef = db
      .collection('users')
      .doc(userId)
      .collection('documents')
      .doc(id);

    const documentDoc = await documentRef.get();
    if (!documentDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Document not found',
      });
    }

    await documentRef.delete();

    // Update user stats
    await updateUserStats(userId, 'totalDocuments', -1);

    res.json({
      success: true,
      message: 'Document deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting document:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'Failed to delete document',
    });
  }
};

