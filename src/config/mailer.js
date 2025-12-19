import { Resend } from 'resend';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

let emailService = null;
const emailProvider = process.env.EMAIL_PROVIDER || 'resend'; 

// Initialize Resend
if (emailProvider === 'resend' && process.env.RESEND_API_KEY) {
  emailService = new Resend(process.env.RESEND_API_KEY);
  console.log('✅ Resend email service initialized');
}

// Initialize Nodemailer (fallback or primary)
if (emailProvider === 'nodemailer' || !emailService) {
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    emailService = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_PORT === '465',
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    console.log('✅ Nodemailer SMTP service initialized');
  }
}

export const getEmailService = () => {
  if (!emailService) {
    throw new Error('Email service not configured. Please set up RESEND_API_KEY or SMTP credentials.');
  }
  return emailService;
};

export const getEmailFrom = () => {
  return process.env.EMAIL_FROM || process.env.SMTP_FROM || 'Lawzy <onboarding@resend.dev>';
};

export default emailService;

