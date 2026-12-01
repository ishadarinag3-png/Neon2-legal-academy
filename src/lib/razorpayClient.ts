export interface CheckoutStatusResponse {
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

export interface CourseAccessRecord {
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

export interface CourseAccessResponse {
  ok: true;
  courseId: string;
  hasAccess: boolean;
  access: CourseAccessRecord | null;
  learner: {
    uid: string;
    email: string | null;
  };
}

export interface CreateOrderSuccessResponse {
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

export interface VerifyPaymentSuccessResponse {
  ok: true;
  verified: true;
  status: 'succeeded';
  message: string;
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
  access: CourseAccessRecord;
}

export interface CheckoutApiErrorResponse {
  ok: false;
  code?: string;
  message: string;
  missingEnvVars?: string[];
  liveKeyRejected?: boolean;
  providerStatus?: string;
}

export interface PremiumLessonDefectItem {
  number: string;
  packetItem: string;
  whatIsWrong: string;
  registryAction: string;
}

export interface PremiumLessonQuestion {
  id: string;
  prompt: string;
  options: {
    id: string;
    label: string;
  }[];
  correctOptionId: string;
  explanation: string;
}

export interface PremiumPracticeLessonData {
  courseId: string;
  courseTitle: string;
  slug: string;
  moduleNumber: string;
  title: string;
  classification: string;
  scopeNotice: string;
  scenario: {
    caption: string;
    intakeReference: string;
    summary: string;
    packetContents: string[];
  };
  defectsToSpot: PremiumLessonDefectItem[];
  questions: PremiumLessonQuestion[];
  resubmissionChecklist: string[];
}

export type PremiumLessonFetchResult =
  | {
      status: 'unlocked';
      access: CourseAccessRecord;
      lesson: PremiumPracticeLessonData;
    }
  | {
      status: 'auth_required';
      message: string;
    }
  | {
      status: 'locked';
      message: string;
      learnerEmail: string | null;
    }
  | {
      status: 'error';
      message: string;
    };

export interface RazorpaySuccessHandlerPayload {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailedEventPayload {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
    step?: string;
    source?: string;
    metadata?: {
      order_id?: string;
      payment_id?: string;
    };
  };
}

interface RazorpayCheckoutInstance {
  open: () => void;
  on: (event: 'payment.failed', handler: (response: RazorpayFailedEventPayload) => void) => void;
}

interface RazorpayCheckoutOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
  };
  handler: (response: RazorpaySuccessHandlerPayload) => void;
  modal?: {
    ondismiss?: () => void;
    escape?: boolean;
    confirm_close?: boolean;
  };
  theme?: {
    color?: string;
  };
  notes?: Record<string, string>;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayCheckoutOptions) => RazorpayCheckoutInstance;
  }
}

const RAZORPAY_CHECKOUT_SCRIPT_URL = 'https://checkout.razorpay.com/v1/checkout.js';

let scriptLoadPromise: Promise<void> | null = null;

export function loadRazorpayCheckoutScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Checkout can only open in a browser.'));
  }
  if (window.Razorpay) {
    return Promise.resolve();
  }
  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_CHECKOUT_SCRIPT_URL}"]`
    );

    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => {
          scriptLoadPromise = null;
          reject(new Error('Could not load Razorpay Checkout script.'));
        },
        { once: true }
      );
      return;
    }

    const script = document.createElement('script');
    script.src = RAZORPAY_CHECKOUT_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      if (window.Razorpay) {
        resolve();
      } else {
        scriptLoadPromise = null;
        reject(new Error('Razorpay Checkout loaded without initializing.'));
      }
    };
    script.onerror = () => {
      scriptLoadPromise = null;
      reject(new Error('Could not load Razorpay Checkout script.'));
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export async function fetchCheckoutStatus(courseId: string): Promise<CheckoutStatusResponse> {
  const response = await fetch(
    `/api/checkout/status?courseId=${encodeURIComponent(courseId)}`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
    }
  );

  const data = (await response.json()) as CheckoutStatusResponse;
  if (!response.ok) {
    throw new Error('Could not check test checkout status.');
  }
  return data;
}

