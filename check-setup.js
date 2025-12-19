import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { existsSync } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env
dotenv.config({ path: join(__dirname, '.env') });

console.log('\n🔍 Checking Backend Setup...\n');

const checks = {
  '.env file exists': existsSync(join(__dirname, '.env')),
  'FIREBASE_PROJECT_ID': !!process.env.FIREBASE_PROJECT_ID,
  'FIREBASE_PRIVATE_KEY': !!process.env.FIREBASE_PRIVATE_KEY,
  'FIREBASE_CLIENT_EMAIL': !!process.env.FIREBASE_CLIENT_EMAIL,
  'FIREBASE_STORAGE_BUCKET': !!process.env.FIREBASE_STORAGE_BUCKET,
  'PORT': !!process.env.PORT || true, // Optional, has default
  'CORS_ORIGIN': !!process.env.CORS_ORIGIN || true, // Optional
};

let allPassed = true;

for (const [check, passed] of Object.entries(checks)) {
  const status = passed ? '✅' : '❌';
  console.log(`${status} ${check}`);
  if (!passed) allPassed = false;
}

console.log('\n');

if (!allPassed) {
  console.log('❌ Setup incomplete! Please check:');
  console.log('1. Create backend/.env file');
  console.log('2. Add all required variables (see backend/ENV_SETUP.md)');
  console.log('3. Get Firebase Admin SDK credentials from Firebase Console');
  process.exit(1);
} else {
  console.log('✅ All checks passed! Backend should work correctly.\n');
  
  // Try to initialize Firebase Admin SDK
  try {
    console.log('🔧 Testing Firebase Admin SDK initialization...');
    const admin = await import('firebase-admin');
    
    if (!admin.default.apps.length) {
      admin.default.initializeApp({
        credential: admin.default.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        }),
        storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
      });
    }
    
    console.log('✅ Firebase Admin SDK initialized successfully!\n');
    process.exit(0);
  } catch (error) {
    console.error('❌ Firebase Admin SDK initialization failed:');
    console.error(error.message);
    console.error('\nPlease check your Firebase credentials in backend/.env\n');
    process.exit(1);
  }
}

