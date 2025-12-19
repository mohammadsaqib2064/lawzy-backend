import cron from 'node-cron';
import * as reminderService from '../services/reminder.service.js';
import * as emailService from '../services/email.service.js';
import { db } from '../config/firebase.js';

/**
 * Cron job to check and send reminder emails
 * Runs every minute
 */
export const startReminderJob = () => {
  console.log('Starting reminder cron job (runs every minute)...');

  cron.schedule('* * * * *', async () => {
    try {
      let dueReminders;
      try {
        dueReminders = await reminderService.getDueReminders();
      } catch (error) {
        if (error.code === 14 || error.message?.includes('UNAVAILABLE') || error.message?.includes('Name resolution failed')) {
          console.warn('Network error: Cannot connect to Firestore. Will retry on next run.');
          return;
        }
        throw error;
      }
      
      if (dueReminders.length === 0) {
        return;
      }

      console.log(`Found ${dueReminders.length} due reminder(s)`);

      for (const reminderItem of dueReminders) {
        const { reminderId, userId, userEmail, reminderData } = reminderItem;

        try {
          const userDoc = await db.collection('users').doc(userId).get();
          if (!userDoc.exists) {
            console.log(`Skipping reminder ${reminderId} - user not found`);
            continue;
          }
          
          const userData = userDoc.data();
          const emailNotificationsEnabled = userData.preferences?.emailNotifications === true;
          
          if (!emailNotificationsEnabled) {
            console.log(`Skipping email for reminder ${reminderId} - user ${userId} has email notifications disabled`);
            continue;
          }

          // Get case and client info if available
          let caseTitle = null;
          let clientName = null;

          if (reminderData.caseId) {
            try {
              const caseDoc = await db
                .collection('users')
                .doc(userId)
                .collection('cases')
                .doc(reminderData.caseId)
                .get();
              
              if (caseDoc.exists) {
                caseTitle = caseDoc.data().title;
                
                // Get client name if case has clientId
                if (caseDoc.data().clientId) {
                  const clientDoc = await db
                    .collection('users')
                    .doc(userId)
                    .collection('clients')
                    .doc(caseDoc.data().clientId)
                    .get();
                  
                  if (clientDoc.exists) {
                    clientName = clientDoc.data().name;
                  }
                }
              }
            } catch (error) {
              if (error.code === 14 || error.message?.includes('UNAVAILABLE')) {
                console.warn(`Network error fetching case/client info for reminder ${reminderId}. Skipping case/client details.`);
              } else {
                console.error(`Error fetching case/client info for reminder ${reminderId}:`, error);
              }
            }
          }

          await emailService.sendReminderEmail(userEmail, {
            title: reminderData.title,
            description: reminderData.description,
            dueDate: reminderData.dueDate,
            date: reminderData.date,
            time: reminderData.time,
            caseTitle,
            clientName,
          });

          console.log(`Reminder email sent for: ${reminderData.title} (${reminderId})`);

          await reminderService.markEmailSent(userId, reminderId);
          console.log(`Reminder email marked as sent: ${reminderId}`);

        } catch (error) {
          if (error.code === 14 || error.message?.includes('UNAVAILABLE') || error.message?.includes('Name resolution failed')) {
            console.warn(`Network error processing reminder ${reminderId}. Will retry on next run.`);
          } else {
            console.error(`Error processing reminder ${reminderId}:`, error.message || error);
          }
        }
      }

      console.log(`Completed processing ${dueReminders.length} reminder(s)`);
    } catch (error) {
      if (error.code === 14 || error.message?.includes('UNAVAILABLE') || error.message?.includes('Name resolution failed')) {
        console.warn('Network error in reminder cron job. Will retry on next run.');
      } else {
        console.error('Error in reminder cron job:', error.message || error);
      }
    }
  });

  console.log('Reminder cron job started successfully');
};

