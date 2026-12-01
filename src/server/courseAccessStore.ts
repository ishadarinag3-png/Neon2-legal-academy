import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

export interface StoredCheckoutOrder {
  orderId: string;
  uid: string;
  email: string | null;
  courseId: string;
  amountPaise: number;
  currency: 'INR';
  status: 'created' | 'paid' | 'failed';
  paymentId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface StoredCourseAccess {
  id: number;
  uid: string;
  email: string | null;
  courseId: string;
  orderId: string;
  paymentId: string;
  amountPaise: number;
  amountInr: number;
  currency: 'INR';
  provider: 'razorpay';
  mode: 'test';
  grantedAt: string;
}

export type GrantAccessOutcome =
  | {
      ok: true;
      createdNewRecord: boolean;
      access: StoredCourseAccess;
    }
  | {
      ok: false;
      code: 'PAYMENT_ALREADY_CLAIMED';
      message: string;
    };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_DB_PATH =
  process.env.COURSE_ACCESS_DB_PATH?.trim() ||
  path.resolve(__dirname, '../../.data/course-access.sqlite');

function mapOrderRow(row: Record<string, unknown>): StoredCheckoutOrder {
  return {
    orderId: String(row.order_id),
    uid: String(row.uid),
    email: typeof row.email === 'string' ? row.email : null,
    courseId: String(row.course_id),
    amountPaise: Number(row.amount_paise),
    currency: 'INR',
    status: row.status === 'paid' || row.status === 'failed' ? row.status : 'created',
    paymentId: typeof row.payment_id === 'string' ? row.payment_id : null,
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapAccessRow(row: Record<string, unknown>): StoredCourseAccess {
  const amountPaise = Number(row.amount_paise);
  return {
    id: Number(row.id),
    uid: String(row.uid),
    email: typeof row.email === 'string' ? row.email : null,
    courseId: String(row.course_id),
    orderId: String(row.order_id),
    paymentId: String(row.payment_id),
    amountPaise,
    amountInr: Math.round(amountPaise / 100),
    currency: 'INR',
    provider: 'razorpay',
    mode: 'test',
    grantedAt: String(row.granted_at),
  };
}

export class CourseAccessStore {
  private readonly db: DatabaseSync;

  constructor(dbPath: string = DEFAULT_DB_PATH) {
    if (dbPath !== ':memory:') {
      fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    }
    this.db = new DatabaseSync(dbPath);
    this.db.exec('PRAGMA journal_mode = WAL;');
    this.db.exec('PRAGMA foreign_keys = ON;');
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS checkout_orders (
        order_id TEXT PRIMARY KEY,
        uid TEXT NOT NULL,
        email TEXT,
        course_id TEXT NOT NULL,
        amount_paise INTEGER NOT NULL,
        currency TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'created',
        payment_id TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE INDEX IF NOT EXISTS idx_checkout_orders_uid_course
        ON checkout_orders (uid, course_id);

      CREATE TABLE IF NOT EXISTS course_access (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        uid TEXT NOT NULL,
        email TEXT,
        course_id TEXT NOT NULL,
        order_id TEXT NOT NULL,
        payment_id TEXT NOT NULL UNIQUE,
        amount_paise INTEGER NOT NULL,
        currency TEXT NOT NULL,
        provider TEXT NOT NULL DEFAULT 'razorpay',
        mode TEXT NOT NULL DEFAULT 'test',
        granted_at TEXT NOT NULL,
        UNIQUE (uid, course_id)
      );

      CREATE INDEX IF NOT EXISTS idx_course_access_uid
        ON course_access (uid);
    `);
  }

  saveOrder(input: {
    orderId: string;
    uid: string;
    email: string | null;
    courseId: string;
    amountPaise: number;
    currency: 'INR';
  }): StoredCheckoutOrder {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `INSERT INTO checkout_orders (
          order_id, uid, email, course_id, amount_paise, currency, status, payment_id, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'created', NULL, ?, ?)`
      )
      .run(
        input.orderId,
        input.uid,
        input.email,
        input.courseId,
        input.amountPaise,
        input.currency,
        now,
        now
      );

    return {
      orderId: input.orderId,
      uid: input.uid,
      email: input.email,
      courseId: input.courseId,
      amountPaise: input.amountPaise,
      currency: input.currency,
      status: 'created',
      paymentId: null,
      createdAt: now,
      updatedAt: now,
    };
  }

  getOrder(orderId: string): StoredCheckoutOrder | null {
    const row = this.db
      .prepare('SELECT * FROM checkout_orders WHERE order_id = ?')
      .get(orderId) as Record<string, unknown> | undefined;
    return row ? mapOrderRow(row) : null;
  }

  markOrderFailed(orderId: string, paymentId: string | null): void {
    const now = new Date().toISOString();
    this.db
      .prepare(
        `UPDATE checkout_orders
         SET status = CASE WHEN status = 'paid' THEN 'paid' ELSE 'failed' END,
             payment_id = COALESCE(payment_id, ?),
             updated_at = ?
         WHERE order_id = ?`
      )
      .run(paymentId, now, orderId);
  }

  getCourseAccess(uid: string, courseId: string): StoredCourseAccess | null {
    const row = this.db
      .prepare('SELECT * FROM course_access WHERE uid = ? AND course_id = ?')
      .get(uid, courseId) as Record<string, unknown> | undefined;
    return row ? mapAccessRow(row) : null;
  }

  countAccessRecords(courseId?: string): number {
    if (courseId) {
      const row = this.db
        .prepare('SELECT COUNT(*) AS total FROM course_access WHERE course_id = ?')
        .get(courseId) as { total: number };
      return Number(row.total);
    }
    const row = this.db
      .prepare('SELECT COUNT(*) AS total FROM course_access')
      .get() as { total: number };
    return Number(row.total);
  }

  /**
   * Idempotently grants course access inside an immediate SQLite transaction.
   * Processing the exact same verified payment twice creates only one access record.
   */
  grantAccessIdempotently(input: {
    uid: string;
    email: string | null;
    courseId: string;
    orderId: string;
    paymentId: string;
    amountPaise: number;
    currency: 'INR';
  }): GrantAccessOutcome {
    const now = new Date().toISOString();
    this.db.exec('BEGIN IMMEDIATE');
    try {
      const existingByPayment = this.db
        .prepare('SELECT * FROM course_access WHERE payment_id = ?')
        .get(input.paymentId) as Record<string, unknown> | undefined;

      if (existingByPayment) {
        const mapped = mapAccessRow(existingByPayment);
        if (mapped.uid !== input.uid || mapped.courseId !== input.courseId) {
          this.db.exec('ROLLBACK');
          return {
            ok: false,
            code: 'PAYMENT_ALREADY_CLAIMED',
            message: 'This payment reference is already linked to another course access record.',
          };
        }
        this.db
          .prepare(
            `UPDATE checkout_orders
             SET status = 'paid', payment_id = ?, updated_at = ?
             WHERE order_id = ?`
          )
          .run(input.paymentId, now, input.orderId);
        this.db.exec('COMMIT');
        return {
          ok: true,
          createdNewRecord: false,
          access: mapped,
        };
      }

      const existingByLearner = this.db
        .prepare('SELECT * FROM course_access WHERE uid = ? AND course_id = ?')
        .get(input.uid, input.courseId) as Record<string, unknown> | undefined;

      if (existingByLearner) {
        const mapped = mapAccessRow(existingByLearner);
        this.db
          .prepare(
            `UPDATE checkout_orders
             SET status = 'paid', payment_id = ?, updated_at = ?
             WHERE order_id = ?`
          )
          .run(input.paymentId, now, input.orderId);
        this.db.exec('COMMIT');
        return {
          ok: true,
          createdNewRecord: false,
          access: mapped,
        };
      }

      const insertResult = this.db
        .prepare(
          `INSERT INTO course_access (
            uid, email, course_id, order_id, payment_id, amount_paise, currency, provider, mode, granted_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, 'razorpay', 'test', ?)`
        )
        .run(
          input.uid,
          input.email,
          input.courseId,
          input.orderId,
          input.paymentId,
          input.amountPaise,
          input.currency,
          now
        );

      this.db
        .prepare(
          `UPDATE checkout_orders
           SET status = 'paid', payment_id = ?, updated_at = ?
           WHERE order_id = ?`
        )
        .run(input.paymentId, now, input.orderId);

      this.db.exec('COMMIT');

      return {
        ok: true,
        createdNewRecord: true,
        access: {
          id: Number(insertResult.lastInsertRowid),
          uid: input.uid,
          email: input.email,
          courseId: input.courseId,
          orderId: input.orderId,
          paymentId: input.paymentId,
          amountPaise: input.amountPaise,
          amountInr: Math.round(input.amountPaise / 100),
          currency: input.currency,
          provider: 'razorpay',
          mode: 'test',
          grantedAt: now,
        },
      };
    } catch (error) {
      try {
        this.db.exec('ROLLBACK');
      } catch {
        // Ignore rollback failure if transaction is already closed
      }
      throw error;
    }
  }

  /**
   * Creates a consistent, self-contained SQLite backup file (safe while WAL mode is active).
   */
  backupToFile(destinationPath: string): void {
    const resolved = path.resolve(destinationPath);
    fs.mkdirSync(path.dirname(resolved), { recursive: true });
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    this.db.prepare('VACUUM INTO ?').run(resolved);
  }

  /**
   * Verifies SQLite database integrity.
   */
  verifyIntegrity(): boolean {
    const row = this.db.prepare('PRAGMA integrity_check').get() as
      | { integrity_check?: string }
      | undefined;
    return row?.integrity_check === 'ok';
  }

  close(): void {
    this.db.close();
  }
}

let sharedStore: CourseAccessStore | null = null;

export function getSharedCourseAccessStore(): CourseAccessStore {
  if (!sharedStore) {
    sharedStore = new CourseAccessStore();
  }
  return sharedStore;
}
