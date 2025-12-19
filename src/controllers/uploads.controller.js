import * as uploadService from '../services/upload.service.js';
import { z } from 'zod';
import multer from 'multer';

// Configure multer for file upload (memory storage)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB max
  },
});

// Export multer middleware
export const uploadMiddleware = upload.single('file');

// Validation schemas
export const uploadFileSchema = z.object({
  fileName: z.string().min(1).max(255),
  contentType: z.string().min(1),
  fileSize: z.number().int().positive().max(10 * 1024 * 1024), // 10MB max
  documentId: z.string().optional(),
});

export const saveFileSchema = z.object({
  fileUrl: z.string().url(),
  publicId: z.string().min(1),
  fileName: z.string().min(1),
  originalName: z.string().min(1),
  contentType: z.string().min(1),
  fileSize: z.number().int().positive(),
  folder: z.string().optional(),
  documentId: z.string().optional(),
});

/**
 * Upload file to Cloudinary
 * POST /api/uploads/upload-file
 */
export const uploadFile = async (req, res) => {
  try {
    const userId = req.user.uid;
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: 'No file provided',
      });
    }

    const { documentId } = req.body;

    // Upload file to Cloudinary
    const uploadResult = await uploadService.uploadFile(
      file.buffer,
      file.originalname,
      file.mimetype,
      userId
    );

    // Save metadata to Firestore
    const savedFile = await uploadService.saveFileMetadata(userId, {
      ...uploadResult,
      documentId: documentId || null,
    });

    res.status(201).json({
      success: true,
      data: { file: savedFile },
      message: 'File uploaded successfully',
    });
  } catch (error) {
    console.error('Error uploading file:', error);
    
    if (error.message.includes('exceeds maximum limit') || error.message.includes('not allowed')) {
      return res.status(400).json({
        success: false,
        error: 'Validation Error',
        message: error.message,
      });
    }

    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to upload file',
    });
  }
};

/**
 * Save file metadata (for backward compatibility)
 * POST /api/uploads/save-file
 */
export const saveFile = async (req, res) => {
  try {
    const userId = req.user.uid;
    const fileMetadata = req.body;

    const savedFile = await uploadService.saveFileMetadata(userId, fileMetadata);

    res.status(201).json({
      success: true,
      data: { file: savedFile },
      message: 'File metadata saved successfully',
    });
  } catch (error) {
    console.error('Error saving file metadata:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to save file metadata',
    });
  }
};

