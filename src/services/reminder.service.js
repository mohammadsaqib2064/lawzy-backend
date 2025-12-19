import { db } from '../config/firebase.js';

/**
 * Get all reminders for a user
 * @param {string} userId - User ID
 * @param {Object} filters - Optional filters (status, caseId, etc.)
 */
export const getUserReminders = async (userId, filters = {}) => {
  try {
    let query = db.collection('users').doc(userId).collection('reminders');

    // Apply filters
    if (filters.status) {
      query = query.where('status', '==', filters.status);
    }
    if (filters.caseId) {
      query = query.where('caseId', '==', filters.caseId);
    }
    if (filters.completed !== undefined) {
      query = query.where('completed', '==', filters.completed);
    }

    const snapshot = await query.orderBy('dueDate', 'asc').get();

    const reminders = [];
    snapshot.forEach((doc) => {
      reminders.push({
        id: doc.id,
        ...doc.data(),
      });
    });

    return reminders;
  } catch (error) {
    console.error('Error getting reminders:', error);
    throw new Error(`Failed to get reminders: ${error.message}`);
  }
};

/**
 * Get a single reminder by ID
 * @param {string} userId - User ID
 * @param {string} reminderId - Reminder ID
 */
export const getReminderById = async (userId, reminderId) => {
  try {
    const reminderDoc = await db
      .collection('users')
      .doc(userId)
      .collection('reminders')
      .doc(reminderId)
      .get();

    if (!reminderDoc.exists) {
      return null;
    }

    return {
      id: reminderDoc.id,
      ...reminderDoc.data(),
    };
  } catch (error) {
    console.error('Error getting reminder:', error);
    throw new Error(`Failed to get reminder: ${error.message}`);
  }
};

/**
 * Create a new reminder
 * @param {string} userId - User ID
 * @param {Object} reminderData - Reminder data
 */
