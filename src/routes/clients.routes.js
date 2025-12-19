import express from 'express';
import {
  getClients,
  getClientById,
  createClient,
  updateClient,
  deleteClient,
  createClientSchema,
  updateClientSchema,
} from '../controllers/clients.controller.js';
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
 * @route   GET /api/clients
 * @desc    Get all clients
 * @access  Private
 */
router.get('/', getClients);

/**
 * @route   GET /api/clients/:id
 * @desc    Get client by ID
 * @access  Private
 */
router.get('/:id', validateParams(idParamSchema), getClientById);

/**
 * @route   POST /api/clients
 * @desc    Create new client
 * @access  Private
 */
router.post('/', validate(createClientSchema), createClient);

/**
 * @route   PUT /api/clients/:id
 * @desc    Update client
 * @access  Private
 */
router.put('/:id', validateParams(idParamSchema), validate(updateClientSchema), updateClient);

/**
 * @route   DELETE /api/clients/:id
 * @desc    Delete client
 * @access  Private
 */
router.delete('/:id', validateParams(idParamSchema), deleteClient);

export default router;