export async function fetchCourseAccess(
  courseId: string,
  idToken: string
): Promise<CourseAccessResponse | CheckoutApiErrorResponse> {
  const response = await fetch(`/api/courses/${encodeURIComponent(courseId)}/access`, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
  });

  const data = (await response.json()) as CourseAccessResponse | CheckoutApiErrorResponse;
  if (!response.ok) {
    return {
      ok: false,
      code: 'code' in data ? data.code : 'AUTH_REQUIRED',
      message: 'message' in data && data.message ? data.message : 'Could not check course access.',
    };
  }
  return data;
}

export async function fetchPremiumPracticeLesson(
  courseId: string,
  lessonSlug: string,
  idToken: string | null
): Promise<PremiumLessonFetchResult> {
  if (!idToken) {
    return {
      status: 'auth_required',
      message: 'Sign in with Google to open this premium practice lesson.',
    };
  }

  let response: Response;
  try {
    response = await fetch(
      `/api/courses/${encodeURIComponent(courseId)}/lessons/${encodeURIComponent(lessonSlug)}`,
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      }
    );
  } catch {
    return {
      status: 'error',
      message: 'Unable to reach the server to check lesson access. Please try again.',
    };
  }

  let data: Record<string, unknown> = {};
  try {
    data = (await response.json()) as Record<string, unknown>;
  } catch {
    data = {};
  }

  if (response.status === 401) {
    return {
      status: 'auth_required',
      message:
        typeof data.message === 'string'
          ? data.message
          : 'Sign in with Google to verify your course access.',
    };
  }

  if (response.status === 403) {
    return {
      status: 'locked',
      message:
        typeof data.message === 'string'
          ? data.message
          : 'This Google account does not have course access yet.',
      learnerEmail: typeof data.learnerEmail === 'string' ? data.learnerEmail : null,
    };
  }

  if (!response.ok || data.ok !== true || !data.lesson || !data.access) {
    return {
      status: 'error',
      message:
        typeof data.message === 'string'
          ? data.message
          : 'Could not load the premium practice lesson.',
    };
  }

  return {
    status: 'unlocked',
    access: data.access as CourseAccessRecord,
    lesson: data.lesson as PremiumPracticeLessonData,
  };
}

export async function createTestCheckoutOrder(
  courseId: string,
  idToken: string
): Promise<CreateOrderSuccessResponse | CheckoutApiErrorResponse> {
  const response = await fetch('/api/checkout/create-order', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify({ courseId }),
  });

  const data = (await response.json()) as CreateOrderSuccessResponse | CheckoutApiErrorResponse;
  if (!response.ok) {
    return {
      ok: false,
      code: 'code' in data ? data.code : 'PROVIDER_ERROR',
      message: 'message' in data && data.message ? data.message : 'Test checkout unavailable',
      missingEnvVars: 'missingEnvVars' in data ? data.missingEnvVars : undefined,
      liveKeyRejected: 'liveKeyRejected' in data ? data.liveKeyRejected : undefined,
    };
  }
  return data;
}

export async function verifyTestCheckoutPayment(
  payload: {
    courseId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  },
  idToken: string
): Promise<VerifyPaymentSuccessResponse | CheckoutApiErrorResponse> {
  const response = await fetch('/api/checkout/verify', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json()) as VerifyPaymentSuccessResponse | CheckoutApiErrorResponse;
  if (!response.ok) {
    return {
      ok: false,
      code: 'code' in data ? data.code : 'PAYMENT_FAILED',
      message:
        'message' in data && data.message
          ? data.message
          : 'Could not verify the test payment with Razorpay.',
      providerStatus: 'providerStatus' in data ? data.providerStatus : undefined,
    };
  }
  return data;
}
