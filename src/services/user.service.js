import { db } from '../config/firebase.js';
import admin from 'firebase-admin';

/**
 * Get user profile from Firestore
 * @param {string} userId - User ID
 */
export const getUserProfile = async (userId) => {
  try {
    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      return null;
    }

    return {
      id: userDoc.id,
      ...userDoc.data(),
    };
  } catch (error) {
    console.error('Error getting user profile:', error);
    throw new Error(`Failed to get user profile: ${error.message}`);
  }
};

/**
 * Create or update user profile in Firestore
 * @param {string} userId - User ID
 * @param {Object} userData - User data
 */
export const createOrUpdateUserProfile = async (userId, userData) => {
  try {
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    // Only allow specific fields to be saved (security: prevent unwanted fields)
    const allowedFields = ['email', 'fullName', 'phone', 'preferences', 'stats'];
    const dataToSave = {
      updatedAt: new Date().toISOString(),
    };

    // Copy only allowed fields from userData
    allowedFields.forEach(field => {
      if (userData[field] !== undefined) {
        dataToSave[field] = userData[field];
      }
    });

    // Handle 'name' field (convert to 'fullName')
    if (userData.name !== undefined && !userData.fullName) {
      dataToSave.fullName = userData.name;
    }

    // Clean preferences if provided - only keep allowed fields
    if (dataToSave.preferences) {
      dataToSave.preferences = {
        dateFormat: dataToSave.preferences.dateFormat || 'MM/DD/YYYY',
        emailNotifications: dataToSave.preferences.emailNotifications !== undefined ? dataToSave.preferences.emailNotifications : false,  // Default unchecked
      };
    } else if (!userDoc.exists) {
      // Set default preferences for new users
      dataToSave.preferences = {
        dateFormat: 'MM/DD/YYYY',
        emailNotifications: true,
      };
    }

    // Initialize stats for new users if not provided
    if (!userDoc.exists && !dataToSave.stats) {
      dataToSave.stats = {
        totalCases: 0,
        totalClients: 0,
        totalDocuments: 0,
        totalReminders: 0,
        totalTemplates: 0,  // Add this
      };
    }

    if (!userDoc.exists) {
      // Create new user - only save clean data
      dataToSave.createdAt = new Date().toISOString();
      await userRef.set(dataToSave);
    } else {
      // Update existing user - clean up old fields
      const existingData = userDoc.data();
      const existingPrefs = existingData.preferences || {};
      
      // ALWAYS clean preferences - ONLY keep dateFormat and emailNotifications
      if (dataToSave.preferences) {
        dataToSave.preferences = {
          dateFormat: dataToSave.preferences.dateFormat || existingPrefs.dateFormat || 'MM/DD/YYYY',
          emailNotifications: dataToSave.preferences.emailNotifications !== undefined 
            ? dataToSave.preferences.emailNotifications 
            : (existingPrefs.emailNotifications !== undefined ? existingPrefs.emailNotifications : true),
        };
      } else {
        dataToSave.preferences = {
          dateFormat: existingPrefs.dateFormat || 'MM/DD/YYYY',
          emailNotifications: existingPrefs.emailNotifications !== undefined ? existingPrefs.emailNotifications : true,
        };
      }
      
      // STEP 1: Delete old nested preference fields first (if any exist)
      const oldPrefFields = ['pushNotifications', 'reminderNotifications', 'timeFormat', 'timezone'];
      const hasOldPrefFields = oldPrefFields.some(field => existingPrefs[field] !== undefined);
      
      if (hasOldPrefFields) {
        const fieldsToDelete = {};
        oldPrefFields.forEach(field => {
          if (existingPrefs[field] !== undefined) {
            fieldsToDelete[`preferences.${field}`] = admin.firestore.FieldValue.delete();
          }
        });
        await userRef.update(fieldsToDelete);
      }
      
      // STEP 2: Delete profilePhoto if exists
      if (existingData.profilePhoto !== undefined) {
        await userRef.update({
          profilePhoto: admin.firestore.FieldValue.delete()
        });
      }
      
      // STEP 3: Update with clean data (preferences object completely replaced - old nested fields already deleted)
      await userRef.update(dataToSave);
    }

    const updatedDoc = await userRef.get();
    return {
      id: updatedDoc.id,
      ...updatedDoc.data(),
    };
  } catch (error) {
    console.error('Error creating/updating user profile:', error);
    throw new Error(`Failed to save user profile: ${error.message}`);
  }
};

