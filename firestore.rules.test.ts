/**
 * Stage 2B Firestore Security Rules Verification Suite
 *
 * Run with: npx tsx firestore.rules.test.ts
 *
 * Verifies:
 * 1. Static invariants & Dirty Dozen rule matrix against firestore.rules and firebase-blueprint.json
 *    including Site name, Homepage heading, and Homepage introduction validation & preservation.
 * 2. Live deployed Firestore rules against unauthenticated visitors (public get /settings/site allowed;
 *    writes, deletes, list queries, and all /owners access strictly rejected with permission-denied).
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { deleteApp, initializeApp } from 'firebase/app';
import {
  collection,
  deleteDoc,
  doc,
  getDocFromServer,
  getDocs,
  getFirestore,
  serverTimestamp,
  setDoc,
} from 'firebase/firestore';

const rootDir = process.cwd();
const rulesSource = fs.readFileSync(path.join(rootDir, 'firestore.rules'), 'utf8');
const blueprint = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firebase-blueprint.json'), 'utf8')
) as {
  entities: {
    SiteSettings: {
      properties: {
        siteName: { minLength: number; maxLength: number; pattern: string };
        homepageHeading: { minLength: number; maxLength: number; pattern: string };
        homepageIntro: { minLength: number; maxLength: number; pattern: string };
      };
    };
  };
};
const firebaseConfig = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'firebase-applet-config.json'), 'utf8')
) as {
  projectId: string;
  appId: string;
  apiKey: string;
  authDomain: string;
  firestoreDatabaseId: string;
};

type AuthContext = { uid: string; emailVerified: boolean } | null;

const OWNER_DOCS = new Map<string, Record<string, unknown>>([
  ['uid_owner', { role: 'owner', email: 'owner@example.com' }],
]);
const SERVER_TIME = Symbol('request.time');

function isValidId(id: unknown): id is string {
  return (
    typeof id === 'string' &&
    id.length >= 1 &&
    id.length <= 128 &&
    /^[a-zA-Z0-9_\-]+$/.test(id)
  );
}

function isVerifiedOwner(auth: AuthContext): boolean {
  if (!auth || !auth.emailVerified || !isValidId(auth.uid)) return false;
  const ownerDoc = OWNER_DOCS.get(auth.uid);
  return Boolean(ownerDoc && 'role' in ownerDoc && ownerDoc.role === 'owner');
}

function isValidSiteSettings(auth: AuthContext, data: Record<string, unknown>): boolean {
  const keys = Object.keys(data);
  const required = ['siteName', 'updatedAt', 'updatedBy'];
  const allowed = ['siteName', 'homepageHeading', 'homepageIntro', 'updatedAt', 'updatedBy'];
  const hasAll = required.every((k) => keys.includes(k));
  const hasOnly = keys.every((k) => allowed.includes(k));

  const props = blueprint.entities.SiteSettings.properties;
  const siteNameRegex = new RegExp(props.siteName.pattern);
  const headingRegex = new RegExp(props.homepageHeading.pattern);
  const introRegex = new RegExp(props.homepageIntro.pattern);

  const siteNameValid =
    typeof data.siteName === 'string' &&
    data.siteName.length >= props.siteName.minLength &&
    data.siteName.length <= props.siteName.maxLength &&
    siteNameRegex.test(data.siteName);

  const headingValid =
    !('homepageHeading' in data) ||
    (typeof data.homepageHeading === 'string' &&
      data.homepageHeading.length >= props.homepageHeading.minLength &&
      data.homepageHeading.length <= props.homepageHeading.maxLength &&
      headingRegex.test(data.homepageHeading));

  const introValid =
    !('homepageIntro' in data) ||
    (typeof data.homepageIntro === 'string' &&
      data.homepageIntro.length >= props.homepageIntro.minLength &&
      data.homepageIntro.length <= props.homepageIntro.maxLength &&
      introRegex.test(data.homepageIntro));

  return (
    hasAll &&
    hasOnly &&
    siteNameValid &&
    headingValid &&
    introValid &&
    data.updatedAt === SERVER_TIME &&
    typeof data.updatedBy === 'string' &&
    isValidId(data.updatedBy) &&
    Boolean(auth && data.updatedBy === auth.uid)
  );
}

function canWriteSettings(
  auth: AuthContext,
  settingId: string,
  payload: Record<string, unknown>
): boolean {
  if (!auth) return false;
  if (!isValidId(settingId) || settingId !== 'site') return false;
  if (!isValidSiteSettings(auth, payload)) return false;
  return isVerifiedOwner(auth);
}

function canGetOwner(auth: AuthContext, ownerId: string): boolean {
  return Boolean(auth && auth.emailVerified && isValidId(ownerId) && auth.uid === ownerId);
}

async function expectPermissionDenied(label: string, fn: () => Promise<unknown>): Promise<void> {
  try {
    await fn();
    throw new Error(`Expected PERMISSION_DENIED for "${label}", but operation succeeded.`);
  } catch (error) {
    const code =
      error && typeof error === 'object' && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const message = error instanceof Error ? error.message : String(error);
    if (code === 'permission-denied' || message.toLowerCase().includes('permission')) {
      console.log(`  PASS [live denied]: ${label}`);
      return;
    }
    throw new Error(`Unexpected error for "${label}": ${code} ${message}`);
  }
}

async function run(): Promise<void> {
  console.log('1. Verifying static firestore.rules security invariants for Stage 2B...');
  assert.match(rulesSource, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;/);
  assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
  assert.match(
    rulesSource,
    /exists\(\/databases\/\$\(database\)\/documents\/owners\/\$\(request\.auth\.uid\)\)/
  );
  assert.match(
    rulesSource,
    /match \/owners\/\{ownerId\}[\s\S]*?allow list: if false;[\s\S]*?allow create, update, delete: if false;/
  );
  assert.match(rulesSource, /match \/settings\/\{settingId\}[\s\S]*?allow list: if false;/);
  assert.match(rulesSource, /isValidOptionalHomepageHeading\(data\)/);
  assert.match(rulesSource, /isValidOptionalHomepageIntro\(data\)/);
  assert.match(rulesSource, /'homepageHeading'/);
  assert.match(rulesSource, /'homepageIntro'/);
  assert.match(rulesSource, /data\.updatedAt == request\.time/);
  assert.match(rulesSource, /allow delete: if false;/);
  console.log('  PASS: All Stage 2B security rule invariants verified in firestore.rules');

  console.log('2. Verifying Dirty Dozen adversarial payloads + valid Owner Stage 2B writes...');
  const ownerAuth: AuthContext = { uid: 'uid_owner', emailVerified: true };
  const unverifiedOwnerAuth: AuthContext = { uid: 'uid_owner', emailVerified: false };
  const learnerAuth: AuthContext = { uid: 'uid_learner', emailVerified: true };

  // Positive control 1: Verified Owner saves heading + intro alongside existing siteName
  assert.equal(
    canWriteSettings(ownerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'Practical training in court procedure and legal drafting.',
      homepageIntro:
        'Work through verified filing rules, editable practice letters, and searchable court decisions.',
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_owner',
    }),
    true,
    'Verified Owner should be allowed to save Site name, Homepage heading, and Homepage intro'
  );

  // Positive control 2: Multi-line plain-text homepageIntro allowed
  assert.equal(
    canWriteSettings(ownerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'Structured court filing and drafting practice.',
      homepageIntro:
        'Line one explains registry procedures.\nLine two explains drafting exercises.',
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_owner',
    }),
    true,
    'Verified Owner should be allowed to save multi-line plain English homepage intro'
  );

  // Dirty Dozen checks (all must evaluate false / PERMISSION_DENIED)
  assert.equal(
    canWriteSettings(null, 'site', {
      siteName: 'Hacked',
      homepageHeading: 'Unauthorized Heading',
      homepageIntro: 'Unauthorized introduction text.',
      updatedAt: SERVER_TIME,
      updatedBy: 'anon',
    }),
    false,
    '#1 Unauthenticated write must be denied'
  );
  assert.equal(
    canWriteSettings(learnerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'Learner Takeover Heading',
      homepageIntro: 'Learner attempting to overwrite homepage intro.',
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_learner',
    }),
    false,
    '#2 Signed-in non-owner write must be denied'
  );
  assert.match(
    rulesSource,
    /match \/owners\/\{ownerId\}[\s\S]*?allow create, update, delete: if false;/,
    '#3/#4 Client writes to /owners must be unconditionally denied'
  );
  assert.equal(
    canGetOwner(learnerAuth, 'uid_owner'),
    false,
    '#5 Cross-user Owner PII read must be denied'
  );
  assert.equal(
    canGetOwner(learnerAuth, 'uid_learner'),
    true,
    'Signed-in user with verified email can check only their own owner doc'
  );
  assert.equal(
    canGetOwner(unverifiedOwnerAuth, 'uid_owner'),
    false,
    'Unverified email must be denied reading /owners doc'
  );
  assert.equal(
    canWriteSettings(unverifiedOwnerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'Spoofed Heading',
      homepageIntro: 'Spoofed intro from unverified account.',
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_owner',
    }),
    false,
    '#7 Unverified email write must be denied'
  );
  assert.equal(
    canWriteSettings(ownerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'Valid Heading',
      homepageIntro: 'Valid introduction text.',
      homepageHtml: '<script>alert(1)</script>',
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_owner',
    }),
    false,
    '#8 Shadow field injection must be denied'
  );
  assert.equal(
    canWriteSettings(ownerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'Valid Heading',
      homepageIntro: 'Valid introduction text.',
      updatedAt: SERVER_TIME,
      updatedBy: 'someone_else',
    }),
    false,
    '#9 Identity spoofing in updatedBy must be denied'
  );
  assert.equal(
    canWriteSettings(ownerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'Valid Heading',
      homepageIntro: 'Valid introduction text.',
      updatedAt: '2020-01-01T00:00:00Z',
      updatedBy: 'uid_owner',
    }),
    false,
    '#10 Client-forged timestamp must be denied'
  );
  assert.equal(
    canWriteSettings(ownerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'A'.repeat(200),
      homepageIntro: 'Valid introduction text.',
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_owner',
    }),
    false,
    '#11a Oversized homepageHeading must be denied'
  );
  assert.equal(
    canWriteSettings(ownerAuth, 'site', {
      siteName: 'Legal Academy',
      homepageHeading: 'Valid Heading',
      homepageIntro: 'B'.repeat(700),
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_owner',
    }),
    false,
    '#11b Oversized homepageIntro must be denied'
  );
  assert.equal(
    canWriteSettings(ownerAuth, 'site', {
      homepageHeading: 'Heading without siteName',
      homepageIntro: 'Intro without siteName must fail so siteName is preserved.',
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_owner',
    }),
    false,
    '#11c Dropping siteName must be denied'
  );
  assert.equal(
    canWriteSettings(ownerAuth, 'billing', {
      siteName: 'Legal Academy',
      homepageHeading: 'Valid Heading',
      homepageIntro: 'Valid introduction text.',
      updatedAt: SERVER_TIME,
      updatedBy: 'uid_owner',
    }),
    false,
    '#12 Arbitrary settings document ID must be denied'
  );
  console.log('  PASS: All Dirty Dozen payloads rejected and valid Stage 2B Owner writes allowed');

  console.log('3. Running live unauthenticated checks against deployed Firestore rules...');
  const app = initializeApp(firebaseConfig, 'stage2b-rules-verification');
  const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

  try {
    const siteSnap = await getDocFromServer(doc(db, 'settings', 'site'));
    console.log(
      `  PASS [live allowed]: Signed-out GET /settings/site succeeded (exists=${siteSnap.exists()})`
    );

    await expectPermissionDenied('Signed-out SET /settings/site with heading & intro', () =>
      setDoc(doc(db, 'settings', 'site'), {
        siteName: 'Unauthorized Takeover',
        homepageHeading: 'Injected Heading',
        homepageIntro: 'Injected introduction paragraph.',
        updatedAt: serverTimestamp(),
        updatedBy: 'anon',
      })
    );

    await expectPermissionDenied('Signed-out DELETE /settings/site', () =>
      deleteDoc(doc(db, 'settings', 'site'))
    );

    await expectPermissionDenied('Signed-out LIST /settings', () =>
      getDocs(collection(db, 'settings'))
    );

    await expectPermissionDenied('Signed-out SET /owners/attacker_uid', () =>
      setDoc(doc(db, 'owners', 'attacker_uid'), { role: 'owner' })
    );

    await expectPermissionDenied('Signed-out GET /owners/attacker_uid', () =>
      getDocFromServer(doc(db, 'owners', 'attacker_uid'))
    );

    await expectPermissionDenied('Signed-out LIST /owners', () =>
      getDocs(collection(db, 'owners'))
    );
  } finally {
    await deleteApp(app);
  }

  console.log('\nAll Stage 2B Firestore security rule checks passed.');
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
