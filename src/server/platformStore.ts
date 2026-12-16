import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { DatabaseSync } from 'node:sqlite';
import { JUDGMENT_DECISIONS } from '../data/judgmentLibrary.ts';

export type CourtAdapterId = 'sci-daily' | 'phhc-daily';
export type ConnectionPublicState =
  | 'disabled'
  | 'unavailable'
  | 'checked_no_new'
  | 'awaiting_review'
  | 'published';

export type RecordClassification =
  | 'judgment'
  | 'order'
  | 'corrigendum'
  | 'amendment'
  | 'notification'
  | 'rule'
  | 'direction';

export type IntakeWorkflowStage =
  | 'intake'
  | 'awaiting_review'
  | 'approved'
  | 'published'
  | 'corrected'
  | 'withdrawn';

export type RedactionStatus = 'passed' | 'restricted_held' | 'pending';

export interface LinkedCaseEntry {
  caseNumber: string;
  caseTitle: string;
  relation: 'primary' | 'consolidated' | 'connected_order';
}

export interface TranslationDraft {
  reviewed: boolean;
  reviewerNote?: string;
  heading?: string;
  summary?: string;
}

export interface RecordTranslations {
  pa?: TranslationDraft;
  hi?: TranslationDraft;
}

export interface SourceFailureEntry {
  timestamp: string;
  attemptCount: number;
  code: string;
  message: string;
}

export interface SourceAdapterRecord {
  id: string;
  courtName: string;
  tabLabel: string;
  operator: string;
  accessMethod: 'link_manual' | 'permitted_feed';
  directSearchUrl: string;
  navigationGuide: string;
  termsSummary: string;
  permissionsStatus: 'link_manual_only' | 'authorized_feed';
  supportedFields: string[];
  authentication: string;
  quotas: string;
  redactionHandling: string;
  lastVerifiedAt: string;
  verificationOutcome: string;
  enabled: boolean;
  automationPermitted: boolean;
  lookbackDays: number;
  cursorDate: string | null;
  connectionState: ConnectionPublicState;
  lastCheckAttemptAt: string | null;
  lastSuccessfulCheckAt: string | null;
  lastHealthAlert: string | null;
  failureHistory: SourceFailureEntry[];
}

export interface DailyJudgmentRevision {
  id: number;
  recordId: string;
  version: number;
  revisionHash: string;
  sourceSha256: string;
  caseName: string;
  neutralCitation: string;
  primaryCaseNumber: string;
  bench: string;
  subject: string;
  issue: string;
  holding: string;
  pinpoint: string;
  practicalEffect: string;
  punjabTopic: string;
  translations: RecordTranslations;
  affectedLessonSlugs: string[];
  changeNote: string;
  editedByUid: string;
  createdAt: string;
}

export interface DailyJudgmentRecord {
  id: string;
  sourceId: string;
  sourceItemId: string;
  canonicalIdentity: string;
  courtName: string;
  recordType: RecordClassification;
  caseName: string;
  neutralCitation: string;
  primaryCaseNumber: string;
  linkedCases: LinkedCaseEntry[];
  bench: string;
  subject: string;
  issue: string;
  holding: string;
  pinpoint: string;
  practicalEffect: string;
  punjabTopic: string;
  translations: RecordTranslations;
  affectedLessonSlugs: string[];
  sourceUrl: string;
  officialSourceLabel: string;
  originalSha256: string;
  decisionDateIso: string;
  sourcePostingDateIso: string | null;
  academyPublicationDateIso: string | null;
  gazettePublicationDateIso: string | null;
  commencementDateIso: string | null;
  effectiveDateIso: string | null;
  stage: IntakeWorkflowStage;
  redactionStatus: RedactionStatus;
  currentVersion: number;
  currentRevisionHash: string;
  reviewedRevisionHash: string | null;
  reviewedByUid: string | null;
  reviewedAt: string | null;
  publishedByUid: string | null;
  withdrawalReason: string | null;
  withdrawnAt: string | null;
  firstSeenAt: string;
  lastCheckAttemptAt: string;
  lastSuccessfulCheckAt: string | null;
  updatedAt: string;
  revisions?: DailyJudgmentRevision[];
}

export interface AlertConsentRecord {
  uid: string;
  email: string | null;
  courtScope: 'all' | 'sci-daily' | 'phhc-daily';
  consentedAt: string;
  active: boolean;
}

export interface AlertDispatchLogEntry {
  id: number;
  recordId: string;
  eventType: 'published' | 'corrected' | 'withdrawn';
  recipientCount: number;
  summary: string;
  dispatchedAt: string;
}

export interface LearnerNoteRecord {
  id: string;
  uid: string;
  targetType: 'judgment' | 'lesson' | 'pilot';
  targetId: string;
  title: string;
  body: string;
  updatedAt: string;
}

export interface FeedbackEntryRecord {
  id: string;
  uid: string;
  surface: string;
  rating: number;
  helpful: boolean;
  comment: string;
  consentRecordedAt: string;
}

export interface PlatformControlsState {
  tutorExternalProviderEnabled: boolean;
  commercialCheckoutEnabled: boolean;
  advertisingEnabled: boolean;
  realEnrollmentEnabled: boolean;
  subscriptionsEnabled: boolean;
  bailPilotCasebookEnabled: boolean;
  ownerDecisions: {
    privateAcceptance: 'pending' | 'approved' | 'deferred';
    productionRelease: 'pending' | 'approved' | 'deferred';
    commercialActivation: 'pending' | 'approved' | 'deferred';
    updatedAt: string | null;
    updatedByUid: string | null;
  };
}

export interface AuditEventRecord {
  id: number;
  actorUid: string;
  action: string;
  targetId: string;
  detail: string;
  createdAt: string;
}

export interface ImportCandidateInput {
  sourceId: string;
  sourceItemId?: string;
  canonicalIdentity?: string;
  recordType?: RecordClassification;
  caseName: string;
  neutralCitation: string;
  primaryCaseNumber: string;
  linkedCases?: LinkedCaseEntry[];
  bench: string;
  subject: string;
  issue: string;
  holding: string;
  pinpoint: string;
  practicalEffect: string;
  punjabTopic?: string;
  translations?: RecordTranslations;
  affectedLessonSlugs?: string[];
  sourceUrl: string;
  officialSourceLabel?: string;
  originalSha256?: string;
  decisionDateIso: string;
  sourcePostingDateIso?: string | null;
  gazettePublicationDateIso?: string | null;
  commencementDateIso?: string | null;
  effectiveDateIso?: string | null;
  redactionStatus?: RedactionStatus;
}

