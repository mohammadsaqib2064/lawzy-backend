# Lawzy — Backend

Express API for Lawzy. It authenticates Firebase ID tokens, stores per-user practice data in Firestore, uploads documents to Cloudinary, and sends transactional email (welcome, feedback, reminder cron).

Frontend: [https://github.com/mohammadsaqib2064/lawzy-frontend](https://github.com/mohammadsaqib2064/lawzy-frontend)

## Overview

This service is the privileged layer of Lawzy. The React app uses Firebase client Auth; this API verifies those tokens with the Firebase Admin SDK, then reads and writes only the caller’s Firestore subtree.

## Problem

Client-only Firestore access cannot safely send mail, run a reminder scheduler, or hold Cloudinary credentials. Those jobs belong on a server with Admin SDK access.

## Responsibilities

- Verify Firebase ID tokens on protected routes
- CRUD for clients, cases, documents, templates, reminders, and user profile
- Multipart file upload (PDF/DOC/DOCX, 10MB max) to Cloudinary, with metadata in Firestore
- Welcome email after signup and public contact/feedback email
- Minute cron that emails due reminders when the user enabled email notifications
- Helmet, CORS, and rate limits

## Tech stack

- Node.js 18+ (ES modules)
- Express 4
- Firebase Admin (Auth + Firestore)
- Cloudinary
- Resend (default) or Nodemailer SMTP
- Zod, Helmet, CORS, express-rate-limit, Multer, node-cron

## Architecture

```
HTTP client
  → Express (helmet, CORS, JSON, rate limit)
    → /health (public)
    → /api/* routes
      → verifyToken (except POST /api/auth/feedback)
      → Zod validation
      → controllers → Firestore / Cloudinary / email
  → node-cron (* * * * *) when NODE_ENV=production or ENABLE_CRON=true
```

Firestore layout used by the API:

```
users/{uid}
  clients/{id}
  cases/{id}
  documents/{id}
  templates/{id}
  reminders/{id}
  files/{id}          upload metadata
```

All collection queries are scoped to `req.user.uid`.

## Project structure

```
src/
  server.js              process entry, cron start, listen
  app.js                 Express app and route mount
  config/firebase.js     Admin SDK
  config/mailer.js       Resend or SMTP
  middlewares/           auth, Zod, rate limits
  routes/
  controllers/
  services/              Firestore helpers, Cloudinary, email, reminders
  jobs/reminder.job.js
check-setup.js           env + Admin SDK smoke check
```

## API overview

Base path locally: `http://localhost:5000`. JSON routes are under `/api`.

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | No | Liveness JSON |
| POST | `/api/auth/verify` | Bearer | Echo decoded token user |
| POST | `/api/auth/welcome-email` | Bearer | Send welcome mail; body email must match token |
| POST | `/api/auth/feedback` | No | Contact/feedback mail (`name`, `email`, `message`, optional `rating`) |
| GET | `/api/users/profile` | Bearer | Load profile |
| PUT | `/api/users/profile` | Bearer | Update name/phone/preferences |
| GET | `/api/clients` | Bearer | List clients |
| GET | `/api/clients/:id` | Bearer | Get one client |
| POST | `/api/clients` | Bearer | Create client |
| PUT | `/api/clients/:id` | Bearer | Update client |
| DELETE | `/api/clients/:id` | Bearer | Delete client |
| GET | `/api/cases` | Bearer | List cases (`status`, `clientId` query) |
| GET | `/api/cases/:id` | Bearer | Get one case |
| POST | `/api/cases` | Bearer | Create case |
| PUT | `/api/cases/:id` | Bearer | Update case |
| DELETE | `/api/cases/:id` | Bearer | Delete case |
| GET | `/api/reminders` | Bearer | List reminders (`status`, `caseId`, `completed`) |
| GET | `/api/reminders/:id` | Bearer | Get one reminder |
| POST | `/api/reminders` | Bearer | Create reminder |
| PUT | `/api/reminders/:id` | Bearer | Update reminder |
| DELETE | `/api/reminders/:id` | Bearer | Delete reminder |
| GET | `/api/documents` | Bearer | List documents |
| GET | `/api/documents/:id` | Bearer | Get one document |
| POST | `/api/documents` | Bearer | Create document |
| PUT | `/api/documents/:id` | Bearer | Update document |
| DELETE | `/api/documents/:id` | Bearer | Delete document |
| GET | `/api/templates` | Bearer | List templates |
| GET | `/api/templates/:id` | Bearer | Get one template |
| POST | `/api/templates` | Bearer | Create template |
| PUT | `/api/templates/:id` | Bearer | Update template |
| DELETE | `/api/templates/:id` | Bearer | Delete template |
| POST | `/api/uploads/upload-file` | Bearer | Multipart field `file`, optional `documentId` |
| POST | `/api/uploads/save-file` | Bearer | Persist existing Cloudinary metadata |

Auth header: `Authorization: Bearer <Firebase ID token>`.

## Auth / authorization

`verifyToken` rejects missing/invalid/expired tokens. There is no role system; every authenticated user only accesses their own `users/{uid}` data. Welcome-email body `email` must match the token email.

`POST /api/auth/feedback` is public and rate-limited (`authLimiter`: 5 requests / 15 minutes).

## Database

Google Cloud Firestore. No SQL migrations. Security still depends on Firestore rules for client SDK writes (signup writes the user doc from the frontend). This API uses the Admin SDK and bypasses those rules, so uid scoping in controllers is required.

## Environment variables

Copy `.env.example` to `.env`. Never commit real keys.

| Variable | Purpose |
| --- | --- |
| `PORT` | Listen port (default 5000) |
| `NODE_ENV` | `development` or `production` |
| `FIREBASE_PROJECT_ID` | Admin project |
| `FIREBASE_CLIENT_EMAIL` | Service account email |
| `FIREBASE_PRIVATE_KEY` | Service account private key (`\n` escaped) |
| `FIREBASE_STORAGE_BUCKET` | Bucket name (Admin init) |
| `CLOUDINARY_*` | Cloud name, key, secret |
| `EMAIL_PROVIDER` | `resend` (default) or `nodemailer` |
| `RESEND_API_KEY` | Resend API key |
| `EMAIL_FROM` | From header |
| `FEEDBACK_EMAIL` | Inbox for contact/feedback |
| `SMTP_*` | Used when provider is nodemailer or Resend is unset |
| `ENABLE_CRON` | Start reminder job even outside production |
| `CORS_ORIGIN` | Extra allowed origins, comma-separated |
| `RATE_LIMIT_*` / `DISABLE_RATE_LIMIT` | Optional limiter overrides |

`app.js` always allows several localhost Vite ports in addition to `CORS_ORIGIN`. Tighten that list for a locked-down production host if you do not need local-to-prod debugging.

## Local development

```bash
npm install
cp .env.example .env
# add Firebase Admin, Cloudinary, and email credentials
npm run check
npm run dev
```

| Script | Command |
| --- | --- |
| `npm run dev` | `node --watch src/server.js` |
| `npm start` | `node src/server.js` |
| `npm run check` | Validate `.env` and Admin SDK init |
| `npm test` | Placeholder (no test suite) |

Health check: `GET http://localhost:5000/health`

## Deployment

No Dockerfile or host config is in this repository. Run `npm start` on Node 18+ and set the env vars above. Set frontend `VITE_API_BASE_URL` to `https://<your-api-host>/api`. Add that frontend origin to `CORS_ORIGIN`.

A public production API base URL is not recorded in this repo.
