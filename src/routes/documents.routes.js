import express from 'express';
import {
  getDocuments,
  getDocumentById,
  createDocument,
  updateDocument,
  deleteDocument,
  createDocumentSchema,
  updateDocumentSchema,
} from '../controllers/documents.controller.js';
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
 * @route   GET /api/documents
 * @desc    Get all documents
 * @access  Private
 */
router.get('/', getDocuments);

/**
 * @route   GET /api/documents/:id
 * @desc    Get document by ID
 * @access  Private
 */
router.get('/:id', validateParams(idParamSchema), getDocumentById);

/**
 * @route   POST /api/documents
 * @desc    Create new document
 * @access  Private
 */
router.post('/', validate(createDocumentSchema), createDocument);

/**
 * @route   PUT /api/documents/:id
 * @desc    Update document
 * @access  Private
 */
router.put('/:id', validateParams(idParamSchema), validate(updateDocumentSchema), updateDocument);

/**
 * @route   DELETE /api/documents/:id
 * @desc    Delete document
 * @access  Private
 */
router.delete('/:id', validateParams(idParamSchema), deleteDocument);

export default router;

