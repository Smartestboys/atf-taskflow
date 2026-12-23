# ATF TaskFlow — To-Do List Web Application

## What the Application Does

ATF TaskFlow is a secure, responsive multi-list task management web application built for the ATF AI Challenge Warmup Exercise. Authenticated users can register and sign in with email and password, request password reset emails (`sendPasswordResetEmail`), create and manage personal task lists, browse tasks per list or across the unified **All Tasks** view, filter by status or live search, sort tasks, edit open or completed tasks inline, mark tasks completed or reopen them with one-click Undo, clear completed tasks in bulk, view live progress bars and open-task counts, and delete lists or tasks with explicit confirmation. All user data is persisted server-side in Cloud Firestore and strictly isolated per authenticated user via Firebase Security Rules.

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS v4 (Navy, White, and Teal palette) & Lucide Icons
- **Authentication**: Firebase Authentication (Email/Password with `browserLocalPersistence` and password reset via `sendPasswordResetEmail`)
- **Database**: Cloud Firestore (`ai-studio-6937ad0f-336e-479a-a24d-e6035e4fa476` named database)
- **Security & Auditing**: `firestore.rules`, `firebase-blueprint.json`, `security_spec.md`, `firestore.rules.test.ts`, and `@firebase/eslint-plugin-security-rules`

## Firebase Configuration

1. **Provisioned Config**: Client configuration is stored in `firebase-applet-config.json` (project ID `named-ensign-0fbwx`, Firestore database ID `ai-studio-6937ad0f-336e-479a-a24d-e6035e4fa476`).
2. **Enable Email/Password Authentication (Required Once)**:
   - Open the [Firebase Console Authentication Providers](https://console.firebase.google.com/project/named-ensign-0fbwx/authentication/providers).
   - Click **Add new provider** (or select **Email/Password**).
   - Toggle **Email/Password** to **Enabled** and click **Save**.
3. **Security Rules & Indexes (`firestore.rules`, `firestore.indexes.json`)**:
   - Default-deny catch-all at the root.
   - Every `/lists/{listId}` and `/tasks/{taskId}` document requires `ownerId == request.auth.uid`.
   - `allow get`, `allow list`, `allow create`, `allow update`, and `allow delete` enforce strict ownership, schema field whitelists (`hasAll`/`hasOnly` and `affectedKeys().hasOnly(...)`), server timestamps (`request.time`), parent list existence/ownership checks on task creation, and string length bounds.
   - Rules are audited with `npm run lint:rules` (`npx eslint firestore.rules`) and deployed to the named database.
   - `firestore.indexes.json` defines no custom composite indexes because all Firestore queries filter on a single indexed field (`ownerId`).

## How to Run the Project Locally

1. Install dependencies:
   ```bash
   npm install
   ```
2. Verify TypeScript types and security rules lint:
   ```bash
   npm run lint
   npx eslint firestore.rules
   ```
3. Start the development server on port 3000:
   ```bash
   npm run dev
   ```
4. Build the production bundle:
   ```bash
   npm run build
   ```
5. (Optional) Run the adversarial Firestore Security Rules test suite against the Firebase Local Emulator Suite:
   ```bash
   npx firebase emulators:exec --only firestore "node --import tsx --test firestore.rules.test.ts"
   ```

## Deployment Instructions

1. Ensure Email/Password authentication is enabled in the Firebase Console and `firestore.rules` has been audited and deployed.
2. Build the production bundle (`npm run build`) to output static assets into `dist/`.
3. Deploy the static `dist/` output to Vercel (the included `vercel.json` configures SPA fallback rewrites for client-side routes such as `/login`, `/register`, `/forgot-password`, and `/dashboard`), Firebase Hosting (`firebase deploy --only hosting,firestore:rules`), or another static host. Remember to add your production domain under Firebase Console → Authentication → Settings → Authorized domains.

## Known Issues

- **Email/Password Provider Toggle**: Automated Firebase provisioning configures Google Sign-In by default; Email/Password sign-in must be enabled once in the Firebase Console (`Authentication → Sign-in method → Email/Password`), otherwise registration/login returns `auth/operation-not-allowed`.
- **Single-Query Batch Limits**: Task deletion when removing a list uses Firestore `writeBatch` chunking in groups of 450 operations and queries up to 500 tasks per user listener (`limit(500)`). Accounts exceeding 500 tasks would require cursor-based pagination.
- **Rules Unit Tests Require Local Emulator**: `firestore.rules.test.ts` uses `@firebase/rules-unit-testing` and requires the Firebase Firestore Emulator (Java runtime) to execute locally.
