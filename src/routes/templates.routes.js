import express from 'express';
import {
  getTemplates,
  getTemplateById,
  createTemplate,
  updateTemplate,
  deleteTemplate,
  createTemplateSchema,
  updateTemplateSchema,
} from '../controllers/templates.controller.js';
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
 * @route   GET /api/templates
 * @desc    Get all templates
 * @access  Private
 */
router.get('/', getTemplates);

/**
 * @route   GET /api/templates/:id
 * @desc    Get template by ID
 * @access  Private
 */
router.get('/:id', validateParams(idParamSchema), getTemplateById);

/**
 * @route   POST /api/templates
 * @desc    Create new template
 * @access  Private
 */
router.post('/', validate(createTemplateSchema), createTemplate);

/**
 * @route   PUT /api/templates/:id
 * @desc    Update template
 * @access  Private
 */
router.put('/:id', validateParams(idParamSchema), validate(updateTemplateSchema), updateTemplate);

/**
 * @route   DELETE /api/templates/:id
 * @desc    Delete template
 * @access  Private
 */
router.delete('/:id', validateParams(idParamSchema), deleteTemplate);

export default router;

