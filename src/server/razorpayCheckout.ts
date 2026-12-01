import { Buffer } from 'node:buffer';
import crypto from 'node:crypto';
import process from 'node:process';
import express, { type Request, type Response, type Router } from 'express';
import {
  getSharedCourseAccessStore,
  type CourseAccessStore,
  type StoredCourseAccess,
} from './courseAccessStore.ts';
import {
  extractBearerToken,
  verifyFirebaseIdToken,
  type VerifiedLearner,
  type VerifyIdTokenFn,
} from './firebaseAuthVerify.ts';
import { PREMIUM_PRACTICE_LESSONS } from './premiumLessonContent.ts';
import { isApprovedStagingReviewer } from './stagingAccess.ts';

export interface ServerCoursePricing {
  courseId: string;
  title: string;
  amountInr: number;
  amountPaise: number;
  currency: 'INR';
}

export const SERVER_COURSE_CATALOG: Record<string, ServerCoursePricing> = {
  'court-registry-essentials': {
    courseId: 'court-registry-essentials',
    title: 'Court Registry Essentials',
    amountInr: 1499,
    amountPaise: 149900,
    currency: 'INR',
  },
};

export interface RazorpayTestConfig {
  available: boolean;
  missingEnvVars: string[];
  liveKeyRejected: boolean;
  reason: string | null;
  keyId?: string;
  keySecret?: string;
}

export interface CheckoutStatusPayload {
  available: boolean;
  provider: 'razorpay';
  mode: 'test';
  courseId: string;
  courseTitle: string;
  amountInr: number;
  amountPaise: number;
  currency: 'INR';
  missingEnvVars: string[];
  liveKeyRejected: boolean;
  statusMessage: string;
  requiredSettings: {
    name: string;
    description: string;
  }[];
}

export interface CreatedTestOrderResult {
  ok: true;
  provider: 'razorpay';
  mode: 'test';
  keyId: string;
  orderId: string;
  courseId: string;
  courseTitle: string;
  amountInr: number;
  amountPaise: number;
  currency: 'INR';
  learnerUid: string;
  learnerEmail: string | null;
}

export interface VerifiedTestPaymentResult {
  ok: true;
  verified: true;
  status: 'succeeded';
  message: 'Test payment successful.';
  provider: 'razorpay';
  mode: 'test';
  courseId: string;
  courseTitle: string;
  orderId: string;
  paymentId: string;
  providerStatus: string;
  amountInr: number;
  amountPaise: number;
  currency: 'INR';
  createdNewAccessRecord: boolean;
  alreadyGranted: boolean;
  access: StoredCourseAccess;
}

export interface CheckoutErrorResult {
  ok: false;
  httpStatus: number;
  code:
    | 'AUTH_REQUIRED'
    | 'UNAVAILABLE'
    | 'INVALID_COURSE'
    | 'INVALID_INPUT'
    | 'ORDER_NOT_FOUND'
    | 'ORDER_OWNER_MISMATCH'
    | 'INVALID_SIGNATURE'
    | 'PAYMENT_FAILED'
    | 'PAYMENT_MISMATCH'
    | 'PAYMENT_ALREADY_CLAIMED'
    | 'PROVIDER_ERROR';
  message: string;
  missingEnvVars?: string[];
  liveKeyRejected?: boolean;
  providerStatus?: string;
}

const RAZORPAY_API_BASE = 'https://api.razorpay.com/v1';
const ORDER_ID_PATTERN = /^order_[A-Za-z0-9]{6,40}$/;
const PAYMENT_ID_PATTERN = /^pay_[A-Za-z0-9]{6,40}$/;
const SIGNATURE_HEX_PATTERN = /^[a-f0-9]{64}$/i;

