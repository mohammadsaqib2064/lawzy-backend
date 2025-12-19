// Firebase Storage code removed - Now using Cloudinary
// import { storage } from '../config/firebase.js';
import { db } from '../config/firebase.js';
import dotenv from 'dotenv';
import * as cloudinaryService from './cloudinary.service.js';

dotenv.config();

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
const ALLOWED_EXTENSIONS = ['.pdf', '.doc', '.docx'];

/**
 * Upload file to Cloudinary (replaces Firebase Storage signed URL)
 * @param {Buffer} fileBuffer - File buffer
 * @param {string} fileName - File name
 * @param {string} contentType - File content type
 * @param {string} userId - User ID
 * @returns {Promise<Object>} Upload result
 */
export const uploadFile = async (fileBuffer, fileName, contentType, userId) => {
  try {
    // Validate file size
    if (fileBuffer.length > MAX_FILE_SIZE) {
      throw new Error(`File size exceeds maximum limit of ${MAX_FILE_SIZE / 1024 / 1024}MB`);
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(contentType)) {
      throw new Error(`File type not allowed. Allowed types: PDF, DOC, DOCX`);
    }

    // Validate file extension
    const fileExtension = fileName.substring(fileName.lastIndexOf('.')).toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(fileExtension)) {
      throw new Error(`File extension not allowed. Allowed extensions: ${ALLOWED_EXTENSIONS.join(', ')}`);
    }

    // Upload to Cloudinary
    const uploadResult = await cloudinaryService.uploadToCloudinary(
      fileBuffer,
      fileName,
      contentType,
      userId
    );

    return {
      fileUrl: uploadResult.fileUrl,
      publicId: uploadResult.publicId,
      fileName: uploadResult.fileName,
      originalName: uploadResult.originalName,
      fileSize: uploadResult.fileSize,
      contentType: uploadResult.contentType,
      folder: uploadResult.folder,
    };
  } catch (error) {
    console.error('Error uploading file:', error);
    throw error;
  }
};

/**
 * Save file metadata to Firestore (Cloudinary URL included)
 * @param {string} userId - User ID
 * @param {Object} fileMetadata - File metadata
 */
export const saveFileMetadata = async (userId, fileMetadata) => {
  try {
    const { fileUrl, publicId, fileName, originalName, contentType, fileSize, documentId, folder } = fileMetadata;

    // Only save essential fields to reduce Firestore storage
    const metadata = {
      originalName, // Original file name (for download)
      publicId: publicId, // Cloudinary public ID (for deletion)
      fileUrl: fileUrl, // Cloudinary secure URL (for viewing/downloading)
      contentType, // File type (for proper handling)
      fileSize, // File size (for display)
      userId, // User ID (for security)
      createdAt: new Date().toISOString(),
    };

    // If documentId is provided, update the document
    if (documentId) {
      const docRef = db
        .collection('users')
        .doc(userId)
        .collection('documents')
        .doc(documentId);

      const doc = await docRef.get();
      if (doc.exists) {
        // Update only file-related fields, keep existing document fields (name, type, description)
        await docRef.update({
          fileUrl: metadata.fileUrl,
          publicId: metadata.publicId,
          originalName: metadata.originalName,
          contentType: metadata.contentType,
          fileSize: metadata.fileSize,
          updatedAt: new Date().toISOString(),
        });
        const updatedDoc = await docRef.get();
        return {
          id: updatedDoc.id,
          ...updatedDoc.data(),
        };
      }
    }

    // Otherwise, create new file metadata entry
    const fileRef = db
      .collection('users')
      .doc(userId)
      .collection('files')
      .doc();

    await fileRef.set(metadata);

    const createdDoc = await fileRef.get();
    return {
      id: createdDoc.id,
      ...createdDoc.data(),
    };
  } catch (error) {
    console.error('Error saving file metadata:', error);
    throw new Error(`Failed to save file metadata: ${error.message}`);
  }
};

/**
 * Delete file from Cloudinary and Firestore
 * @param {string} userId - User ID
 * @param {string} publicId - Cloudinary public ID
 */
export const deleteFile = async (userId, publicId) => {
  try {
    // Delete from Cloudinary
    await cloudinaryService.deleteFromCloudinary(publicId);

    // Delete metadata from Firestore
    const filesSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('files')
      .where('publicId', '==', publicId)
      .get();

    const deletePromises = filesSnapshot.docs.map((doc) => doc.ref.delete());
    await Promise.all(deletePromises);

    // Also check documents collection
    const documentsSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('documents')
      .where('publicId', '==', publicId)
      .get();

    const documentDeletePromises = documentsSnapshot.docs.map((doc) => doc.ref.delete());
    await Promise.all(documentDeletePromises);

    return { success: true };
  } catch (error) {
    console.error('Error deleting file:', error);
    throw new Error(`Failed to delete file: ${error.message}`);
  }
};

