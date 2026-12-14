import 'dotenv/config';
import { applicationDefault, cert, getApps, initializeApp, type ServiceAccount } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { seedCollections } from '../src/data/seed/content.ts';

type AppletConfig = { projectId?: string; firestoreDatabaseId?: string };

const SEED_VERSION = 'hira-initial-content-v1';

function loadAppletConfig(): AppletConfig {
  try {
    return JSON.parse(readFileSync(resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8')) as AppletConfig;
  } catch {
    return {};
  }
}

function initializeFirebase() {
  const config = loadAppletConfig();
  const projectId = process.env.FIREBASE_PROJECT_ID || config.projectId;
  if (!projectId || projectId === 'remixed-project-id') {
    throw new Error('Set FIREBASE_PROJECT_ID or configure firebase-applet-config.json.');
  }

  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (raw) {
    const credentials = JSON.parse(raw) as ServiceAccount;
    return initializeApp({ credential: cert(credentials), projectId: credentials.project_id || projectId });
  }
  return initializeApp({ credential: applicationDefault(), projectId });
}

function todayInDhaka(): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Dhaka', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function shiftDate(dateKey: string, offset: number): string {
  const date = new Date(`${dateKey}T12:00:00+06:00`);
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const app = initializeFirebase();
  const databaseId = process.env.FIREBASE_FIRESTORE_DATABASE_ID || loadAppletConfig().firestoreDatabaseId;
  const db = databaseId && databaseId !== '(default)' ? getFirestore(app, databaseId) : getFirestore(app);
  const today = todayInDhaka();

  let planned = 0;
  let skipped = 0;
  const versionRef = db.collection('_systemSeedMetadata').doc(SEED_VERSION);
  const versionSnapshot = await versionRef.get();
  const operations: Array<{ collection: string; id: string; data: Record<string, unknown> }> = [];

  for (const group of seedCollections) {
    const refs = group.records.map((record) => db.collection(group.collection).doc(record.id));
    const snapshots = refs.length ? await db.getAll(...refs) : [];
    for (let i = 0; i < group.records.length; i += 1) {
      const record = group.records[i];
      if (snapshots[i]?.exists) {
        skipped += 1;
        console.log(`SKIP   ${group.collection}/${record.id} (already exists; admin edits preserved)`);
        continue;
      }
      const data = { ...record.data };
      if (group.collection === 'dailyDiscoveries') {
        const offset = Number(data.dayOffset || 0);
        data.dateKey = shiftDate(today, offset);
        delete data.dayOffset;
      }
      operations.push({ collection: group.collection, id: record.id, data });
    }
  }

  planned = operations.length;
  console.log(`Seed version: ${SEED_VERSION}`);
  console.log(versionSnapshot.exists ? 'Version marker exists; missing records will still be reconciled safely.' : 'Version marker not found; this is the first recorded run.');
  console.log(`Seed preview: ${planned} new records, ${skipped} existing records skipped.`);
  if (dryRun) {
    console.log('Dry run only. No Firestore writes were made.');
    return;
  }

  for (let start = 0; start < operations.length; start += 400) {
    const batch = db.batch();
    for (const item of operations.slice(start, start + 400)) {
      const ref = db.collection(item.collection).doc(item.id);
      batch.create(ref, {
        ...item.data,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
    }
    await batch.commit();
  }

  if (!versionSnapshot.exists) {
    try {
      await versionRef.create({
        version: SEED_VERSION,
        recordsCreatedOnFirstRun: planned,
        createdAt: FieldValue.serverTimestamp(),
      });
    } catch (error) {
      console.warn('Seed version marker was concurrently created; content records remain protected by deterministic IDs.', error);
    }
  }

  console.log(`Seed complete: created ${planned} records; skipped ${skipped} existing records.`);
}

main().catch((error: unknown) => {
  console.error('Content seeding failed:', error);
  process.exitCode = 1;
});
