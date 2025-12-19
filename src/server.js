import dotenv from 'dotenv';
import app from './app.js';
import { startReminderJob } from './jobs/reminder.job.js';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 5000;
const NODE_ENV = process.env.NODE_ENV || 'development';

// Start reminder cron job
if (NODE_ENV === 'production' || process.env.ENABLE_CRON === 'true') {
  startReminderJob();
} else {
  console.log('Cron jobs disabled in development mode');
}

// Start server
app.listen(PORT, () => {
  console.log(`Lawzy Backend API Server`);
  console.log(`Environment: ${NODE_ENV}`);
  console.log(`Server running on: http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT signal received: closing HTTP server');
  process.exit(0);
});

