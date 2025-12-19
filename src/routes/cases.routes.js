import express from 'express';
import {
  getCases,
  getCaseById,
  createCase,
  updateCase,
  deleteCase,
  createCaseSchema,
  updateCaseSchema,
} from '../controllers/cases.controller.js';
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
 * @route   GET /api/cases
 * @desc    Get all cases
 * @access  Private
 */
router.get('/', getCases);

/**
 * @route   GET /api/cases/:id
 * @desc    Get case by ID
 * @access  Private
 */
router.get('/:id', validateParams(idParamSchema), getCaseById);

/**
 * @route   POST /api/cases
 * @desc    Create new case
 * @access  Private
 */
router.post('/', validate(createCaseSchema), createCase);

/**
 * @route   PUT /api/cases/:id
 * @desc    Update case
 * @access  Private
 */
router.put('/:id', validateParams(idParamSchema), validate(updateCaseSchema), updateCase);

/**
 * @route   DELETE /api/cases/:id
 * @desc    Delete case
 * @access  Private
 */
router.delete('/:id', validateParams(idParamSchema), deleteCase);

export default router;