const REQUIRED_SETTINGS = [
  {
    name: 'RAZORPAY_KEY_ID',
    description: 'Razorpay Test Mode Key ID (must begin with rzp_test_).',
  },
  {
    name: 'RAZORPAY_KEY_SECRET',
    description: 'Matching Razorpay Test Mode Key Secret (stored server-side only).',
  },
];

export function getRazorpayTestConfig(
  env: Record<string, string | undefined> = process.env
): RazorpayTestConfig {
  const keyId = (env.RAZORPAY_KEY_ID ?? '').trim();
  const keySecret = (env.RAZORPAY_KEY_SECRET ?? '').trim();

  const missingEnvVars: string[] = [];
  if (!keyId) missingEnvVars.push('RAZORPAY_KEY_ID');
  if (!keySecret) missingEnvVars.push('RAZORPAY_KEY_SECRET');

  if (missingEnvVars.length > 0) {
    return {
      available: false,
      missingEnvVars,
      liveKeyRejected: false,
      reason: `Missing server-side Razorpay Test Mode credentials: ${missingEnvVars.join(', ')}.`,
    };
  }

  if (!keyId.startsWith('rzp_test_')) {
    return {
      available: false,
      missingEnvVars: [],
      liveKeyRejected: true,
      reason:
        'Only Razorpay Test Mode keys (starting with rzp_test_) are permitted in Test Mode. Replace RAZORPAY_KEY_ID with a Test Mode key.',
    };
  }

  return {
    available: true,
    missingEnvVars: [],
    liveKeyRejected: false,
    reason: null,
    keyId,
    keySecret,
  };
}

export function getCheckoutStatus(
  courseId = 'court-registry-essentials',
  env: Record<string, string | undefined> = process.env
): CheckoutStatusPayload | null {
  const course = SERVER_COURSE_CATALOG[courseId];
  if (!course) return null;

  const config = getRazorpayTestConfig(env);
  return {
    available: config.available,
    provider: 'razorpay',
    mode: 'test',
    courseId: course.courseId,
    courseTitle: course.title,
    amountInr: course.amountInr,
    amountPaise: course.amountPaise,
    currency: course.currency,
    missingEnvVars: config.missingEnvVars,
    liveKeyRejected: config.liveKeyRejected,
    statusMessage: config.available
      ? 'Razorpay Test Mode is connected on the server.'
      : 'Test checkout unavailable',
    requiredSettings: REQUIRED_SETTINGS,
  };
}

