import {
  doc,
  getDoc,
  getDocFromServer,
  serverTimestamp,
  setDoc,
  type DocumentSnapshot,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';

export const DEFAULT_SITE_NAME = 'Legal Academy';
export const DEFAULT_HOMEPAGE_HEADING =
  'Practical training for court registry filing, legal drafting, and case law research.';

export function getDefaultHomepageIntro(siteName: string = DEFAULT_SITE_NAME): string {
  return `${siteName} equips students, trainees, and practitioners with clear procedural walkthroughs, realistic drafting exercises, and a verifiable library of published court decisions.`;
}

export const SITE_NAME_MIN_LENGTH = 2;
export const SITE_NAME_MAX_LENGTH = 80;
export const SITE_NAME_PATTERN = /^\S.*\S$/;

export const HOMEPAGE_HEADING_MIN_LENGTH = 5;
export const HOMEPAGE_HEADING_MAX_LENGTH = 160;
export const HOMEPAGE_HEADING_PATTERN = /^\S.*\S$/;

export const HOMEPAGE_INTRO_MIN_LENGTH = 10;
export const HOMEPAGE_INTRO_MAX_LENGTH = 600;
export const HOMEPAGE_INTRO_PATTERN = /^\S[\s\S]*\S$/;

export interface SiteSettingsRecord {
  siteName: string;
  homepageHeading: string;
  homepageIntro: string;
  updatedAt: Date | null;
  updatedBy: string | null;
  isDefault: boolean;
}

export interface SiteSettingsInput {
  siteName: string;
  homepageHeading: string;
  homepageIntro: string;
}

export interface OwnerAccessStatus {
  isOwner: boolean;
  roleDocExists: boolean;
  roleValue: string | null;
}

export type ValidationResult =
  | { valid: true; normalized: string }
  | { valid: false; error: string };

export function validateSiteName(rawValue: string): ValidationResult {
  const normalized = rawValue.trim();

  if (normalized.length < SITE_NAME_MIN_LENGTH) {
    return {
      valid: false,
      error: `Site name must be at least ${SITE_NAME_MIN_LENGTH} characters.`,
    };
  }

  if (normalized.length > SITE_NAME_MAX_LENGTH) {
    return {
      valid: false,
      error: `Site name cannot exceed ${SITE_NAME_MAX_LENGTH} characters.`,
    };
  }

  if (!SITE_NAME_PATTERN.test(normalized)) {
    return {
      valid: false,
      error: 'Site name must be a single line without leading or trailing whitespace.',
    };
  }

  return { valid: true, normalized };
}

export function validateHomepageHeading(rawValue: string): ValidationResult {
  const normalized = rawValue.trim();

  if (normalized.length < HOMEPAGE_HEADING_MIN_LENGTH) {
    return {
      valid: false,
      error: `Homepage heading must be at least ${HOMEPAGE_HEADING_MIN_LENGTH} characters.`,
    };
  }

  if (normalized.length > HOMEPAGE_HEADING_MAX_LENGTH) {
    return {
      valid: false,
      error: `Homepage heading cannot exceed ${HOMEPAGE_HEADING_MAX_LENGTH} characters.`,
    };
  }

  if (!HOMEPAGE_HEADING_PATTERN.test(normalized)) {
    return {
      valid: false,
      error: 'Homepage heading must be a single line of plain text.',
    };
  }

  return { valid: true, normalized };
}

export function validateHomepageIntro(rawValue: string): ValidationResult {
  const normalized = rawValue.replace(/\r\n/g, '\n').trim();

  if (normalized.length < HOMEPAGE_INTRO_MIN_LENGTH) {
    return {
      valid: false,
      error: `Homepage introduction must be at least ${HOMEPAGE_INTRO_MIN_LENGTH} characters.`,
    };
  }

  if (normalized.length > HOMEPAGE_INTRO_MAX_LENGTH) {
    return {
      valid: false,
      error: `Homepage introduction cannot exceed ${HOMEPAGE_INTRO_MAX_LENGTH} characters.`,
    };
  }

  if (!HOMEPAGE_INTRO_PATTERN.test(normalized)) {
    return {
      valid: false,
      error: 'Homepage introduction must contain plain text.',
    };
  }

  return { valid: true, normalized };
}

export function getDefaultSiteSettings(): SiteSettingsRecord {
  return {
    siteName: DEFAULT_SITE_NAME,
    homepageHeading: DEFAULT_HOMEPAGE_HEADING,
    homepageIntro: getDefaultHomepageIntro(DEFAULT_SITE_NAME),
    updatedAt: null,
    updatedBy: null,
    isDefault: true,
  };
}

function parseTimestamp(value: unknown): Date | null {
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as Timestamp).toDate === 'function'
  ) {
    return (value as Timestamp).toDate();
  }
  return null;
}