/**
 * Update user profile
 * @param {string} userId - User ID
 * @param {Object} updates - Fields to update
 */
export const updateUserProfile = async (userId, updates) => {
  try {
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new Error('User not found');
    }

    const existingData = userDoc.data();
    const existingPreferences = existingData.preferences || {};

    // Build update object - ONLY allowed fields
    const dataToUpdate = {
      updatedAt: new Date().toISOString(),
    };

    // Handle fullName (from 'name' or 'fullName')
    if (updates.name !== undefined && !updates.fullName) {
      dataToUpdate.fullName = updates.name;
    } else if (updates.fullName !== undefined) {
      dataToUpdate.fullName = updates.fullName;
    }

    // Handle phone
    if (updates.phone !== undefined) {
      dataToUpdate.phone = updates.phone;
    }

    // ALWAYS clean preferences - ONLY keep dateFormat and emailNotifications
    if (updates.preferences) {
      // Use new values from updates if provided, otherwise keep existing values
      dataToUpdate.preferences = {
        dateFormat: updates.preferences.dateFormat !== undefined && updates.preferences.dateFormat !== null
          ? updates.preferences.dateFormat
          : (existingPreferences.dateFormat || 'MM/DD/YYYY'),
        emailNotifications: updates.preferences.emailNotifications !== undefined
          ? updates.preferences.emailNotifications
          : (existingPreferences.emailNotifications !== undefined ? existingPreferences.emailNotifications : false),  // Default unchecked
      };
    } else {
      // If preferences not being updated, keep existing ones (don't overwrite)
      if (existingPreferences.dateFormat || existingPreferences.emailNotifications !== undefined) {
        dataToUpdate.preferences = {
          dateFormat: existingPreferences.dateFormat || 'MM/DD/YYYY',
          emailNotifications: existingPreferences.emailNotifications !== undefined ? existingPreferences.emailNotifications : false,  // Default unchecked
        };
      }
    }
    
    // STEP 1: Delete old nested preference fields first (if any exist)
    const oldPrefFields = ['pushNotifications', 'reminderNotifications', 'timeFormat', 'timezone'];
    const hasOldPrefFields = oldPrefFields.some(field => existingPreferences[field] !== undefined);
    
    if (hasOldPrefFields) {
      const fieldsToDelete = {};
      oldPrefFields.forEach(field => {
        if (existingPreferences[field] !== undefined) {
          fieldsToDelete[`preferences.${field}`] = admin.firestore.FieldValue.delete();
        }
      });
      await userRef.update(fieldsToDelete);
    }
    
    // STEP 2: Delete profilePhoto if exists
    if (existingData.profilePhoto !== undefined) {
      await userRef.update({
        profilePhoto: admin.firestore.FieldValue.delete()
      });
    }
    
    // STEP 3: Update with clean data (preferences object completely replaced - old nested fields already deleted)
    await userRef.update(dataToUpdate);

    const updatedDoc = await userRef.get();
    return {
      id: updatedDoc.id,
      ...updatedDoc.data(),
    };
  } catch (error) {
    console.error('Error updating user profile:', error);
    throw new Error(`Failed to update user profile: ${error.message}`);
  }
};

export const updateUserStats = async (userId, statType, increment = 1) => {
  try {
    const userRef = db.collection('users').doc(userId);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      throw new Error('User not found');
    }

    const validStatTypes = ['totalCases', 'totalClients', 'totalDocuments', 'totalReminders', 'totalTemplates']; // Add 'totalTemplates'
    if (!validStatTypes.includes(statType)) {
      throw new Error(`Invalid stat type: ${statType}`);
    }

    const existingData = userDoc.data();
    const currentStats = existingData.stats || {
      totalCases: 0,
      totalClients: 0,
      totalDocuments: 0,
      totalReminders: 0,
      totalTemplates: 0,  // Add this
    };

    // Calculate new value (ensure it doesn't go below 0)
    const newValue = Math.max(0, (currentStats[statType] || 0) + increment);

    // Update stats
    await userRef.update({
      'stats': {
        ...currentStats,
        [statType]: newValue,
      },
      updatedAt: new Date().toISOString(),
    });

    return {
      ...currentStats,
      [statType]: newValue,
    };
  } catch (error) {
    console.error('Error updating user stats:', error);
    return null;
  }
};

