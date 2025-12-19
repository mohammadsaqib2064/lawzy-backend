import { getEmailService, getEmailFrom } from '../config/mailer.js';

// Add this constant at the top after imports
const FEEDBACK_EMAIL = process.env.FEEDBACK_EMAIL || 'lawzy.team@gmail.com';

// Basic HTML escaping for user-provided content (prevents broken layouts / injection)
const escapeHtml = (value) => {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
};

// Prevent header injection (CRLF) in subject/to
const sanitizeHeaderValue = (value) => {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[\r\n]+/g, ' ').trim();
};

/**
 * Send email using configured email service
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} html - HTML content
 * @param {string} text - Plain text content (optional)
 * @param {string} priority - Email priority: 'high', 'normal', 'low' (default: 'normal')
 */
export const sendEmail = async (to, subject, html, text = null, priority = 'normal') => {
  try {
    const emailService = getEmailService();
    const from = getEmailFrom();
    const safeTo = sanitizeHeaderValue(to);
    const safeSubject = sanitizeHeaderValue(subject);

    // Set priority headers for mobile notifications
    const priorityHeaders = {
      'X-Priority': priority === 'high' ? '1' : priority === 'low' ? '5' : '3',
      'Priority': priority === 'high' ? 'urgent' : priority === 'normal' ? 'normal' : 'non-urgent',
      'Importance': priority === 'high' ? 'high' : priority === 'normal' ? 'normal' : 'low',
      'X-MSMail-Priority': priority === 'high' ? 'High' : priority === 'normal' ? 'Normal' : 'Low',
      'Precedence': priority === 'high' ? 'urgent' : 'bulk',
      'X-Message-Flag': priority === 'high' ? 'Important' : undefined,
    };

    // Remove undefined headers
    Object.keys(priorityHeaders).forEach(key => {
      if (priorityHeaders[key] === undefined) {
        delete priorityHeaders[key];
      }
    });

    // Check if using Resend
    if (emailService && typeof emailService.emails?.send === 'function') {
      const emailOptions = {
        from,
        to: safeTo,
        subject: safeSubject,
        html,
        text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML if no text provided
        headers: priorityHeaders, // Add priority headers for mobile notifications
      };

      // Add tags for high priority emails (Resend feature)
      if (priority === 'high') {
        emailOptions.tags = [{ name: 'priority', value: 'high' }];
      }

      const result = await emailService.emails.send(emailOptions);

      console.log(`Email sent via Resend (${priority} priority):`, result);
      return { success: true, messageId: result.id };
    }

    const info = await emailService.sendMail({
      from,
      to: safeTo,
      subject: safeSubject,
      html,
      text: text || html.replace(/<[^>]*>/g, ''),
      headers: priorityHeaders,
    });

    console.log(`Email sent via Nodemailer (${priority} priority):`, info.messageId);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

/**
 * Send reminder email
 * @param {string} to - Recipient email
 * @param {Object} reminderData - Reminder data
 */
export const sendReminderEmail = async (to, reminderData) => {
  const { title, description, dueDate, date, time, caseTitle, clientName } = reminderData;

  const subject = `Reminder: ${sanitizeHeaderValue(title)} - Action Required`;
  
  let formattedDateTime = '';
  if (date && time) {
    const dateObj = new Date(`${date}T${time}`);
    const options = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    };
    formattedDateTime = dateObj.toLocaleString('en-US', options);
  } else if (dueDate) {
    const dateObj = new Date(dueDate);
    const options = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true,
      timeZone: 'UTC' // Use UTC to avoid timezone conversion issues
    };
    formattedDateTime = dateObj.toLocaleString('en-US', options);
  }
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #4F46E5 0%, #9333EA 100%); color: white; padding: 25px 20px; border-radius: 8px 8px 0 0; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
        .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
        .reminder-box { background: white; padding: 15px; border-left: 4px solid #4F46E5; margin: 15px 0; border-radius: 4px; }
        .action-badge { background: linear-gradient(135deg, #4F46E5 0%, #9333EA 100%); color: white; padding: 8px 15px; border-radius: 20px; display: inline-block; font-weight: bold; font-size: 14px; margin-bottom: 15px; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🔔 Lawzy Reminder</h1>
        </div>
        <div class="content">
          <div class="action-badge">Action Required</div>
          <div class="reminder-box">
            <h2>${escapeHtml(title)}</h2>
            ${description ? `<p><strong>Description:</strong> ${escapeHtml(description)}</p>` : ''}
            <p><strong>Due Date:</strong> ${formattedDateTime}</p>
            ${caseTitle ? `<p><strong>Case:</strong> ${escapeHtml(caseTitle)}</p>` : ''}
            ${clientName ? `<p><strong>Client:</strong> ${escapeHtml(clientName)}</p>` : ''}
          </div>
          <p>Please take action on this reminder.</p>
        </div>
        <div class="footer">
          <p>This is an automated reminder from Lawzy</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail(to, subject, html, null, 'high'); // High priority for reminder emails - triggers notification sound
};

/**
 * Send generic notification email
 * @param {string} to - Recipient email
 * @param {string} subject - Email subject
 * @param {string} message - Notification message
 */
export const sendNotificationEmail = async (to, subject, message) => {
  const safeSubject = sanitizeHeaderValue(subject);
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #4F46E5 0%, #9333EA 100%); color: white; padding: 25px 20px; border-radius: 8px 8px 0 0; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
        .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📧 Lawzy Notification</h1>
        </div>
        <div class="content">
          <p>${escapeHtml(message)}</p>
        </div>
        <div class="footer">
          <p>This is an automated notification from Lawzy</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail(to, safeSubject, html, null, 'normal'); // Normal priority for notification emails
};

/**
 * Send welcome email to new user
 * @param {string} to - Recipient email
 * @param {string} fullName - User's full name
 */
export const sendWelcomeEmail = async (to, fullName) => {
  const subject = 'Welcome to Lawzy!';
  const safeName = escapeHtml(fullName || 'there');
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #4F46E5 0%, #9333EA 100%); color: white; padding: 30px 20px; border-radius: 8px 8px 0 0; text-align: center; }
        .header h1 { margin: 0; font-size: 28px; font-weight: 600; }
        .content { background: #f9f9f9; padding: 30px 20px; border-radius: 0 0 8px 8px; }
        .welcome-box { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }
        .feature-list { list-style: none; padding: 0; margin: 20px 0; }
        .feature-list li { padding: 10px 0; padding-left: 30px; position: relative; }
        .feature-list li:before { content: "✓"; position: absolute; left: 0; color: #4F46E5; font-weight: bold; font-size: 18px; }
        .cta-button { display: inline-block; background: linear-gradient(135deg, #4F46E5 0%, #9333EA 100%); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; margin: 20px 0; font-weight: 600; }
        .footer { text-align: center; margin-top: 30px; color: #666; font-size: 12px; padding-top: 20px; border-top: 1px solid #ddd; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>🎉 Welcome to Lawzy!</h1>
        </div>
        <div class="content">
          <div class="welcome-box">
            <h2 style="margin-top: 0; color: #4F46E5;">Hello ${safeName}!</h2>
            <p>Thank you for joining Lawzy - your all-in-one legal practice management solution!</p>
            <p>We're excited to help you streamline your legal practice and never miss an important deadline.</p>
            
            <h3 style="color: #4F46E5; margin-top: 25px;">Here's what you can do:</h3>
            <ul class="feature-list">
              <li>Manage your clients and their information</li>
              <li>Track cases with status and priority levels</li>
              <li>Store and organize documents</li>
              <li>Set reminders for important deadlines</li>
              <li>Create reusable document templates</li>
              <li>Get email notifications for upcoming deadlines</li>
            </ul>
            
            <div style="text-align: center; margin: 30px 0;">
              <a href="${process.env.FRONTEND_URL || (process.env.NODE_ENV === 'production' ? 'https://lawzy.online' : 'http://localhost:5173')}/login" class="cta-button">Log In to Your Dashboard</a>
            </div>
            
            <p style="margin-top: 25px; font-size: 14px; color: #666;">
              <strong>Pro Tip:</strong> Enable email notifications in Settings to receive reminders for your important deadlines!
            </p>
          </div>
          
          <p style="text-align: center; color: #666; font-size: 14px;">
            If you have any questions, feel free to reach out to our support team.
          </p>
        </div>
        <div class="footer">
          <p>This is an automated email from Lawzy</p>
          <p>You're receiving this because you signed up for a Lawzy account.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail(to, subject, html, null, 'normal'); // Normal priority for welcome emails
};

/**
 * Send feedback/contact form email
 * @param {string} fromEmail - Sender email
 * @param {string} name - Sender name
 * @param {string} message - Feedback message
 * @param {number} rating - Rating (optional)
 * @param {string} toEmail - Recipient email (your Gmail) - optional, uses FEEDBACK_EMAIL if not provided
 */
export const sendFeedbackEmail = async (fromEmail, name, message, rating = null, toEmail = FEEDBACK_EMAIL) => {
  // Add unique timestamp to prevent Gmail grouping
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  const uniqueId = Date.now();
  
  // Create unique subject with timestamp
  const subject = `[${uniqueId}] New Feedback from ${sanitizeHeaderValue(name)} - Lawzy`;
  const safeName = escapeHtml(name);
  const safeFromEmail = escapeHtml(fromEmail);
  const safeMessage = escapeHtml(message);
  
  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #4F46E5 0%, #9333EA 100%); color: white; padding: 25px 20px; border-radius: 8px 8px 0 0; text-align: center; }
        .header h1 { margin: 0; font-size: 24px; font-weight: 600; }
        .content { background: #f9f9f9; padding: 20px; border-radius: 0 0 8px 8px; }
        .info-box { background: white; padding: 15px; border-left: 4px solid #4F46E5; margin: 15px 0; border-radius: 4px; }
        .rating-box { background: #fff9e6; padding: 10px; border-radius: 4px; margin: 10px 0; }
        .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>📧 New Feedback - Lawzy</h1>
        </div>
        <div class="content">
          <div class="info-box">
            <p><strong>From:</strong> ${safeName}</p>
            <p><strong>Email:</strong> ${safeFromEmail}</p>
            ${rating ? `<div class="rating-box"><p><strong>Rating:</strong> ${'⭐'.repeat(rating)} (${rating}/5)</p></div>` : ''}
            <p><strong>Message:</strong></p>
            <p style="white-space: pre-wrap; margin-top: 10px;">${safeMessage}</p>
            <p style="margin-top: 15px; font-size: 12px; color: #666;"><strong>Submitted:</strong> ${new Date().toLocaleString()}</p>
          </div>
        </div>
        <div class="footer">
          <p>This is an automated email from Lawzy Contact Form</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return await sendEmail(toEmail, subject, html, null, 'normal'); // Normal priority for feedback emails
};