export function computeRazorpaySignature(
  orderId: string,
  paymentId: string,
  keySecret: string
): string {
  return crypto
    .createHmac('sha256', keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

export function verifyRazorpaySignature(
  orderId: string,
  paymentId: string,
  providedSignature: string,
  keySecret: string
): boolean {
  if (!SIGNATURE_HEX_PATTERN.test(providedSignature)) {
    return false;
  }

  const expectedHex = computeRazorpaySignature(orderId, paymentId, keySecret);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const providedBuf = Buffer.from(providedSignature.toLowerCase(), 'hex');

  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

function buildBasicAuthHeader(keyId: string, keySecret: string): string {
  const encoded = Buffer.from(`${keyId}:${keySecret}`, 'utf8').toString('base64');
  return `Basic ${encoded}`;
}

export async function createRazorpayTestOrder(options: {
  courseId: unknown;
  learner: VerifiedLearner;
  store?: CourseAccessStore;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<CreatedTestOrderResult | CheckoutErrorResult> {
  const {
    courseId,
    learner,
    store = getSharedCourseAccessStore(),
    env = process.env,
    fetchImpl = fetch,
  } = options;

  if (typeof courseId !== 'string' || !SERVER_COURSE_CATALOG[courseId]) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_COURSE',
      message: 'Unknown course requested for test checkout.',
    };
  }

  const course = SERVER_COURSE_CATALOG[courseId];
  const config = getRazorpayTestConfig(env);

  if (!config.available || !config.keyId || !config.keySecret) {
    return {
      ok: false,
      httpStatus: 503,
      code: 'UNAVAILABLE',
      message: 'Test checkout unavailable',
      missingEnvVars: config.missingEnvVars,
      liveKeyRejected: config.liveKeyRejected,
    };
  }

  const receipt = `la_test_${course.courseId.slice(0, 12)}_${Date.now()}`.slice(0, 40);

  let providerResponse: globalThis.Response;
  try {
    providerResponse = await fetchImpl(`${RAZORPAY_API_BASE}/orders`, {
      method: 'POST',
      headers: {
        Authorization: buildBasicAuthHeader(config.keyId, config.keySecret),
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        amount: course.amountPaise,
        currency: course.currency,
        receipt,
        notes: {
          courseId: course.courseId,
          courseTitle: course.title,
          learnerUid: learner.uid,
          environment: 'test_stage_6c',
        },
      }),
    });
  } catch {
    return {
      ok: false,
      httpStatus: 502,
      code: 'PROVIDER_ERROR',
      message: 'Unable to reach Razorpay Test Mode API to create a test order.',
    };
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await providerResponse.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (!providerResponse.ok || typeof data.id !== 'string') {
    const providerErr =
      typeof data.error === 'object' &&
      data.error !== null &&
      typeof (data.error as { description?: unknown }).description === 'string'
        ? (data.error as { description: string }).description
        : 'Razorpay rejected the test order request. Verify your server-side test credentials.';
    return {
      ok: false,
      httpStatus: 502,
      code: 'PROVIDER_ERROR',
      message: providerErr,
    };
  }

  const orderId = data.id;
  const returnedAmount = typeof data.amount === 'number' ? data.amount : course.amountPaise;
  const returnedCurrency = typeof data.currency === 'string' ? data.currency : course.currency;

  if (returnedAmount !== course.amountPaise || returnedCurrency !== course.currency) {
    return {
      ok: false,
      httpStatus: 502,
      code: 'PROVIDER_ERROR',
      message: 'Provider returned an unexpected test order amount or currency.',
    };
  }

  store.saveOrder({
    orderId,
    uid: learner.uid,
    email: learner.email,
    courseId: course.courseId,
    amountPaise: course.amountPaise,
    currency: course.currency,
  });

  return {
    ok: true,
    provider: 'razorpay',
    mode: 'test',
    keyId: config.keyId,
    orderId,
    courseId: course.courseId,
    courseTitle: course.title,
    amountInr: course.amountInr,
    amountPaise: course.amountPaise,
    currency: course.currency,
    learnerUid: learner.uid,
    learnerEmail: learner.email,
  };
}

export async function verifyRazorpayTestPayment(options: {
  courseId: unknown;
  razorpayOrderId: unknown;
  razorpayPaymentId: unknown;
  razorpaySignature: unknown;
  learner: VerifiedLearner;
  store?: CourseAccessStore;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<VerifiedTestPaymentResult | CheckoutErrorResult> {
  const {
    courseId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    learner,
    store = getSharedCourseAccessStore(),
    env = process.env,
    fetchImpl = fetch,
  } = options;

  if (typeof courseId !== 'string' || !SERVER_COURSE_CATALOG[courseId]) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_COURSE',
      message: 'Unknown course requested for payment verification.',
    };
  }

  if (
    typeof razorpayOrderId !== 'string' ||
    typeof razorpayPaymentId !== 'string' ||
    typeof razorpaySignature !== 'string' ||
    !ORDER_ID_PATTERN.test(razorpayOrderId.trim()) ||
    !PAYMENT_ID_PATTERN.test(razorpayPaymentId.trim()) ||
    !SIGNATURE_HEX_PATTERN.test(razorpaySignature.trim())
  ) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_INPUT',
      message: 'Missing or malformed Razorpay payment verification fields.',
    };
  }

  const orderId = razorpayOrderId.trim();
  const paymentId = razorpayPaymentId.trim();
  const signature = razorpaySignature.trim();
  const course = SERVER_COURSE_CATALOG[courseId];
  const config = getRazorpayTestConfig(env);

  if (!config.available || !config.keyId || !config.keySecret) {
    return {
      ok: false,
      httpStatus: 503,
      code: 'UNAVAILABLE',
      message: 'Test checkout unavailable',
      missingEnvVars: config.missingEnvVars,
      liveKeyRejected: config.liveKeyRejected,
    };
  }

  // Step 1: Confirm the order exists on the server and belongs to this signed-in learner and course
  const storedOrder = store.getOrder(orderId);
  if (!storedOrder) {
    return {
      ok: false,
      httpStatus: 404,
      code: 'ORDER_NOT_FOUND',
      message:
        'This test order was not found on the server. Start a new test checkout while signed in.',
    };
  }

  if (storedOrder.uid !== learner.uid) {
    return {
      ok: false,
      httpStatus: 403,
      code: 'ORDER_OWNER_MISMATCH',
      message:
        'This test order belongs to a different Google account and cannot unlock access for this account.',
    };
  }

  if (
    storedOrder.courseId !== course.courseId ||
    storedOrder.amountPaise !== course.amountPaise ||
    storedOrder.currency !== course.currency
  ) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'PAYMENT_MISMATCH',
      message: 'Stored order details do not match the selected course or server price.',
    };
  }

  // Step 2: Verify cryptographic HMAC-SHA256 payment signature from Razorpay
  const signatureValid = verifyRazorpaySignature(orderId, paymentId, signature, config.keySecret);
  if (!signatureValid) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'INVALID_SIGNATURE',
      message: 'Payment signature verification failed. Course access was not granted.',
    };
  }

  // Step 3: Verify payment status, order ID, amount, and currency directly with Razorpay API
  let paymentResponse: globalThis.Response;
  try {
    paymentResponse = await fetchImpl(
      `${RAZORPAY_API_BASE}/payments/${encodeURIComponent(paymentId)}`,
      {
        method: 'GET',
        headers: {
          Authorization: buildBasicAuthHeader(config.keyId, config.keySecret),
          Accept: 'application/json',
        },
      }
    );
  } catch {
    return {
      ok: false,
      httpStatus: 502,
      code: 'PROVIDER_ERROR',
      message: 'Unable to verify payment status with Razorpay Test Mode API.',
    };
  }

  let paymentData: Record<string, unknown> = {};
  try {
    paymentData = (await paymentResponse.json()) as Record<string, unknown>;
  } catch {
    paymentData = {};
  }

  if (!paymentResponse.ok) {
    return {
      ok: false,
      httpStatus: 502,
      code: 'PROVIDER_ERROR',
      message: 'Razorpay could not verify this test payment.',
    };
  }

  const providerOrderId = typeof paymentData.order_id === 'string' ? paymentData.order_id : '';
  const providerAmount = typeof paymentData.amount === 'number' ? paymentData.amount : -1;
  const providerCurrency = typeof paymentData.currency === 'string' ? paymentData.currency : '';
  const providerStatus = typeof paymentData.status === 'string' ? paymentData.status : 'unknown';

  if (
    providerOrderId !== storedOrder.orderId ||
    providerAmount !== storedOrder.amountPaise ||
    providerCurrency !== storedOrder.currency
  ) {
    return {
      ok: false,
      httpStatus: 400,
      code: 'PAYMENT_MISMATCH',
      message: 'Verified payment details do not match the server course price, currency, or order.',
      providerStatus,
    };
  }

  if (providerStatus !== 'captured' && providerStatus !== 'authorized') {
    store.markOrderFailed(storedOrder.orderId, paymentId);
    const errorDescription =
      typeof paymentData.error_description === 'string' && paymentData.error_description.trim()
        ? paymentData.error_description.trim()
        : `Test payment did not succeed (provider status: ${providerStatus}). Course access remains locked.`;

    return {
      ok: false,
      httpStatus: 402,
      code: 'PAYMENT_FAILED',
      message: errorDescription,
      providerStatus,
    };
  }

  // Step 4: Grant persistent course access idempotently on the server
  const grantOutcome = store.grantAccessIdempotently({
    uid: learner.uid,
    email: learner.email ?? storedOrder.email,
    courseId: course.courseId,
    orderId: storedOrder.orderId,
    paymentId,
    amountPaise: storedOrder.amountPaise,
    currency: storedOrder.currency,
  });

  if (!grantOutcome.ok) {
    return {
      ok: false,
      httpStatus: 409,
      code: grantOutcome.code,
      message: grantOutcome.message,
    };
  }

  return {
    ok: true,
    verified: true,
    status: 'succeeded',
    message: 'Test payment successful.',
    provider: 'razorpay',
    mode: 'test',
    courseId: course.courseId,
    courseTitle: course.title,
    orderId: storedOrder.orderId,
    paymentId,
    providerStatus,
    amountInr: course.amountInr,
    amountPaise: course.amountPaise,
    currency: course.currency,
    createdNewAccessRecord: grantOutcome.createdNewRecord,
    alreadyGranted: !grantOutcome.createdNewRecord,
    access: grantOutcome.access,
  };
}