export interface SyncManifestItem {
  id: string;
  version: number;
  revisionHash: string;
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DB_PATH =
  process.env.DAILY_JUDGMENTS_DB_PATH?.trim() ||
  process.env.COURSE_ACCESS_DB_PATH?.trim() ||
  path.resolve(__dirname, '../../.data/course-access.sqlite');

const ALLOWED_OFFICIAL_HOSTS = new Set([
  'www.sci.gov.in',
  'sci.gov.in',
  'www.highcourtchd.gov.in',
  'highcourtchd.gov.in',
  'www.indiacode.nic.in',
  'indiacode.nic.in',
  'egazette.gov.in',
  'www.egazette.gov.in',
]);

export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

export function computeRevisionHash(payload: {
  caseName: string;
  neutralCitation: string;
  primaryCaseNumber: string;
  bench: string;
  subject: string;
  issue: string;
  holding: string;
  pinpoint: string;
  practicalEffect: string;
  punjabTopic: string;
  sourceSha256: string;
  translations: RecordTranslations;
  affectedLessonSlugs: string[];
}): string {
  return sha256Hex(JSON.stringify(payload));
}

export function isPermittedOfficialUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'https:' && ALLOWED_OFFICIAL_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

export function getAsiaKolkataDateIso(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function subtractDaysIso(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return isoDate;
  d.setUTCDate(d.getUTCDate() - Math.max(0, days));
  return d.toISOString().slice(0, 10);
}

const DEFAULT_CONTROLS: PlatformControlsState = {
  tutorExternalProviderEnabled: false,
  commercialCheckoutEnabled: false,
  advertisingEnabled: false,
  realEnrollmentEnabled: false,
  subscriptionsEnabled: false,
  bailPilotCasebookEnabled: true,
  ownerDecisions: {
    privateAcceptance: 'pending',
    productionRelease: 'pending',
    commercialActivation: 'pending',
    updatedAt: null,
    updatedByUid: null,
  },
};

export class PlatformStore {
  private readonly db: DatabaseSync;

  constructor(dbPath: string = DEFAULT_DB_PATH) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.initSchema();
    this.seedDefaults();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS source_adapters (
        id TEXT PRIMARY KEY,
        court_name TEXT NOT NULL,
        tab_label TEXT NOT NULL,
        operator TEXT NOT NULL,
        access_method TEXT NOT NULL,
        direct_search_url TEXT NOT NULL,
        navigation_guide TEXT NOT NULL,
        terms_summary TEXT NOT NULL,
        permissions_status TEXT NOT NULL,
        supported_fields_json TEXT NOT NULL,
        authentication TEXT NOT NULL,
        quotas TEXT NOT NULL,
        redaction_handling TEXT NOT NULL,
        last_verified_at TEXT NOT NULL,
        verification_outcome TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 0,
        automation_permitted INTEGER NOT NULL DEFAULT 0,
        lookback_days INTEGER NOT NULL DEFAULT 3,
        cursor_date TEXT,
        connection_state TEXT NOT NULL DEFAULT 'disabled',
        last_check_attempt_at TEXT,
        last_successful_check_at TEXT,
        last_health_alert TEXT,
        failure_history_json TEXT NOT NULL DEFAULT '[]'
      );

      CREATE TABLE IF NOT EXISTS daily_records (
        id TEXT PRIMARY KEY,
        source_id TEXT NOT NULL,
        source_item_id TEXT NOT NULL,
        canonical_identity TEXT NOT NULL UNIQUE,
        court_name TEXT NOT NULL,
        record_type TEXT NOT NULL,
        case_name TEXT NOT NULL,
        neutral_citation TEXT NOT NULL,
        primary_case_number TEXT NOT NULL,
        linked_cases_json TEXT NOT NULL,
        bench TEXT NOT NULL,
        subject TEXT NOT NULL,
        issue TEXT NOT NULL,
        holding TEXT NOT NULL,
        pinpoint TEXT NOT NULL,
        practical_effect TEXT NOT NULL,
        punjab_topic TEXT NOT NULL DEFAULT '',
        translations_json TEXT NOT NULL DEFAULT '{}',
        affected_lesson_slugs_json TEXT NOT NULL DEFAULT '[]',
        source_url TEXT NOT NULL,
        official_source_label TEXT NOT NULL,
        original_sha256 TEXT NOT NULL,
        decision_date_iso TEXT NOT NULL,
        source_posting_date_iso TEXT,
        academy_publication_date_iso TEXT,
        gazette_publication_date_iso TEXT,
        commencement_date_iso TEXT,
        effective_date_iso TEXT,
        stage TEXT NOT NULL,
        redaction_status TEXT NOT NULL DEFAULT 'passed',
        current_version INTEGER NOT NULL DEFAULT 1,
        current_revision_hash TEXT NOT NULL,
        reviewed_revision_hash TEXT,
        reviewed_by_uid TEXT,
        reviewed_at TEXT,
        published_by_uid TEXT,
        withdrawal_reason TEXT,
        withdrawn_at TEXT,
        first_seen_at TEXT NOT NULL,
        last_check_attempt_at TEXT NOT NULL,
        last_successful_check_at TEXT,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_daily_records_stage_date
        ON daily_records (stage, decision_date_iso DESC);

      CREATE INDEX IF NOT EXISTS idx_daily_records_source
        ON daily_records (source_id, stage);

      CREATE TABLE IF NOT EXISTS daily_revisions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        record_id TEXT NOT NULL,
        version INTEGER NOT NULL,
        revision_hash TEXT NOT NULL,
        source_sha256 TEXT NOT NULL,
        case_name TEXT NOT NULL,
        neutral_citation TEXT NOT NULL,
        primary_case_number TEXT NOT NULL,
        bench TEXT NOT NULL,
        subject TEXT NOT NULL,
        issue TEXT NOT NULL,
        holding TEXT NOT NULL,
        pinpoint TEXT NOT NULL,
        practical_effect TEXT NOT NULL,
        punjab_topic TEXT NOT NULL DEFAULT '',
        translations_json TEXT NOT NULL DEFAULT '{}',
        affected_lesson_slugs_json TEXT NOT NULL DEFAULT '[]',
        change_note TEXT NOT NULL,
        edited_by_uid TEXT NOT NULL,
        created_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_daily_revisions_record
        ON daily_revisions (record_id, version DESC);

      CREATE TABLE IF NOT EXISTS source_run_locks (
        source_id TEXT PRIMARY KEY,
        locked_at TEXT NOT NULL,
        locked_by TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS reader_alert_consents (
        uid TEXT PRIMARY KEY,
        email TEXT,
        court_scope TEXT NOT NULL,
        consented_at TEXT NOT NULL,
        active INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS alert_dispatch_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        record_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        recipient_count INTEGER NOT NULL,
        summary TEXT NOT NULL,
        dispatched_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS learner_notes (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        target_type TEXT NOT NULL,
        target_id TEXT NOT NULL,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_learner_notes_uid
        ON learner_notes (uid, updated_at DESC);

      CREATE TABLE IF NOT EXISTS feedback_entries (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        surface TEXT NOT NULL,
        rating INTEGER NOT NULL,
        helpful INTEGER NOT NULL,
        comment TEXT NOT NULL,
        consent_recorded_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS platform_controls (
        id TEXT PRIMARY KEY,
        config_json TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS audit_events (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        actor_uid TEXT NOT NULL,
        action TEXT NOT NULL,
        target_id TEXT NOT NULL,
        detail TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
  }

  private seedDefaults(): void {
    const now = new Date().toISOString();

    const existingAdapters = this.db
      .prepare('SELECT COUNT(*) AS total FROM source_adapters')
      .get() as { total: number };

    if (Number(existingAdapters.total) === 0) {
      const insertAdapter = this.db.prepare(`
        INSERT INTO source_adapters (
          id, court_name, tab_label, operator, access_method, direct_search_url,
          navigation_guide, terms_summary, permissions_status, supported_fields_json,
          authentication, quotas, redaction_handling, last_verified_at, verification_outcome,
          enabled, automation_permitted, lookback_days, cursor_date, connection_state,
          last_check_attempt_at, last_successful_check_at, last_health_alert, failure_history_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);

      insertAdapter.run(
        'sci-daily',
        'Supreme Court of India',
        'Supreme Court of India',
        'Supreme Court of India Registry (sci.gov.in)',
        'link_manual',
        'https://www.sci.gov.in/judgements-judgement-date/',
        'Open Official Judgment Date Search on sci.gov.in to filter daily reportable judgments and orders by decision date.',
        'Public official court portal; automated scraping disallowed. Direct reader link and owner-verified manual/manifest import enabled.',
        'link_manual_only',
        JSON.stringify([
          'caseName',
          'neutralCitation',
          'caseNumber',
          'decisionDate',
          'bench',
          'officialPdfUrl',
        ]),
        'None required for public reader links; Owner import authenticated via Firebase ID token.',
        'Manual/owner-assisted intake only until an official feed/API or written authorisation is recorded.',
        'Items marked restricted, sealed, or anonymised by court order are held in intake and blocked from public/offline/tutor exposure.',
        '2026-12-16T11:35:00Z',
        'HTTP 200 verified from server check against https://www.sci.gov.in/judgements-judgement-date/. Starter collection verified.',
        1,
        0,
        3,
        '2026-09-07',
        'published',
        '2026-12-16T11:35:00Z',
        '2026-12-16T11:35:00Z',
        null,
        '[]'
      );

      insertAdapter.run(
        'phhc-daily',
        'Punjab and Haryana High Court',
        'Punjab and Haryana High Court',
        'High Court of Punjab and Haryana, Chandigarh (highcourtchd.gov.in)',
        'link_manual',
        'https://www.highcourtchd.gov.in/',
        'Visit highcourtchd.gov.in and select "Judgments/Orders" or "Free Text Search Judgment-PHHC" for official High Court decisions.',
        'Official High Court portal; no automated feed or API authorised. Direct reader link retained alongside owner-assisted import.',
        'link_manual_only',
        JSON.stringify([
          'caseName',
          'caseNumber',
          'decisionDate',
          'bench',
          'officialDecisionUrl',
        ]),
        'None required for official reader link; Owner import restricted to authorised owner account.',
        'Automated polling disabled pending documented official feed/API and authorisation.',
        'Any juvenile, sexual-offence, matrimonial, or sealed record is flagged restricted and excluded from public/offline/tutor indices.',
        '2026-12-16T11:35:00Z',
        'Server-side probe timed out from preview container (curl exit 28); direct link retained for user browser navigation in Link / Manual mode.',
        0,
        0,
        3,
        null,
        'disabled',
        null,
        null,
        'Automated connector disabled (Link / Manual mode active; verify highcourtchd.gov.in directly in browser).',
        '[]'
      );
    }

    const existingRecords = this.db
      .prepare('SELECT COUNT(*) AS total FROM daily_records')
      .get() as { total: number };

    if (Number(existingRecords.total) === 0) {
      const punjabTopics = [
        'Criminal Quashing & Corporate Attribution',
        'Citation Verification & Judicial Discipline',
        'Limitation & Statutory Land Acquisition Appeals',
      ];
      const lessonImpacts = [
        ['new-case-filing'],
        ['new-case-filing', 'filing-cover-letter'],
        ['new-case-filing'],
      ];

      JUDGMENT_DECISIONS.forEach((item, idx) => {
        const sourceSha = sha256Hex(`${item.id}|${item.officialDecisionUrl}|${item.decisionDateIso}`);
        const translations: RecordTranslations =
          idx === 1
            ? {
                pa: {
                  reviewed: true,
                  heading: 'ਨਕਲੀ ਅਤੇ AI ਦੁਆਰਾ ਬਣਾਏ ਹਵਾਲਿਆਂ ‘ਤੇ ਭਰੋਸਾ ਨਹੀਂ ਕੀਤਾ ਜਾ ਸਕਦਾ',
                  summary:
                    'ਸੁਪਰੀਮ ਕੋਰਟ ਨੇ ਸਪਸ਼ਟ ਕੀਤਾ ਕਿ ਗ਼ੈਰ-ਮੌਜੂਦ ਜਾਂ AI ਦੁਆਰਾ ਬਣਾਏ ਗਏ ਹਵਾਲਿਆਂ ‘ਤੇ ਆਧਾਰਿਤ ਫ਼ੈਸਲਾ ਕਾਨੂੰਨੀ ਤੌਰ ‘ਤੇ ਕਾਇਮ ਨਹੀਂ ਰਹਿ ਸਕਦਾ।',
                },
                hi: {
                  reviewed: true,
                  heading: 'एआई-निर्मित काल्पनिक न्यायिक उद्धरणों पर आधारित निर्णय अमान्य',
                  summary:
                    'सर्वोच्च न्यायालय ने स्पष्ट किया कि अस्तित्वहीन या एआई द्वारा गढ़े गए उद्धरणों पर आधारित न्यायिक आदेश कानून में टिक नहीं सकता।',
                },
              }
            : {};

        const issue = item.subject;
        const holding = item.summary;
        const pinpoint = `Neutral Citation ${item.neutralCitation} · ${item.caseNumber} (${item.decisionDate})`;
        const practicalEffect =
          idx === 1
            ? 'Advocates must verify every judgment citation and quoted paragraph directly against official court PDFs before filing.'
            : idx === 0
              ? 'Clarifies when criminal proceedings against a corporate entity cannot be quashed solely because no individual officer was named initially.'
              : 'Guides computation of limitation and condonation under Section 74 of the 2013 Land Acquisition Act.';
        const punjabTopic = punjabTopics[idx] ?? 'Court Practice & Procedure';
        const affectedLessons = lessonImpacts[idx] ?? [];

        const revHash = computeRevisionHash({
          caseName: item.caseName,
          neutralCitation: item.neutralCitation,
          primaryCaseNumber: item.caseNumber,
          bench: item.bench,
          subject: item.subject,
          issue,
          holding,
          pinpoint,
          practicalEffect,
          punjabTopic,
          sourceSha256: sourceSha,
          translations,
          affectedLessonSlugs: affectedLessons,
        });

        const linkedCases: LinkedCaseEntry[] = [
          {
            caseNumber: item.caseNumber,
            caseTitle: item.caseName,
            relation: item.caseNumber.includes('-') ? 'consolidated' : 'primary',
          },
        ];

        this.db
          .prepare(
            `INSERT INTO daily_records (
              id, source_id, source_item_id, canonical_identity, court_name, record_type,
              case_name, neutral_citation, primary_case_number, linked_cases_json, bench,
              subject, issue, holding, pinpoint, practical_effect, punjab_topic,
              translations_json, affected_lesson_slugs_json, source_url, official_source_label,
              original_sha256, decision_date_iso, source_posting_date_iso, academy_publication_date_iso,
              gazette_publication_date_iso, commencement_date_iso, effective_date_iso,
              stage, redaction_status, current_version, current_revision_hash,
              reviewed_revision_hash, reviewed_by_uid, reviewed_at, published_by_uid,
              withdrawal_reason, withdrawn_at, first_seen_at, last_check_attempt_at,
              last_successful_check_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            item.id,
            'sci-daily',
            item.id,
            `sci-daily:${item.neutralCitation.toLowerCase().replace(/\s+/g, '-')}`,
            item.court,
            'judgment',
            item.caseName,
            item.neutralCitation,
            item.caseNumber,
            JSON.stringify(linkedCases),
            item.bench,
            item.subject,
            issue,
            holding,
            pinpoint,
            practicalEffect,
            punjabTopic,
            JSON.stringify(translations),
            JSON.stringify(affectedLessons),
            item.officialDecisionUrl,
            item.officialSourceLabel,
            sourceSha,
            item.decisionDateIso,
            item.decisionDateIso,
            '2026-11-26',
            null,
            null,
            null,
            'published',
            'passed',
            1,
            revHash,
            revHash,
            'system-verified-starter',
            '2026-11-26T00:00:00Z',
            'system-verified-starter',
            null,
            null,
            '2026-11-26T00:00:00Z',
            now,
            now,
            now
          );

        this.db
          .prepare(
            `INSERT INTO daily_revisions (
              record_id, version, revision_hash, source_sha256, case_name, neutral_citation,
              primary_case_number, bench, subject, issue, holding, pinpoint, practical_effect,
              punjab_topic, translations_json, affected_lesson_slugs_json, change_note,
              edited_by_uid, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
          )
          .run(
            item.id,
            1,
            revHash,
            sourceSha,
            item.caseName,
            item.neutralCitation,
            item.caseNumber,
            item.bench,
            item.subject,
            issue,
            holding,
            pinpoint,
            practicalEffect,
            punjabTopic,
            JSON.stringify(translations),
            JSON.stringify(affectedLessons),
            'Initial official starter entry verified against sci.gov.in',
            'system-verified-starter',
            '2026-11-26T00:00:00Z'
          );
      });
    }

    const controlsRow = this.db
      .prepare("SELECT id FROM platform_controls WHERE id = 'default'")
      .get();
    if (!controlsRow) {
      this.db
        .prepare('INSERT INTO platform_controls (id, config_json, updated_at) VALUES (?, ?, ?)')
        .run('default', JSON.stringify(DEFAULT_CONTROLS), now);
    }
  }

  private mapAdapter(row: Record<string, unknown>): SourceAdapterRecord {
    return {
      id: String(row.id),
      courtName: String(row.court_name),
      tabLabel: String(row.tab_label),
      operator: String(row.operator),
      accessMethod: row.access_method === 'permitted_feed' ? 'permitted_feed' : 'link_manual',
      directSearchUrl: String(row.direct_search_url),
      navigationGuide: String(row.navigation_guide),
      termsSummary: String(row.terms_summary),
      permissionsStatus:
        row.permissions_status === 'authorized_feed' ? 'authorized_feed' : 'link_manual_only',
      supportedFields: JSON.parse(String(row.supported_fields_json || '[]')) as string[],
      authentication: String(row.authentication),
      quotas: String(row.quotas),
      redactionHandling: String(row.redaction_handling),
      lastVerifiedAt: String(row.last_verified_at),
      verificationOutcome: String(row.verification_outcome),
      enabled: Number(row.enabled) === 1,
      automationPermitted: Number(row.automation_permitted) === 1,
      lookbackDays: Number(row.lookback_days),
      cursorDate: typeof row.cursor_date === 'string' ? row.cursor_date : null,
      connectionState: String(row.connection_state) as ConnectionPublicState,
      lastCheckAttemptAt:
        typeof row.last_check_attempt_at === 'string' ? row.last_check_attempt_at : null,
      lastSuccessfulCheckAt:
        typeof row.last_successful_check_at === 'string' ? row.last_successful_check_at : null,
      lastHealthAlert:
        typeof row.last_health_alert === 'string' ? row.last_health_alert : null,
      failureHistory: JSON.parse(
        String(row.failure_history_json || '[]')
      ) as SourceFailureEntry[],
    };
  }

  private mapRecord(row: Record<string, unknown>, includeRevisions = false): DailyJudgmentRecord {
    const record: DailyJudgmentRecord = {
      id: String(row.id),
      sourceId: String(row.source_id),
      sourceItemId: String(row.source_item_id),
      canonicalIdentity: String(row.canonical_identity),
      courtName: String(row.court_name),
      recordType: String(row.record_type) as RecordClassification,
      caseName: String(row.case_name),
      neutralCitation: String(row.neutral_citation),
      primaryCaseNumber: String(row.primary_case_number),
      linkedCases: JSON.parse(String(row.linked_cases_json || '[]')) as LinkedCaseEntry[],
      bench: String(row.bench),
      subject: String(row.subject),
      issue: String(row.issue),
      holding: String(row.holding),
      pinpoint: String(row.pinpoint),
      practicalEffect: String(row.practical_effect),
      punjabTopic: String(row.punjab_topic || ''),
      translations: JSON.parse(String(row.translations_json || '{}')) as RecordTranslations,
      affectedLessonSlugs: JSON.parse(
        String(row.affected_lesson_slugs_json || '[]')
      ) as string[],
      sourceUrl: String(row.source_url),
      officialSourceLabel: String(row.official_source_label),
      originalSha256: String(row.original_sha256),
      decisionDateIso: String(row.decision_date_iso),
      sourcePostingDateIso:
        typeof row.source_posting_date_iso === 'string' ? row.source_posting_date_iso : null,
      academyPublicationDateIso:
        typeof row.academy_publication_date_iso === 'string'
          ? row.academy_publication_date_iso
          : null,
      gazettePublicationDateIso:
        typeof row.gazette_publication_date_iso === 'string'
          ? row.gazette_publication_date_iso
          : null,
      commencementDateIso:
        typeof row.commencement_date_iso === 'string' ? row.commencement_date_iso : null,
      effectiveDateIso:
        typeof row.effective_date_iso === 'string' ? row.effective_date_iso : null,
      stage: String(row.stage) as IntakeWorkflowStage,
      redactionStatus: String(row.redaction_status) as RedactionStatus,
      currentVersion: Number(row.current_version),
      currentRevisionHash: String(row.current_revision_hash),
      reviewedRevisionHash:
        typeof row.reviewed_revision_hash === 'string' ? row.reviewed_revision_hash : null,
      reviewedByUid: typeof row.reviewed_by_uid === 'string' ? row.reviewed_by_uid : null,
      reviewedAt: typeof row.reviewed_at === 'string' ? row.reviewed_at : null,
      publishedByUid: typeof row.published_by_uid === 'string' ? row.published_by_uid : null,
      withdrawalReason:
        typeof row.withdrawal_reason === 'string' ? row.withdrawal_reason : null,
      withdrawnAt: typeof row.withdrawn_at === 'string' ? row.withdrawn_at : null,
      firstSeenAt: String(row.first_seen_at),
      lastCheckAttemptAt: String(row.last_check_attempt_at),
      lastSuccessfulCheckAt:
        typeof row.last_successful_check_at === 'string'
          ? row.last_successful_check_at
          : null,
      updatedAt: String(row.updated_at),
    };

    if (includeRevisions) {
      const revRows = this.db
        .prepare('SELECT * FROM daily_revisions WHERE record_id = ? ORDER BY version DESC')
        .all(record.id) as Record<string, unknown>[];
      record.revisions = revRows.map((rev) => ({
        id: Number(rev.id),
        recordId: String(rev.record_id),
        version: Number(rev.version),
        revisionHash: String(rev.revision_hash),
        sourceSha256: String(rev.source_sha256),
        caseName: String(rev.case_name),
        neutralCitation: String(rev.neutral_citation),
        primaryCaseNumber: String(rev.primary_case_number),
        bench: String(rev.bench),
        subject: String(rev.subject),
        issue: String(rev.issue),
        holding: String(rev.holding),
        pinpoint: String(rev.pinpoint),
        practicalEffect: String(rev.practical_effect),
        punjabTopic: String(rev.punjab_topic || ''),
        translations: JSON.parse(String(rev.translations_json || '{}')) as RecordTranslations,
        affectedLessonSlugs: JSON.parse(
          String(rev.affected_lesson_slugs_json || '[]')
        ) as string[],
        changeNote: String(rev.change_note),
        editedByUid: String(rev.edited_by_uid),
        createdAt: String(rev.created_at),
      }));
    }

    return record;
  }

  logAudit(actorUid: string, action: string, targetId: string, detail: string): void {
    this.db
      .prepare(
        'INSERT INTO audit_events (actor_uid, action, target_id, detail, created_at) VALUES (?, ?, ?, ?, ?)'
      )
      .run(actorUid, action, targetId, detail, new Date().toISOString());
  }

  listAuditEvents(limit = 30): AuditEventRecord[] {
    const safeLimit = Math.min(Math.max(1, limit), 100);
    const rows = this.db
      .prepare('SELECT * FROM audit_events ORDER BY id DESC LIMIT ?')
      .all(safeLimit) as Record<string, unknown>[];
    return rows.map((row) => ({
      id: Number(row.id),
      actorUid: String(row.actor_uid),
      action: String(row.action),
      targetId: String(row.target_id),
      detail: String(row.detail),
      createdAt: String(row.created_at),
    }));
  }

  listSourceAdapters(): SourceAdapterRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM source_adapters ORDER BY id DESC')
      .all() as Record<string, unknown>[];
    return rows.map((row) => this.mapAdapter(row));
  }

  getSourceAdapter(sourceId: string): SourceAdapterRecord | null {
    const row = this.db
      .prepare('SELECT * FROM source_adapters WHERE id = ?')
      .get(sourceId) as Record<string, unknown> | undefined;
    return row ? this.mapAdapter(row) : null;
  }

  updateSourceConfig(
    sourceId: string,
    actorUid: string,
    patch: {
      enabled?: boolean;
      automationPermitted?: boolean;
      lookbackDays?: number;
      verificationOutcome?: string;
    }
  ): SourceAdapterRecord | null {
    const existing = this.getSourceAdapter(sourceId);
    if (!existing) return null;

    const enabled = patch.enabled !== undefined ? (patch.enabled ? 1 : 0) : existing.enabled ? 1 : 0;
    const automationPermitted =
      patch.automationPermitted !== undefined
        ? patch.automationPermitted
          ? 1
          : 0
        : existing.automationPermitted
          ? 1
          : 0;
    const lookbackDays =
      typeof patch.lookbackDays === 'number'
        ? Math.min(14, Math.max(1, Math.round(patch.lookbackDays)))
        : existing.lookbackDays;

    const accessMethod = automationPermitted === 1 ? 'permitted_feed' : 'link_manual';
    const permissionsStatus = automationPermitted === 1 ? 'authorized_feed' : 'link_manual_only';
    const verificationOutcome =
      typeof patch.verificationOutcome === 'string' && patch.verificationOutcome.trim()
        ? patch.verificationOutcome.trim()
        : existing.verificationOutcome;
    const lastVerifiedAt =
      patch.verificationOutcome !== undefined ? new Date().toISOString() : existing.lastVerifiedAt;

    let connectionState: ConnectionPublicState = existing.connectionState;
    if (enabled === 0) {
      connectionState = 'disabled';
    } else if (existing.connectionState === 'disabled') {
      const publishedCount = this.countRecords(sourceId, 'published');
      connectionState = publishedCount > 0 ? 'published' : 'checked_no_new';
    }

    this.db
      .prepare(
        `UPDATE source_adapters
         SET enabled = ?, automation_permitted = ?, access_method = ?, permissions_status = ?,
             lookback_days = ?, verification_outcome = ?, last_verified_at = ?, connection_state = ?
         WHERE id = ?`
      )
      .run(
        enabled,
        automationPermitted,
        accessMethod,
        permissionsStatus,
        lookbackDays,
        verificationOutcome,
        lastVerifiedAt,
        connectionState,
        sourceId
      );

    this.logAudit(
      actorUid,
      'source_config_updated',
      sourceId,
      `enabled=${enabled === 1}, automationPermitted=${automationPermitted === 1}, lookbackDays=${lookbackDays}`
    );

    return this.getSourceAdapter(sourceId);
  }

  /**
   * Simulates or runs a scheduled Asia/Kolkata source check with lock guard,
   * bounded retries, overlapping lookback window, and strict P08.25 rule:
   * a failed/partial check never sets connectionState to 'checked_no_new'.
   */
  runScheduledSourceCheck(
    sourceId: string,
    actorUid: string,
    mode: 'normal' | 'simulate_failure' | 'simulate_no_new' = 'normal'
  ):
    | { ok: true; adapter: SourceAdapterRecord; lookbackStartIso: string; runDateIso: string; attempts: number }
    | { ok: false; httpStatus: number; code: string; message: string; adapter?: SourceAdapterRecord } {
    const adapter = this.getSourceAdapter(sourceId);
    if (!adapter) {
      return { ok: false, httpStatus: 404, code: 'SOURCE_NOT_FOUND', message: 'Court source adapter not found.' };
    }
    if (!adapter.enabled) {
      return {
        ok: false,
        httpStatus: 409,
        code: 'SOURCE_DISABLED',
        message: 'This court source is disabled and remains in Link / Manual mode.',
        adapter,
      };
    }

    const now = new Date().toISOString();
    const existingLock = this.db
      .prepare('SELECT * FROM source_run_locks WHERE source_id = ?')
      .get(sourceId) as { locked_at: string } | undefined;
    if (existingLock) {
      return {
        ok: false,
        httpStatus: 409,
        code: 'CHECK_IN_PROGRESS',
        message: 'A check for this source is already locked/running.',
        adapter,
      };
    }

    this.db
      .prepare('INSERT INTO source_run_locks (source_id, locked_at, locked_by) VALUES (?, ?, ?)')
      .run(sourceId, now, actorUid);

    try {
      const runDateIso = getAsiaKolkataDateIso();
      const lookbackStartIso = subtractDaysIso(runDateIso, adapter.lookbackDays);

      if (mode === 'simulate_failure') {
        const failureEntry: SourceFailureEntry = {
          timestamp: now,
          attemptCount: 3,
          code: 'UPSTREAM_SOURCE_UNAVAILABLE',
          message:
            'Official source check failed after 3 bounded retries; existing records retained and never reported as "no judgments issued".',
        };
        const nextHistory = [failureEntry, ...adapter.failureHistory].slice(0, 10);
        this.db
          .prepare(
            `UPDATE source_adapters
             SET connection_state = 'unavailable',
                 last_check_attempt_at = ?,
                 last_health_alert = ?,
                 failure_history_json = ?
             WHERE id = ?`
          )
          .run(now, failureEntry.message, JSON.stringify(nextHistory), sourceId);

        this.logAudit(actorUid, 'source_check_failed', sourceId, failureEntry.message);
        const updated = this.getSourceAdapter(sourceId)!;
        return {
          ok: false,
          httpStatus: 502,
          code: 'SOURCE_CHECK_FAILED',
          message: failureEntry.message,
          adapter: updated,
        };
      }

      if (!adapter.automationPermitted && mode === 'normal') {
        const msg =
          'Automated feed fetching is disabled pending official court permission/interface. Use manual URL/manifest import or run a synthetic test mode.';
        this.db
          .prepare(
            `UPDATE source_adapters
             SET last_check_attempt_at = ?, last_health_alert = ?
             WHERE id = ?`
          )
          .run(now, msg, sourceId);
        return {
          ok: false,
          httpStatus: 403,
          code: 'AUTOMATION_NOT_PERMITTED',
          message: msg,
          adapter: this.getSourceAdapter(sourceId)!,
        };
      }

      const awaitingCount = this.countRecords(sourceId, 'awaiting_review');
      const publishedCount = this.countRecords(sourceId, 'published') + this.countRecords(sourceId, 'corrected');
      const nextState: ConnectionPublicState =
        mode === 'simulate_no_new'
          ? 'checked_no_new'
          : awaitingCount > 0
            ? 'awaiting_review'
            : publishedCount > 0
              ? 'published'
              : 'checked_no_new';

      this.db
        .prepare(
          `UPDATE source_adapters
           SET connection_state = ?,
               cursor_date = ?,
               last_check_attempt_at = ?,
               last_successful_check_at = ?,
               last_health_alert = NULL
           WHERE id = ?`
        )
        .run(nextState, runDateIso, now, now, sourceId);

      this.logAudit(
        actorUid,
        'source_check_succeeded',
        sourceId,
        `Asia/Kolkata window ${lookbackStartIso}..${runDateIso}, state=${nextState}`
      );

      return {
        ok: true,
        adapter: this.getSourceAdapter(sourceId)!,
        lookbackStartIso,
        runDateIso,
        attempts: 1,
      };
    } finally {
      this.db.prepare('DELETE FROM source_run_locks WHERE source_id = ?').run(sourceId);
    }
  }

  private countRecords(sourceId: string, stage: IntakeWorkflowStage): number {
    const row = this.db
      .prepare('SELECT COUNT(*) AS total FROM daily_records WHERE source_id = ? AND stage = ?')
      .get(sourceId, stage) as { total: number };
    return Number(row.total);
  }

  importRecord(
    input: ImportCandidateInput,
    actorUid: string,
    dryRun = false
  ):
    | {
        ok: true;
        dryRun: boolean;
        outcome: 'created' | 'deduplicated' | 'updated_revision';
        record?: DailyJudgmentRecord;
        validationSummary: string;
      }
    | { ok: false; httpStatus: number; code: string; message: string } {
    const adapter = this.getSourceAdapter(input.sourceId);
    if (!adapter) {
      return { ok: false, httpStatus: 400, code: 'INVALID_SOURCE', message: 'Unknown sourceId.' };
    }

    if (!isPermittedOfficialUrl(input.sourceUrl)) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'UNOFFICIAL_SOURCE_URL',
        message: 'Source URL must use HTTPS on an official court or statutory domain (sci.gov.in, highcourtchd.gov.in, indiacode.nic.in, egazette.gov.in).',
      };
    }

    if (!input.caseName?.trim() || !input.primaryCaseNumber?.trim() || !/^\d{4}-\d{2}-\d{2}$/.test(input.decisionDateIso || '')) {
      return {
        ok: false,
        httpStatus: 400,
        code: 'INVALID_METADATA',
        message: 'Case title, primary case number, and YYYY-MM-DD decisionDateIso are required.',
      };
    }

    const now = new Date().toISOString();
    const canonicalIdentity = (
      input.canonicalIdentity?.trim() ||
      `${input.sourceId}:${(input.neutralCitation || input.primaryCaseNumber).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    ).slice(0, 120);

    const sourceItemId = (input.sourceItemId?.trim() || canonicalIdentity).slice(0, 120);
    const originalSha =
      input.originalSha256?.trim() ||
      sha256Hex(`${input.sourceUrl.trim()}|${input.caseName.trim()}|${input.decisionDateIso}`);

    const punjabTopic = input.punjabTopic?.trim() || 'Court Procedure & Registry Practice';
    const translations = input.translations ?? {};
    const affectedLessons = Array.isArray(input.affectedLessonSlugs) ? input.affectedLessonSlugs : [];
    const linkedCases: LinkedCaseEntry[] =
      Array.isArray(input.linkedCases) && input.linkedCases.length > 0
        ? input.linkedCases
        : [
            {
              caseNumber: input.primaryCaseNumber.trim(),
              caseTitle: input.caseName.trim(),
              relation: 'primary',
            },
          ];

    const newRevisionHash = computeRevisionHash({
      caseName: input.caseName.trim(),
      neutralCitation: input.neutralCitation?.trim() || 'Pending Neutral Citation',
      primaryCaseNumber: input.primaryCaseNumber.trim(),
      bench: input.bench?.trim() || 'Bench to be confirmed',
      subject: input.subject?.trim() || input.issue.trim(),
      issue: input.issue.trim(),
      holding: input.holding.trim(),
      pinpoint: input.pinpoint.trim(),
      practicalEffect: input.practicalEffect.trim(),
      punjabTopic,
      sourceSha256: originalSha,
      translations,
      affectedLessonSlugs: affectedLessons,
    });

    const existingRow = this.db
      .prepare('SELECT * FROM daily_records WHERE canonical_identity = ?')
      .get(canonicalIdentity) as Record<string, unknown> | undefined;

    if (existingRow) {
      const existing = this.mapRecord(existingRow);
      if (existing.originalSha256 === originalSha && existing.currentRevisionHash === newRevisionHash) {
        if (dryRun) {
          return {
            ok: true,
            dryRun: true,
            outcome: 'deduplicated',
            record: existing,
            validationSummary: `Dry run verified duplicate of ${existing.id} (SHA-256 unchanged; no duplicate row will be created).`,
          };
        }

        this.db
          .prepare(
            'UPDATE daily_records SET last_check_attempt_at = ?, last_successful_check_at = ? WHERE id = ?'
          )
          .run(now, now, existing.id);
        this.logAudit(actorUid, 'intake_deduplicated', existing.id, `Canonical identity ${canonicalIdentity} unchanged.`);
        return {
          ok: true,
          dryRun: false,
          outcome: 'deduplicated',
          record: this.getRecordById(existing.id, true)!,
          validationSummary: `Deduplicated repeat import for ${existing.id}.`,
        };
      }

      const nextVersion = existing.currentVersion + 1;
      if (dryRun) {
        return {
          ok: true,
          dryRun: true,
          outcome: 'updated_revision',
          record: existing,
          validationSummary: `Dry run detected changed PDF/content hash for ${existing.id}; will queue revision v${nextVersion} for qualified review without erasing v${existing.currentVersion}.`,
        };
      }

      const redactionStatus = input.redactionStatus ?? existing.redactionStatus;
      this.db
        .prepare(
          `UPDATE daily_records
           SET case_name = ?, neutral_citation = ?, primary_case_number = ?, linked_cases_json = ?,
               bench = ?, subject = ?, issue = ?, holding = ?, pinpoint = ?, practical_effect = ?,
               punjab_topic = ?, translations_json = ?, affected_lesson_slugs_json = ?,
               source_url = ?, original_sha256 = ?, record_type = ?,
               decision_date_iso = ?, source_posting_date_iso = ?,
               gazette_publication_date_iso = ?, commencement_date_iso = ?, effective_date_iso = ?,
               redaction_status = ?, stage = 'awaiting_review', current_version = ?,
               current_revision_hash = ?, reviewed_revision_hash = NULL, reviewed_by_uid = NULL,
               reviewed_at = NULL, last_check_attempt_at = ?, last_successful_check_at = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(
          input.caseName.trim(),
          input.neutralCitation?.trim() || existing.neutralCitation,
          input.primaryCaseNumber.trim(),
          JSON.stringify(linkedCases),
          input.bench?.trim() || existing.bench,
          input.subject?.trim() || existing.subject,
          input.issue.trim(),
          input.holding.trim(),
          input.pinpoint.trim(),
          input.practicalEffect.trim(),
          punjabTopic,
          JSON.stringify(translations),
          JSON.stringify(affectedLessons),
          input.sourceUrl.trim(),
          originalSha,
          input.recordType ?? existing.recordType,
          input.decisionDateIso,
          input.sourcePostingDateIso ?? existing.sourcePostingDateIso,
          input.gazettePublicationDateIso ?? existing.gazettePublicationDateIso,
          input.commencementDateIso ?? existing.commencementDateIso,
          input.effectiveDateIso ?? existing.effectiveDateIso,
          redactionStatus,
          nextVersion,
          newRevisionHash,
          now,
          now,
          now,
          existing.id
        );

      this.db
        .prepare(
          `INSERT INTO daily_revisions (
            record_id, version, revision_hash, source_sha256, case_name, neutral_citation,
            primary_case_number, bench, subject, issue, holding, pinpoint, practical_effect,
            punjab_topic, translations_json, affected_lesson_slugs_json, change_note,
            edited_by_uid, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          existing.id,
          nextVersion,
          newRevisionHash,
          originalSha,
          input.caseName.trim(),
          input.neutralCitation?.trim() || existing.neutralCitation,
          input.primaryCaseNumber.trim(),
          input.bench?.trim() || existing.bench,
          input.subject?.trim() || existing.subject,
          input.issue.trim(),
          input.holding.trim(),
          input.pinpoint.trim(),
          input.practicalEffect.trim(),
          punjabTopic,
          JSON.stringify(translations),
          JSON.stringify(affectedLessons),
          `Replacement / updated official PDF or metadata queued as v${nextVersion}`,
          actorUid,
          now
        );

      this.logAudit(actorUid, 'revision_queued', existing.id, `Queued v${nextVersion} for exact-revision review.`);
      return {
        ok: true,
        dryRun: false,
        outcome: 'updated_revision',
        record: this.getRecordById(existing.id, true)!,
        validationSummary: `Queued revision v${nextVersion} for exact-revision review.`,
      };
    }

    const newId = canonicalIdentity.replace(/[^a-z0-9-]+/g, '-').slice(0, 80);
    if (dryRun) {
      return {
        ok: true,
        dryRun: true,
        outcome: 'created',
        validationSummary: `Dry run passed for new record "${input.caseName.trim()}" (${newId}); source URL domain verified, ready for intake.`,
      };
    }

    const redactionStatus = input.redactionStatus ?? 'passed';
    const initialStage: IntakeWorkflowStage =
      redactionStatus === 'restricted_held' ? 'intake' : 'awaiting_review';

    this.db
      .prepare(
        `INSERT INTO daily_records (
          id, source_id, source_item_id, canonical_identity, court_name, record_type,
          case_name, neutral_citation, primary_case_number, linked_cases_json, bench,
          subject, issue, holding, pinpoint, practical_effect, punjab_topic,
          translations_json, affected_lesson_slugs_json, source_url, official_source_label,
          original_sha256, decision_date_iso, source_posting_date_iso, academy_publication_date_iso,
          gazette_publication_date_iso, commencement_date_iso, effective_date_iso,
          stage, redaction_status, current_version, current_revision_hash,
          reviewed_revision_hash, reviewed_by_uid, reviewed_at, published_by_uid,
          withdrawal_reason, withdrawn_at, first_seen_at, last_check_attempt_at,
          last_successful_check_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, 1, ?, NULL, NULL, NULL, NULL, NULL, NULL, ?, ?, ?, ?)`
      )
      .run(
        newId,
        adapter.id,
        sourceItemId,
        canonicalIdentity,
        adapter.courtName,
        input.recordType ?? 'judgment',
        input.caseName.trim(),
        input.neutralCitation?.trim() || 'Citation Pending',
        input.primaryCaseNumber.trim(),
        JSON.stringify(linkedCases),
        input.bench?.trim() || 'Bench Pending',
        input.subject?.trim() || input.issue.trim(),
        input.issue.trim(),
        input.holding.trim(),
        input.pinpoint.trim(),
        input.practicalEffect.trim(),
        punjabTopic,
        JSON.stringify(translations),
        JSON.stringify(affectedLessons),
        input.sourceUrl.trim(),
        input.officialSourceLabel?.trim() || `${adapter.courtName} Official Portal`,
        originalSha,
        input.decisionDateIso,
        input.sourcePostingDateIso ?? null,
        input.gazettePublicationDateIso ?? null,
        input.commencementDateIso ?? null,
        input.effectiveDateIso ?? null,
        initialStage,
        redactionStatus,
        newRevisionHash,
        now,
        now,
        now,
        now
      );

    this.db
      .prepare(
        `INSERT INTO daily_revisions (
          record_id, version, revision_hash, source_sha256, case_name, neutral_citation,
          primary_case_number, bench, subject, issue, holding, pinpoint, practical_effect,
          punjab_topic, translations_json, affected_lesson_slugs_json, change_note,
          edited_by_uid, created_at
        ) VALUES (?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        newId,
        newRevisionHash,
        originalSha,
        input.caseName.trim(),
        input.neutralCitation?.trim() || 'Citation Pending',
        input.primaryCaseNumber.trim(),
        input.bench?.trim() || 'Bench Pending',
        input.subject?.trim() || input.issue.trim(),
        input.issue.trim(),
        input.holding.trim(),
        input.pinpoint.trim(),
        input.practicalEffect.trim(),
        punjabTopic,
        JSON.stringify(translations),
        JSON.stringify(affectedLessons),
        redactionStatus === 'restricted_held'
          ? 'Held in restricted intake pending redaction clearance'
          : 'Imported into awaiting_review stage',
        actorUid,
        now
      );

    this.logAudit(
      actorUid,
      redactionStatus === 'restricted_held' ? 'restricted_intake_held' : 'intake_imported',
      newId,
      `Imported ${newId} (${input.recordType ?? 'judgment'})`
    );

    return {
      ok: true,
      dryRun: false,
      outcome: 'created',
      record: this.getRecordById(newId, true)!,
      validationSummary:
        redactionStatus === 'restricted_held'
          ? `Held ${newId} in restricted intake (excluded from public and tutor access).`
          : `Imported ${newId} into review queue.`,
    };
  }

  editRevision(
    recordId: string,
    actorUid: string,
    patch: {
      caseName?: string;
      issue?: string;
      holding?: string;
      pinpoint?: string;
      practicalEffect?: string;
      punjabTopic?: string;
      translations?: RecordTranslations;
      affectedLessonSlugs?: string[];
      changeNote?: string;
      sourceSha256?: string;
    }
  ): DailyJudgmentRecord | null {
    const existing = this.getRecordById(recordId, true);
    if (!existing) return null;

    const now = new Date().toISOString();
    const caseName = patch.caseName?.trim() || existing.caseName;
    const issue = patch.issue?.trim() || existing.issue;
    const holding = patch.holding?.trim() || existing.holding;
    const pinpoint = patch.pinpoint?.trim() || existing.pinpoint;
    const practicalEffect = patch.practicalEffect?.trim() || existing.practicalEffect;
    const punjabTopic = patch.punjabTopic?.trim() || existing.punjabTopic;
    const translations = patch.translations ?? existing.translations;
    const affectedLessonSlugs = patch.affectedLessonSlugs ?? existing.affectedLessonSlugs;
    const sourceSha = patch.sourceSha256?.trim() || existing.originalSha256;
    const nextVersion = existing.currentVersion + 1;

    const nextHash = computeRevisionHash({
      caseName,
      neutralCitation: existing.neutralCitation,
      primaryCaseNumber: existing.primaryCaseNumber,
      bench: existing.bench,
      subject: existing.subject,
      issue,
      holding,
      pinpoint,
      practicalEffect,
      punjabTopic,
      sourceSha256: sourceSha,
      translations,
      affectedLessonSlugs,
    });

    this.db
      .prepare(
        `UPDATE daily_records
         SET case_name = ?, issue = ?, holding = ?, pinpoint = ?, practical_effect = ?,
             punjab_topic = ?, translations_json = ?, affected_lesson_slugs_json = ?,
             original_sha256 = ?, stage = 'awaiting_review', current_version = ?,
             current_revision_hash = ?, reviewed_revision_hash = NULL, reviewed_by_uid = NULL,
             reviewed_at = NULL, updated_at = ?
         WHERE id = ?`
      )
      .run(
        caseName,
        issue,
        holding,
        pinpoint,
        practicalEffect,
        punjabTopic,
        JSON.stringify(translations),
        JSON.stringify(affectedLessonSlugs),
        sourceSha,
        nextVersion,
        nextHash,
        now,
        recordId
      );

    this.db
      .prepare(
        `INSERT INTO daily_revisions (
          record_id, version, revision_hash, source_sha256, case_name, neutral_citation,
          primary_case_number, bench, subject, issue, holding, pinpoint, practical_effect,
          punjab_topic, translations_json, affected_lesson_slugs_json, change_note,
          edited_by_uid, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        recordId,
        nextVersion,
        nextHash,
        sourceSha,
        caseName,
        existing.neutralCitation,
        existing.primaryCaseNumber,
        existing.bench,
        existing.subject,
        issue,
        holding,
        pinpoint,
        practicalEffect,
        punjabTopic,
        JSON.stringify(translations),
        JSON.stringify(affectedLessonSlugs),
        patch.changeNote?.trim() || `Editorial revision v${nextVersion}`,
        actorUid,
        now
      );

    this.logAudit(
      actorUid,
      'revision_edited',
      recordId,
      `Created v${nextVersion} (prior review cleared until exact hash ${nextHash.slice(0, 10)} is approved).`
    );

    return this.getRecordById(recordId, true);
  }

  reviewExactRevision(
    recordId: string,
    reviewerUid: string,
    revisionHash: string,
    decision: 'approve' | 'reject'
  ):
    | { ok: true; record: DailyJudgmentRecord }
    | { ok: false; httpStatus: number; code: string; message: string } {
    const existing = this.getRecordById(recordId, true);
    if (!existing) {
      return { ok: false, httpStatus: 404, code: 'RECORD_NOT_FOUND', message: 'Record not found.' };
    }
    if (existing.redactionStatus === 'restricted_held') {
      return {
        ok: false,
        httpStatus: 409,
        code: 'RESTRICTED_ITEM_HELD',
        message: 'Restricted/redacted items cannot be approved for public release.',
      };
    }
    if (existing.currentRevisionHash !== revisionHash) {
      return {
        ok: false,
        httpStatus: 409,
        code: 'REVISION_MISMATCH',
        message:
          'This record was edited after the review hash was generated. Refresh and review the exact latest revision.',
      };
    }

    const now = new Date().toISOString();
    if (decision === 'reject') {
      this.db
        .prepare(
          `UPDATE daily_records
           SET stage = 'intake', reviewed_revision_hash = NULL, reviewed_by_uid = NULL, reviewed_at = NULL, updated_at = ?
           WHERE id = ?`
        )
        .run(now, recordId);
      this.logAudit(reviewerUid, 'revision_rejected', recordId, `Rejected revision v${existing.currentVersion}`);
    } else {
      this.db
        .prepare(
          `UPDATE daily_records
           SET stage = 'approved', reviewed_revision_hash = ?, reviewed_by_uid = ?, reviewed_at = ?, updated_at = ?
           WHERE id = ?`
        )
        .run(revisionHash, reviewerUid, now, now, recordId);
      this.logAudit(
        reviewerUid,
        'revision_approved',
        recordId,
        `Approved exact revision v${existing.currentVersion} (${revisionHash.slice(0, 10)})`
      );
    }

    return { ok: true, record: this.getRecordById(recordId, true)! };
  }

  publishApprovedRevision(
    recordId: string,
    ownerUid: string,
    mode: 'publish' | 'correct' = 'publish'
  ):
    | { ok: true; record: DailyJudgmentRecord; alertCount: number }
    | { ok: false; httpStatus: number; code: string; message: string } {
    const existing = this.getRecordById(recordId, true);
    if (!existing) {
      return { ok: false, httpStatus: 404, code: 'RECORD_NOT_FOUND', message: 'Record not found.' };
    }
    if (existing.redactionStatus === 'restricted_held') {
      return {
        ok: false,
        httpStatus: 409,
        code: 'RESTRICTED_ITEM_HELD',
        message: 'Restricted item cannot be published.',
      };
    }
    if (existing.reviewedRevisionHash !== existing.currentRevisionHash) {
      return {
        ok: false,
        httpStatus: 409,
        code: 'EXACT_REVISION_REVIEW_REQUIRED',
        message:
          'Publish blocked: qualified review of the exact current revision is required before publication.',
      };
    }

    const now = new Date().toISOString();
    const pubDateIso = existing.academyPublicationDateIso || getAsiaKolkataDateIso();
    const targetStage: IntakeWorkflowStage = mode === 'correct' ? 'corrected' : 'published';

    this.db
      .prepare(
        `UPDATE daily_records
         SET stage = ?, academy_publication_date_iso = ?, published_by_uid = ?,
             withdrawal_reason = NULL, withdrawn_at = NULL, updated_at = ?
         WHERE id = ?`
      )
      .run(targetStage, pubDateIso, ownerUid, now, recordId);

    this.db
      .prepare(
        `UPDATE source_adapters
         SET connection_state = 'published'
         WHERE id = ? AND enabled = 1`
      )
      .run(existing.sourceId);

    const consentRow = this.db
      .prepare(
        `SELECT COUNT(*) AS total FROM reader_alert_consents
         WHERE active = 1 AND (court_scope = 'all' OR court_scope = ?)`
      )
      .get(existing.sourceId) as { total: number };
    const recipientCount = Number(consentRow.total);

    if (recipientCount > 0) {
      this.db
        .prepare(
          `INSERT INTO alert_dispatch_log (record_id, event_type, recipient_count, summary, dispatched_at)
           VALUES (?, ?, ?, ?, ?)`
        )
        .run(
          recordId,
          mode === 'correct' ? 'corrected' : 'published',
          recipientCount,
          `${mode === 'correct' ? 'Correction notice' : 'New publication'}: ${existing.caseName} (${existing.neutralCitation})`,
          now
        );
    }

    this.logAudit(
      ownerUid,
      mode === 'correct' ? 'record_corrected_published' : 'record_published',
      recordId,
      `Published v${existing.currentVersion}; consented alert queue=${recipientCount}`
    );

    return {
      ok: true,
      record: this.getRecordById(recordId, true)!,
      alertCount: recipientCount,
    };
  }

  withdrawRecord(recordId: string, ownerUid: string, reason: string): DailyJudgmentRecord | null {
    const existing = this.getRecordById(recordId, true);
    if (!existing) return null;

    const now = new Date().toISOString();
    const cleanReason =
      reason.trim() || 'Withdrawn by Owner pending official verification or court correction.';

    this.db
      .prepare(
        `UPDATE daily_records
         SET stage = 'withdrawn', withdrawal_reason = ?, withdrawn_at = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(cleanReason, now, now, recordId);

    const consentRow = this.db
      .prepare(
        `SELECT COUNT(*) AS total FROM reader_alert_consents
         WHERE active = 1 AND (court_scope = 'all' OR court_scope = ?)`
      )
      .get(existing.sourceId) as { total: number };
    const recipientCount = Number(consentRow.total);
    if (recipientCount > 0) {
      this.db
        .prepare(
          `INSERT INTO alert_dispatch_log (record_id, event_type, recipient_count, summary, dispatched_at)
           VALUES (?, 'withdrawn', ?, ?, ?)`
        )
        .run(
          recordId,
          recipientCount,
          `Urgent withdrawal notice: ${existing.caseName} (${existing.neutralCitation}) removed pending review.`,
          now
        );
    }

    this.logAudit(ownerUid, 'record_withdrawn', recordId, cleanReason);
    return this.getRecordById(recordId, true);
  }

  getRecordById(id: string, includeRevisions = false): DailyJudgmentRecord | null {
    const row = this.db
      .prepare('SELECT * FROM daily_records WHERE id = ?')
      .get(id) as Record<string, unknown> | undefined;
    return row ? this.mapRecord(row, includeRevisions) : null;
  }

  listOwnerRecords(): DailyJudgmentRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM daily_records ORDER BY decision_date_iso DESC, updated_at DESC')
      .all() as Record<string, unknown>[];
    return rows.map((row) => this.mapRecord(row, true));
  }

  queryPublishedRecords(filters?: {
    sourceId?: string;
    from?: string;
    to?: string;
    subject?: string;
    citation?: string;
    caseNo?: string;
    recordType?: string;
    sort?: 'newest' | 'oldest';
    q?: string;
    limit?: number;
    offset?: number;
  }): { items: DailyJudgmentRecord[]; totalCount: number } {
    const allRows = this.db
      .prepare(
        `SELECT * FROM daily_records
         WHERE stage IN ('published', 'corrected')
           AND redaction_status != 'restricted_held'
         ORDER BY decision_date_iso DESC, academy_publication_date_iso DESC`
      )
      .all() as Record<string, unknown>[];

    let mapped = allRows.map((row) => this.mapRecord(row, false));

    if (filters?.sourceId && filters.sourceId !== 'all') {
      mapped = mapped.filter((r) => r.sourceId === filters.sourceId);
    }
    if (filters?.from) {
      mapped = mapped.filter((r) => r.decisionDateIso >= filters.from!);
    }
    if (filters?.to) {
      mapped = mapped.filter((r) => r.decisionDateIso <= filters.to!);
    }
    if (filters?.recordType && filters.recordType !== 'all') {
      mapped = mapped.filter((r) => r.recordType === filters.recordType);
    }
    if (filters?.subject?.trim()) {
      const s = filters.subject.trim().toLowerCase();
      mapped = mapped.filter(
        (r) =>
          r.subject.toLowerCase().includes(s) ||
          r.punjabTopic.toLowerCase().includes(s) ||
          r.practicalEffect.toLowerCase().includes(s)
      );
    }
    if (filters?.citation?.trim()) {
      const c = filters.citation.trim().toLowerCase();
      mapped = mapped.filter((r) => r.neutralCitation.toLowerCase().includes(c));
    }
    if (filters?.caseNo?.trim()) {
      const cn = filters.caseNo.trim().toLowerCase();
      mapped = mapped.filter(
        (r) =>
          r.primaryCaseNumber.toLowerCase().includes(cn) ||
          r.linkedCases.some((lc) => lc.caseNumber.toLowerCase().includes(cn))
      );
    }
    if (filters?.q?.trim()) {
      const terms = filters.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
      mapped = mapped.filter((r) => {
        const hay = [
          r.caseName,
          r.courtName,
          r.neutralCitation,
          r.primaryCaseNumber,
          r.bench,
          r.subject,
          r.issue,
          r.holding,
          r.punjabTopic,
          ...r.linkedCases.map((l) => `${l.caseNumber} ${l.caseTitle}`),
        ]
          .join(' ')
          .toLowerCase();
        return terms.every((t) => hay.includes(t));
      });
    }

    if (filters?.sort === 'oldest') {
      mapped.sort((a, b) => a.decisionDateIso.localeCompare(b.decisionDateIso));
    } else {
      mapped.sort((a, b) => b.decisionDateIso.localeCompare(a.decisionDateIso));
    }

    const totalCount = mapped.length;
    const offset = Math.max(0, filters?.offset ?? 0);
    const limit = Math.min(50, Math.max(1, filters?.limit ?? 20));

    return {
      items: mapped.slice(offset, offset + limit),
      totalCount,
    };
  }

  /**
   * Reconciles offline saved public revisions against current published server state.
   * Any record that was withdrawn, restricted, or removed is returned in `revokedIds`
   * so offline devices revoke withdrawn copies on reconnect.
   */
  syncOfflineRevisions(clientItems: SyncManifestItem[]): {
    serverTime: string;
    updated: DailyJudgmentRecord[];
    revokedIds: string[];
    unchangedIds: string[];
  } {
    const serverTime = new Date().toISOString();
    const updated: DailyJudgmentRecord[] = [];
    const revokedIds: string[] = [];
    const unchangedIds: string[] = [];

    for (const item of clientItems.slice(0, 100)) {
      if (!item || typeof item.id !== 'string') continue;
      const rec = this.getRecordById(item.id, false);
      const isPublicEligible =
        rec &&
        (rec.stage === 'published' || rec.stage === 'corrected') &&
        rec.redactionStatus !== 'restricted_held';

      if (!isPublicEligible) {
        revokedIds.push(item.id);
        continue;
      }

      if (
        rec.currentVersion === item.version &&
        rec.currentRevisionHash === item.revisionHash
      ) {
        unchangedIds.push(item.id);
      } else {
        updated.push(rec);
      }
    }

    return { serverTime, updated, revokedIds, unchangedIds };
  }

  setAlertConsent(
    uid: string,
    email: string | null,
    courtScope: 'all' | 'sci-daily' | 'phhc-daily',
    active: boolean
  ): AlertConsentRecord {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO reader_alert_consents (uid, email, court_scope, consented_at, active)
         VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(uid) DO UPDATE SET
           email = excluded.email,
           court_scope = excluded.court_scope,
           consented_at = excluded.consented_at,
           active = excluded.active`
      )
      .run(uid, email, courtScope, now, active ? 1 : 0);
    return this.getAlertConsent(uid)!;
  }

  getAlertConsent(uid: string): AlertConsentRecord | null {
    const row = this.db
      .prepare('SELECT * FROM reader_alert_consents WHERE uid = ?')
      .get(uid) as Record<string, unknown> | undefined;
    if (!row) return null;
    return {
      uid: String(row.uid),
      email: typeof row.email === 'string' ? row.email : null,
      courtScope: String(row.court_scope) as 'all' | 'sci-daily' | 'phhc-daily',
      consentedAt: String(row.consented_at),
      active: Number(row.active) === 1,
    };
  }

  listAlertDispatchLog(limit = 20): AlertDispatchLogEntry[] {
    const rows = this.db
      .prepare('SELECT * FROM alert_dispatch_log ORDER BY id DESC LIMIT ?')
      .all(limit) as Record<string, unknown>[];
    return rows.map((row) => ({
      id: Number(row.id),
      recordId: String(row.record_id),
      eventType: String(row.event_type) as 'published' | 'corrected' | 'withdrawn',
      recipientCount: Number(row.recipient_count),
      summary: String(row.summary),
      dispatchedAt: String(row.dispatched_at),
    }));
  }

  listLearnerNotes(uid: string, limit = 25): LearnerNoteRecord[] {
    const rows = this.db
      .prepare('SELECT * FROM learner_notes WHERE uid = ? ORDER BY updated_at DESC LIMIT ?')
      .all(uid, Math.min(100, limit)) as Record<string, unknown>[];
    return rows.map((row) => ({
      id: String(row.id),
      uid: String(row.uid),
      targetType: String(row.target_type) as 'judgment' | 'lesson' | 'pilot',
      targetId: String(row.target_id),
      title: String(row.title),
      body: String(row.body),
      updatedAt: String(row.updated_at),
    }));
  }

  upsertLearnerNote(
    uid: string,
    input: {
      id?: string;
      targetType: 'judgment' | 'lesson' | 'pilot';
      targetId: string;
      title: string;
      body: string;
    }
  ): LearnerNoteRecord {
    const now = new Date().toISOString();
    const noteId = input.id?.trim() || `note_${crypto.randomUUID().slice(0, 12)}`;

    const existing = this.db
      .prepare('SELECT uid FROM learner_notes WHERE id = ?')
      .get(noteId) as { uid: string } | undefined;
    if (existing && existing.uid !== uid) {
      throw new Error('Cross-user note access denied.');
    }

    this.db
      .prepare(
        `INSERT INTO learner_notes (id, uid, target_type, target_id, title, body, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           target_type = excluded.target_type,
           target_id = excluded.target_id,
           title = excluded.title,
           body = excluded.body,
           updated_at = excluded.updated_at`
      )
      .run(
        noteId,
        uid,
        input.targetType,
        input.targetId.slice(0, 120),
        input.title.trim().slice(0, 140),
        input.body.trim().slice(0, 4000),
        now
      );

    return this.db
      .prepare('SELECT * FROM learner_notes WHERE id = ?')
      .get(noteId) as unknown as LearnerNoteRecord;
  }

  deleteLearnerNote(uid: string, noteId: string): boolean {
    const res = this.db
      .prepare('DELETE FROM learner_notes WHERE id = ? AND uid = ?')
      .run(noteId, uid);
    return Number(res.changes) > 0;
  }

  saveFeedback(
    uid: string,
    input: { surface: string; rating: number; helpful: boolean; comment: string }
  ): FeedbackEntryRecord {
    const now = new Date().toISOString();
    const id = `fb_${crypto.randomUUID().slice(0, 12)}`;
    const rating = Math.min(5, Math.max(1, Math.round(input.rating)));
    this.db
      .prepare(
        `INSERT INTO feedback_entries (id, uid, surface, rating, helpful, comment, consent_recorded_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        uid,
        input.surface.slice(0, 80),
        rating,
        input.helpful ? 1 : 0,
        input.comment.trim().slice(0, 1000),
        now
      );
    return {
      id,
      uid,
      surface: input.surface.slice(0, 80),
      rating,
      helpful: input.helpful,
      comment: input.comment.trim().slice(0, 1000),
      consentRecordedAt: now,
    };
  }

  getPlatformControls(): PlatformControlsState {
    const row = this.db
      .prepare("SELECT config_json FROM platform_controls WHERE id = 'default'")
      .get() as { config_json: string } | undefined;
    if (!row) return DEFAULT_CONTROLS;
    try {
      return { ...DEFAULT_CONTROLS, ...(JSON.parse(row.config_json) as Partial<PlatformControlsState>) };
    } catch {
      return DEFAULT_CONTROLS;
    }
  }

  updatePlatformControls(
    actorUid: string,
    patch: Partial<PlatformControlsState>
  ): PlatformControlsState {
    const current = this.getPlatformControls();
    const next: PlatformControlsState = {
      ...current,
      ...patch,
      ownerDecisions: patch.ownerDecisions
        ? {
            ...current.ownerDecisions,
            ...patch.ownerDecisions,
            updatedAt: new Date().toISOString(),
            updatedByUid: actorUid,
          }
        : current.ownerDecisions,
    };
    this.db
      .prepare('UPDATE platform_controls SET config_json = ?, updated_at = ? WHERE id = ?')
      .run(JSON.stringify(next), new Date().toISOString(), 'default');
    this.logAudit(actorUid, 'platform_controls_updated', 'default', JSON.stringify(patch));
    return next;
  }

  exportUserData(uid: string): Record<string, unknown> {
    const notes = this.listLearnerNotes(uid, 100);
    const alertConsent = this.getAlertConsent(uid);
    const feedback = this.db
      .prepare('SELECT id, surface, rating, helpful, comment, consent_recorded_at FROM feedback_entries WHERE uid = ?')
      .all(uid);

    let courseAccess: unknown[] = [];
    let orders: unknown[] = [];
    try {
      courseAccess = this.db
        .prepare('SELECT course_id, order_id, payment_id, amount_paise, currency, mode, granted_at FROM course_access WHERE uid = ?')
        .all(uid);
      orders = this.db
        .prepare('SELECT order_id, course_id, amount_paise, currency, status, created_at FROM checkout_orders WHERE uid = ?')
        .all(uid);
    } catch {
      // Tables may not exist in isolated test stores
    }

    return {
      exportedAt: new Date().toISOString(),
      uid,
      alertConsent,
      notes,
      feedback,
      courseAccess,
      testOrders: orders,
    };
  }

  deleteUserData(uid: string, actorUid: string): { deletedNotes: number; deletedFeedback: number; deletedConsent: number } {
    const notesRes = this.db.prepare('DELETE FROM learner_notes WHERE uid = ?').run(uid);
    const fbRes = this.db.prepare('DELETE FROM feedback_entries WHERE uid = ?').run(uid);
    const alertRes = this.db.prepare('DELETE FROM reader_alert_consents WHERE uid = ?').run(uid);
    this.logAudit(
      actorUid,
      'user_account_data_erased',
      uid,
      `Removed notes=${notesRes.changes}, feedback=${fbRes.changes}, alerts=${alertRes.changes}`
    );
    return {
      deletedNotes: Number(notesRes.changes),
      deletedFeedback: Number(fbRes.changes),
      deletedConsent: Number(alertRes.changes),
    };
  }

  close(): void {
    this.db.close();
  }
}

let sharedPlatformStore: PlatformStore | null = null;

export function getSharedPlatformStore(): PlatformStore {
  if (!sharedPlatformStore) {
    sharedPlatformStore = new PlatformStore();
  }
  return sharedPlatformStore;
}