export const createReminder = async (userId, reminderData) => {
  try {
    const reminderRef = db
      .collection('users')
      .doc(userId)
      .collection('reminders')
      .doc();

    // Extract date and time from dueDate if not provided
    let date = reminderData.date;
    let time = reminderData.time;
    let dueDate = reminderData.dueDate;
    
    // If dueDate is provided, extract date and time from it
    if (dueDate && (!date || !time)) {
      const dueDateObj = new Date(dueDate);
      date = date || dueDateObj.toISOString().split('T')[0]; // YYYY-MM-DD format
      time = time || dueDateObj.toTimeString().slice(0, 5); // HH:MM format
    }
    
    if (date && time && !dueDate) {
      const dateTimeString = `${date}T${time}:00`;
      const dateTimeObj = new Date(dateTimeString);
      dueDate = dateTimeObj.toISOString();
    }
    
    if (!dueDate) {
      const now = new Date();
      dueDate = now.toISOString();
      date = date || now.toISOString().split('T')[0];
      time = time || now.toTimeString().slice(0, 5);
    }

    const dataToSave = {
      ...reminderData,
      userId,
      date: date,
      time: time,
      dueDate: dueDate,
      status: reminderData.completed ? 'completed' : 'upcoming',
      completed: reminderData.completed || false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await reminderRef.set(dataToSave);

    const createdDoc = await reminderRef.get();
    return {
      id: createdDoc.id,
      ...createdDoc.data(),
    };
  } catch (error) {
    console.error('Error creating reminder:', error);
    throw new Error(`Failed to create reminder: ${error.message}`);
  }
};

/**
 * Update a reminder
 * @param {string} userId - User ID
 * @param {string} reminderId - Reminder ID
 * @param {Object} updates - Fields to update
 */
export const updateReminder = async (userId, reminderId, updates) => {
  try {
    const reminderRef = db
      .collection('users')
      .doc(userId)
      .collection('reminders')
      .doc(reminderId);

    const reminderDoc = await reminderRef.get();
    if (!reminderDoc.exists) {
      throw new Error('Reminder not found');
    }

    const existingData = reminderDoc.data();
    
    // Extract date and time from dueDate if dueDate is updated
    let date = updates.date;
    let time = updates.time;
    let dueDate = updates.dueDate;
    
    // If dueDate is provided, extract date and time from it
    if (dueDate && (!date || !time)) {
      const dueDateObj = new Date(dueDate);
      date = date || dueDateObj.toISOString().split('T')[0]; // YYYY-MM-DD format
      time = time || dueDateObj.toTimeString().slice(0, 5); // HH:MM format
    }
    
    // If date and time are provided but dueDate is not, create dueDate from them
    if (date && time && !dueDate) {
      const dateTimeString = `${date}T${time}`;
      const dateTimeObj = new Date(dateTimeString);
      dueDate = dateTimeObj.toISOString();
    }
    
    if (!date) date = existingData.date;
    if (!time) time = existingData.time;
    if (!dueDate) dueDate = existingData.dueDate;
    
    if (!dueDate && date && time) {
      const dateTimeString = `${date}T${time}`;
      const dateTimeObj = new Date(dateTimeString);
      dueDate = dateTimeObj.toISOString();
    }

    let status = updates.status;
    if (updates.completed !== undefined) {
      status = updates.completed ? 'completed' : 'upcoming';
    } else if (!status) {
      status = existingData.status || 'upcoming';
    }

    const dataToUpdate = {
      ...updates,
      date: date,
      time: time,
      dueDate: dueDate,
      status: status,
      updatedAt: new Date().toISOString(),
    };

    await reminderRef.update(dataToUpdate);

    const updatedDoc = await reminderRef.get();
    return {
      id: updatedDoc.id,
      ...updatedDoc.data(),
    };
  } catch (error) {
    console.error('Error updating reminder:', error);
    throw new Error(`Failed to update reminder: ${error.message}`);
  }
};

/**
 * Delete a reminder
 * @param {string} userId - User ID
 * @param {string} reminderId - Reminder ID
 */
export const deleteReminder = async (userId, reminderId) => {
  try {
    const reminderRef = db
      .collection('users')
      .doc(userId)
      .collection('reminders')
      .doc(reminderId);

    const reminderDoc = await reminderRef.get();
    if (!reminderDoc.exists) {
      throw new Error('Reminder not found');
    }

    await reminderRef.delete();
    return { success: true };
  } catch (error) {
    console.error('Error deleting reminder:', error);
    throw new Error(`Failed to delete reminder: ${error.message}`);
  }
};

/**
 * Get all due reminders (for cron job)
 * @returns {Promise<Array>} Array of due reminders with user info
 */
export const getDueReminders = async () => {
  try {
    const now = new Date().toISOString();
    const dueReminders = [];

    let usersSnapshot;
    try {
      usersSnapshot = await db.collection('users').get();
    } catch (error) {
      if (error.code === 14 || error.message?.includes('UNAVAILABLE') || error.message?.includes('Name resolution failed')) {
        console.error('Network error: Cannot connect to Firestore:', error.message);
        throw error;
      }
      throw error;
    }

    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id;
      const userData = userDoc.data();

      if (!userData.email) {
        continue;
      }

      try {
        const remindersSnapshot = await db
          .collection('users')
          .doc(userId)
          .collection('reminders')
          .get();

        remindersSnapshot.forEach((reminderDoc) => {
          const reminderData = reminderDoc.data();
          
          if (!reminderData.completed) {
            let dueDate = reminderData.dueDate;
            if (!dueDate && reminderData.date && reminderData.time) {
              try {
                const dateTimeString = `${reminderData.date}T${reminderData.time}`;
                const dateTimeObj = new Date(dateTimeString);
                dueDate = dateTimeObj.toISOString();
              } catch (error) {
                console.warn(`Could not create dueDate for reminder ${reminderDoc.id}:`, error);
                return;
              }
            }
            
            if (!dueDate) {
              console.warn(`Reminder ${reminderDoc.id} has no dueDate and cannot be processed`);
              return;
            }
            
            if (reminderData.emailSent) {
              return;
            }
            
            const dueDateObj = new Date(dueDate);
            const fiveMinutesBefore = new Date(dueDateObj.getTime() - 5 * 60 * 1000);
            const fiveMinutesBeforeISO = fiveMinutesBefore.toISOString();
            
            if (fiveMinutesBeforeISO <= now && dueDate >= now) {
              const userEmailNotifications = userData.preferences?.emailNotifications !== undefined 
                ? userData.preferences.emailNotifications 
                : false;
              
              if (userEmailNotifications) {
                dueReminders.push({
                  reminderId: reminderDoc.id,
                  userId,
                  userEmail: userData.email,
                  reminderData: {
                    ...reminderData,
                    dueDate: dueDate,
                  },
                });
              } else {
                console.log(`Skipping reminder ${reminderDoc.id} for user ${userId} - email notifications disabled`);
              }
            }
          }
        });
      } catch (error) {
        if (error.code === 14 || error.message?.includes('UNAVAILABLE')) {
          console.warn(`Network error fetching reminders for user ${userId}. Skipping this user.`);
          continue;
        }
        throw error;
      }
    }

    return dueReminders;
  } catch (error) {
    if (error.code === 14 || error.message?.includes('UNAVAILABLE') || error.message?.includes('Name resolution failed')) {
      throw error;
    }
    console.error('Error getting due reminders:', error);
    throw new Error(`Failed to get due reminders: ${error.message}`);
  }
};

/**
 * Mark reminder as completed
 * @param {string} userId - User ID
 * @param {string} reminderId - Reminder ID
 */
export const markReminderCompleted = async (userId, reminderId) => {
  try {
    return await updateReminder(userId, reminderId, {
      completed: true,
      completedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error marking reminder as completed:', error);
    throw new Error(`Failed to mark reminder as completed: ${error.message}`);
  }
};

/**
 * Mark reminder email as sent (prevents duplicate emails)
 * Status remains unchanged - user will manually update status
 * @param {string} userId - User ID
 * @param {string} reminderId - Reminder ID
 */
export const markEmailSent = async (userId, reminderId) => {
  try {
    return await updateReminder(userId, reminderId, {
      emailSent: true,
      emailSentAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error marking email as sent:', error);
    throw new Error(`Failed to mark email as sent: ${error.message}`);
  }
};