async function authenticateLearnerRequest(
  req: Request,
  verifyIdToken: VerifyIdTokenFn
): Promise<{ ok: true; learner: VerifiedLearner } | { ok: false; message: string }> {
  const token = extractBearerToken(req.headers.authorization);
  if (!token) {
    return {
      ok: false,
      message: 'Sign in with Google to continue.',
    };
  }

  try {
    const learner = await verifyIdToken(token);
    return { ok: true, learner };
  } catch (error) {
    return {
      ok: false,
      message:
        error instanceof Error && error.message
          ? error.message
          : 'Your Google sign-in session could not be verified. Please sign in again.',
    };
  }
}

export function createCheckoutRouter(options?: {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  store?: CourseAccessStore;
  verifyIdToken?: VerifyIdTokenFn;
}): Router {
  const router = express.Router();
  const getEnv = () => options?.env ?? process.env;
  const fetchImpl = options?.fetchImpl ?? fetch;
  const getStore = () => options?.store ?? getSharedCourseAccessStore();
  const verifyIdToken: VerifyIdTokenFn =
    options?.verifyIdToken ?? ((token) => verifyFirebaseIdToken(token));

  router.get('/api/checkout/status', (req: Request, res: Response) => {
    const courseId =
      typeof req.query.courseId === 'string' && req.query.courseId.trim()
        ? req.query.courseId.trim()
        : 'court-registry-essentials';

    const status = getCheckoutStatus(courseId, getEnv());
    if (!status) {
      res.status(404).json({
        ok: false,
        code: 'INVALID_COURSE',
        message: 'Unknown course requested.',
      });
      return;
    }

    res.setHeader('Cache-Control', 'no-store');
    res.json(status);
  });

  router.post('/api/checkout/create-order', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authResult = await authenticateLearnerRequest(req, verifyIdToken);
    if (!authResult.ok) {
      res.status(401).json({
        ok: false,
        code: 'AUTH_REQUIRED',
        message: authResult.message,
      });
      return;
    }
    if (!isApprovedStagingReviewer(authResult.learner, getEnv())) {
      res.status(403).json({
        ok: false,
        code: 'REVIEWER_ACCESS_REQUIRED',
        message: 'This private staging preview is limited to approved reviewers.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = await createRazorpayTestOrder({
      courseId: body.courseId,
      learner: authResult.learner,
      store: getStore(),
      env: getEnv(),
      fetchImpl,
    });

    if (!result.ok) {
      res.status(result.httpStatus).json(result);
      return;
    }

    res.status(200).json(result);
  });

  router.post('/api/checkout/verify', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authResult = await authenticateLearnerRequest(req, verifyIdToken);
    if (!authResult.ok) {
      res.status(401).json({
        ok: false,
        code: 'AUTH_REQUIRED',
        message: authResult.message,
      });
      return;
    }
    if (!isApprovedStagingReviewer(authResult.learner, getEnv())) {
      res.status(403).json({
        ok: false,
        code: 'REVIEWER_ACCESS_REQUIRED',
        message: 'This private staging preview is limited to approved reviewers.',
      });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const result = await verifyRazorpayTestPayment({
      courseId: body.courseId,
      razorpayOrderId: body.razorpayOrderId,
      razorpayPaymentId: body.razorpayPaymentId,
      razorpaySignature: body.razorpaySignature,
      learner: authResult.learner,
      store: getStore(),
      env: getEnv(),
      fetchImpl,
    });

    if (!result.ok) {
      res.status(result.httpStatus).json(result);
      return;
    }

    res.status(200).json(result);
  });

  router.get('/api/courses/:courseId/access', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store');
    const authResult = await authenticateLearnerRequest(req, verifyIdToken);
    if (!authResult.ok) {
      res.status(401).json({
        ok: false,
        code: 'AUTH_REQUIRED',
        message: authResult.message,
      });
      return;
    }
    if (!isApprovedStagingReviewer(authResult.learner, getEnv())) {
      res.status(403).json({
        ok: false,
        code: 'REVIEWER_ACCESS_REQUIRED',
        message: 'This private staging preview is limited to approved reviewers.',
      });
      return;
    }

    const courseId = String(req.params.courseId ?? '').trim();
    if (!SERVER_COURSE_CATALOG[courseId]) {
      res.status(404).json({
        ok: false,
        code: 'INVALID_COURSE',
        message: 'Unknown course requested.',
      });
      return;
    }

    const access = getStore().getCourseAccess(authResult.learner.uid, courseId);
    res.status(200).json({
      ok: true,
      courseId,
      hasAccess: Boolean(access),
      access,
      learner: {
        uid: authResult.learner.uid,
        email: authResult.learner.email,
      },
    });
  });

  router.get(
    '/api/courses/:courseId/lessons/:lessonSlug',
    async (req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-store');
      const authResult = await authenticateLearnerRequest(req, verifyIdToken);
      if (!authResult.ok) {
        res.status(401).json({
          ok: false,
          code: 'AUTH_REQUIRED',
          message: authResult.message,
        });
        return;
      }
      if (!isApprovedStagingReviewer(authResult.learner, getEnv())) {
        res.status(403).json({
          ok: false,
          code: 'REVIEWER_ACCESS_REQUIRED',
          message: 'This private staging preview is limited to approved reviewers.',
        });
        return;
      }

      const courseId = String(req.params.courseId ?? '').trim();
      const lessonSlug = String(req.params.lessonSlug ?? '').trim();
      const lessonKey = `${courseId}:${lessonSlug}`;
      const lesson = PREMIUM_PRACTICE_LESSONS[lessonKey];

      if (!SERVER_COURSE_CATALOG[courseId] || !lesson) {
        res.status(404).json({
          ok: false,
          code: 'LESSON_NOT_FOUND',
          message: 'The requested premium practice lesson was not found.',
        });
        return;
      }

      const access = getStore().getCourseAccess(authResult.learner.uid, courseId);
      if (!access) {
        res.status(403).json({
          ok: false,
          code: 'ACCESS_REQUIRED',
          courseId,
          lessonSlug,
          learnerEmail: authResult.learner.email,
          message:
            'Course access is required for this Google account. Complete Test checkout on Court Registry Essentials to unlock this premium practice lesson.',
        });
        return;
      }

      res.status(200).json({
        ok: true,
        access,
        lesson,
      });
    }
  );

  return router;
}
