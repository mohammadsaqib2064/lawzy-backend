import express from 'express';
import {
  uploadFile,
  saveFile,
  uploadMiddleware,
  uploadFileSchema,
  saveFileSchema,
} from '../controllers/uploads.controller.js';
import { verifyToken } from '../middlewares/auth.js';
import { validate } from '../middlewares/validate.js';
import { uploadLimiter } from '../middlewares/rateLimiter.js';

const router = express.Router();

// All routes require authentication
router.use(verifyToken);
router.use(uploadLimiter);

/**
 * @route   POST /api/uploads/upload-file
 * @desc    Upload file to Cloudinary
 * @access  Private
 */
router.post('/upload-file', uploadMiddleware, uploadFile);

/**
 * @route   POST /api/uploads/save-file
 * @desc    Save file metadata (for backward compatibility)
 * @access  Private
 */
router.post('/save-file', validate(saveFileSchema), saveFile);

export default router;

