# HIRA — Security & Privacy Architecture

## 1. Access Control Model
- **Two-Account Architecture**: No public registration or public user directory exists.
- **Server-Side Token Verification**: `/api/verify-session`, `/api/admin/verify`, and `/api/messages/validate` verify Firebase ID tokens via `firebase-admin` (`verifyIdToken`) and enforce `email_verified == true`.
- **Database Enforcement**: `firestore.rules` enforces default-deny, strict schema blueprints (`hasAll` + `hasOnly`), size bounds, ID regex validation, and server timestamps (`request.time`).

## 2. The Mirror (Private Journal) Zero-Knowledge Design
- Entries are encrypted **in the browser** using the Web Crypto API before touching Firestore:
  - Key Derivation: `PBKDF2` (`SHA-256`, `250,000` iterations) with a random 16-byte salt.
  - Cipher: `AES-256-GCM` with a fresh 12-byte random IV for both title and body on every save.
- The journal passphrase and derived `CryptoKey` live **only in React memory** and are cleared when locking or leaving `/mirror`.
- `firestore.rules` restricts `/privateJournal/{entryId}` exclusively to `ownerId == request.auth.uid` with **zero admin override**.
- No `/admin` UI view or `/api/*` endpoint accesses `privateJournal`.

## 3. Question Room & Communication Privacy
- `privateQuestionResponses` is owner-only: both reads and writes require `ownerId == request.auth.uid`. Admin accounts and admin tokens have no read exception. The legacy `isSharedWithAdmin` field remains only for schema compatibility and is forced to `false` on saves; the Admin Panel has no response viewer or response-fetch service.
- Private Messages has no AI auto-responder, no fake online indicators, and no simulated typing indicators.

## 4. Remaining Manual Configuration Checklist
- [ ] Enable **Email/Password** in Firebase Console → Authentication → Sign-in method.
- [ ] Create Hira's account and Admin's account in Firebase Authentication → Users.
- [ ] After reviewing the stricter owner-only Question Room rules, deploy Firestore rules, Storage rules, and indexes to your Firebase project (`firebase deploy --only firestore:rules,storage,firestore:indexes`).
- [ ] Set `ADMIN_EMAIL`, `ADMIN_UID`, `HIRA_EMAIL`, `HIRA_UID`, and `FIREBASE_SERVICE_ACCOUNT_JSON` in Vercel / `.env` before sharing publicly.
- [ ] Review `firestore.rules` before broad production use.

## Passwordless HIRA Sign-in

- The HIRA login page uses Firebase email-link sign-in (no password field). Enable **Email/Password → Email link (passwordless)** in Firebase Authentication and add the production and preview Vercel domains to Authorized domains before testing.
- Google sign-in remains available as an alternative for the authorized HIRA account.
- Admin sign-in remains separate and still requires the Admin account plus server-side authorization at `/api/admin/verify`.
- Client authorization and Firestore/Storage rules are restricted to the configured HIRA identity and the bootstrap Admin identity; Firestore also supports explicitly provisioned Admin records. Signing in with an arbitrary email does not grant access.
