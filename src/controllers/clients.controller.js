import { db } from '../config/firebase.js';
import { z } from 'zod';
import { updateUserStats } from '../services/user.service.js';

// Validation schemas
export const createClientSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  fullName: z.string().min(1).max(200).optional(),
  email: z.string().email().max(200).optional(),
  phone: z.string().max(20).optional(),
  address: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export const updateClientSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  fullName: z.string().min(1).max(200).optional(),
  email: z.string().email().max(200).optional(),
  phone: z.string().max(20).optional(),
  address: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

/**
 * Get all clients
 * GET /api/clients
 */
export const getClients = async (req, res) => {
  try {
    const userId = req.user.uid;
    const clientsSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('clients')
      .orderBy('createdAt', 'desc')
      .get();

    const clients = [];
    clientsSnapshot.forEach((doc) => {
      clients.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    res.json({
      success: true,
      data: { clients },
      count: clients.length,
    });
  } catch (error) {
    console.error('Error getting clients:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get clients',
    });
  }
};

/**
 * Get client by ID
 * GET /api/clients/:id
 */
export const getClientById = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const clientDoc = await db
      .collection('users')
      .doc(userId)
      .collection('clients')
      .doc(id)
      .get();

    if (!clientDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Client not found',
      });
    }

    res.json({
      success: true,
      data: {
        client: {
          id: clientDoc.id,
          ...clientDoc.data(),
        },
      },
    });
  } catch (error) {
    console.error('Error getting client:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to get client',
    });
  }
};

/**
 * Create client
 * POST /api/clients
 */
export const createClient = async (req, res) => {
  try {
    const userId = req.user.uid;
    const clientData = req.body;

    // Normalize name/fullName - use fullName if provided, otherwise name
    const fullName = clientData.fullName || clientData.name;

    const clientRef = db
      .collection('users')
      .doc(userId)
      .collection('clients')
      .doc();

    const dataToSave = {
      fullName,
      email: clientData.email || '',
      phone: clientData.phone || '',
      status: clientData.status || 'active',
      userId,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await clientRef.set(dataToSave);

    // Update user stats
    await updateUserStats(userId, 'totalClients', 1);

    const createdDoc = await clientRef.get();
    res.status(201).json({
      success: true,
      data: {
        client: {
          id: createdDoc.id,
          ...createdDoc.data(),
        },
      },
      message: 'Client created successfully',
    });
  } catch (error) {
    console.error('Error creating client:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'Failed to create client',
      ...(process.env.NODE_ENV === 'development' && { details: error.stack }),
    });
  }
};

/**
 * Update client
 * PUT /api/clients/:id
 */
export const updateClient = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;
    const updates = req.body;

    const clientRef = db
      .collection('users')
      .doc(userId)
      .collection('clients')
      .doc(id);

    const clientDoc = await clientRef.get();
    if (!clientDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Client not found',
      });
    }

    // Normalize name/fullName
    const dataToUpdate = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    // If name is provided but fullName is not, use name as fullName
    if (dataToUpdate.name && !dataToUpdate.fullName) {
      dataToUpdate.fullName = dataToUpdate.name;
      delete dataToUpdate.name;
    }
    // If fullName is provided, use it
    else if (dataToUpdate.fullName) {
      delete dataToUpdate.name;
    }

    await clientRef.update(dataToUpdate);

    const updatedDoc = await clientRef.get();
    res.json({
      success: true,
      data: {
        client: {
          id: updatedDoc.id,
          ...updatedDoc.data(),
        },
      },
      message: 'Client updated successfully',
    });
  } catch (error) {
    console.error('Error updating client:', error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      stack: error.stack,
    });
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: error.message || 'Failed to update client',
      ...(process.env.NODE_ENV === 'development' && { details: error.stack }),
    });
  }
};

/**
 * Delete client
 * DELETE /api/clients/:id
 */
export const deleteClient = async (req, res) => {
  try {
    const userId = req.user.uid;
    const { id } = req.params;

    const clientRef = db
      .collection('users')
      .doc(userId)
      .collection('clients')
      .doc(id);

    const clientDoc = await clientRef.get();
    if (!clientDoc.exists) {
      return res.status(404).json({
        success: false,
        error: 'Not Found',
        message: 'Client not found',
      });
    }

    await clientRef.delete();

    // Update user stats
    await updateUserStats(userId, 'totalClients', -1);

    res.json({
      success: true,
      message: 'Client deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting client:', error);
    res.status(500).json({
      success: false,
      error: 'Internal Server Error',
      message: 'Failed to delete client',
    });
  }
};

