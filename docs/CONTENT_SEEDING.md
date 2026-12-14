# HIRA initial content seeding

This repository includes a deliberately opt-in Firestore seed utility. It is never run by the app, an admin login, or a Vercel deployment.

## What it creates

The catalogue in `src/data/seed/content.ts` contains a small initial library for the existing collections: two personal memory drafts plus three empty memory templates, twelve daily discoveries, twenty reflection questions, five letter drafts, two timeline drafts, three hidden discoveries, three fiction chapters, and five science articles. The Time Machine already displays an editable recurring October 13 marker from its existing site settings, so the seed does not create a duplicate birthday document.

Private journal entries, private question answers, personal audio recordings, and chat messages are intentionally not seeded. Personal memories and letters remain drafts for admin review. The built-in birthday calendar marker only uses October 13 and has no year.

## Credentials and project

Use a Firebase Admin SDK identity with permission to create documents in the intended Firestore database. Never commit a service-account key or put it in frontend `VITE_*` variables.

The script accepts:

- `FIREBASE_PROJECT_ID`: Firebase project ID. If omitted, the script checks `firebase-applet-config.json`.
- `FIREBASE_FIRESTORE_DATABASE_ID`: Firestore database ID for a named database. If omitted, the applet config is used; otherwise the default database is used.
- `FIREBASE_SERVICE_ACCOUNT_JSON`: optional service-account JSON string for local/CI execution.
- `GOOGLE_APPLICATION_CREDENTIALS`: alternatively, use Application Default Credentials via the standard Google environment variable.

The script loads local `.env` files through `dotenv/config`. Keep credential files and `.env` out of Git.

## Review and run

From the repository root:

```bash
npm install
npm run seed:content -- --dry-run
npm run seed:content
```

The dry run reads the expected deterministic document IDs and prints which records would be created or skipped. It does not write content. After reviewing the project/database and dry-run output, the owner may deliberately run the final command to create missing records.

Every record has a stable `seed_...` document ID. Existing documents are skipped, not updated or deleted, so admin edits and any pre-existing content remain intact. Writes use server timestamps and batches of at most 400 documents. A version marker is recorded in the server-only `_systemSeedMetadata` collection after the first completed run. Running the command again is safe: existing documents are skipped and only missing seed records can be added.

The seed utility uses the existing Firestore collection shapes and Firebase Admin SDK. It bypasses client Firestore rules as intended for an owner-operated administrative script; credentials must therefore be handled carefully. Do not run it against production until you have checked the project ID, database ID, and dry-run output.