function parseSiteSettingsSnapshot(snapshot: DocumentSnapshot): SiteSettingsRecord {
  if (!snapshot.exists()) {
    return getDefaultSiteSettings();
  }

  const data = snapshot.data();
  const rawSiteName = typeof data.siteName === 'string' ? data.siteName.trim() : '';
  const resolvedSiteName =
    rawSiteName.length >= SITE_NAME_MIN_LENGTH ? rawSiteName : DEFAULT_SITE_NAME;

  const rawHeading =
    typeof data.homepageHeading === 'string' ? data.homepageHeading.trim() : '';
  const resolvedHeading =
    rawHeading.length >= HOMEPAGE_HEADING_MIN_LENGTH ? rawHeading : DEFAULT_HOMEPAGE_HEADING;

  const rawIntro =
    typeof data.homepageIntro === 'string' ? data.homepageIntro.replace(/\r\n/g, '\n').trim() : '';
  const resolvedIntro =
    rawIntro.length >= HOMEPAGE_INTRO_MIN_LENGTH
      ? rawIntro
      : getDefaultHomepageIntro(resolvedSiteName);

  return {
    siteName: resolvedSiteName,
    homepageHeading: resolvedHeading,
    homepageIntro: resolvedIntro,
    updatedAt: parseTimestamp(data.updatedAt),
    updatedBy: typeof data.updatedBy === 'string' ? data.updatedBy : null,
    isDefault: false,
  };
}

/**
 * Fetches public site settings once on app load instead of holding an always-on
 * real-time listener for every public visitor.
 */
export async function fetchSiteSettings(): Promise<SiteSettingsRecord> {
  const path = 'settings/site';
  try {
    const snapshot = await getDoc(doc(db, 'settings', 'site'));
    return parseSiteSettingsSnapshot(snapshot);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function checkOwnerRole(uid: string): Promise<OwnerAccessStatus> {
  const path = `owners/${uid}`;
  try {
    const snapshot = await getDocFromServer(doc(db, 'owners', uid));
    if (!snapshot.exists()) {
      return { isOwner: false, roleDocExists: false, roleValue: null };
    }

    const data = snapshot.data();
    const roleValue = typeof data.role === 'string' ? data.role : null;
    return {
      isOwner: roleValue === 'owner',
      roleDocExists: true,
      roleValue,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(
  input: SiteSettingsInput,
  currentSettings?: SiteSettingsRecord
): Promise<SiteSettingsRecord> {
  const siteNameCheck = validateSiteName(input.siteName);
  if (!siteNameCheck.valid) {
    throw new Error(siteNameCheck.error);
  }

  const headingCheck = validateHomepageHeading(input.homepageHeading);
  if (!headingCheck.valid) {
    throw new Error(headingCheck.error);
  }

  const introCheck = validateHomepageIntro(input.homepageIntro);
  if (!introCheck.valid) {
    throw new Error(introCheck.error);
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    throw new Error('You must sign in with an Owner Google account to change site settings.');
  }

  if (
    currentSettings &&
    !currentSettings.isDefault &&
    currentSettings.siteName === siteNameCheck.normalized &&
    currentSettings.homepageHeading === headingCheck.normalized &&
    currentSettings.homepageIntro === introCheck.normalized
  ) {
    return currentSettings;
  }

  const path = 'settings/site';
  const payload = {
    siteName: siteNameCheck.normalized,
    homepageHeading: headingCheck.normalized,
    homepageIntro: introCheck.normalized,
    updatedAt: serverTimestamp(),
    updatedBy: currentUser.uid,
  };

  try {
    await setDoc(doc(db, 'settings', 'site'), payload);
    return {
      siteName: siteNameCheck.normalized,
      homepageHeading: headingCheck.normalized,
      homepageIntro: introCheck.normalized,
      updatedAt: new Date(),
      updatedBy: currentUser.uid,
      isDefault: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
