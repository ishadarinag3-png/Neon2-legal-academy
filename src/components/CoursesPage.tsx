import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Scale,
  ShieldCheck,
  Unlock,
  XCircle,
} from 'lucide-react';
import { COURT_REGISTRY_ESSENTIALS_COURSE } from '../data/courses';
import { auth, googleProvider } from '../firebase';
import {
  createTestCheckoutOrder,
  fetchCheckoutStatus,
  fetchCourseAccess,
  loadRazorpayCheckoutScript,
  verifyTestCheckoutPayment,
  type CheckoutStatusResponse,
  type CourseAccessRecord,
  type RazorpayFailedEventPayload,
  type RazorpaySuccessHandlerPayload,
} from '../lib/razorpayClient';

interface CoursesPageProps {
  siteName: string;
  onBackToHome: () => void;
  onOpenLearningDirectory: () => void;
  onOpenFreeSample: () => void;
  onOpenPremiumLesson: () => void;
  onOpenFilingCoverLetter: () => void;
  onOpenJudgmentLibrary: () => void;
}

type AccessState =
  | { status: 'signed_out' }
  | { status: 'loading' }
  | { status: 'locked' }
  | { status: 'unlocked'; access: CourseAccessRecord }
  | { status: 'error'; message: string };

type CheckoutOutcome =
  | { kind: 'idle' }
  | { kind: 'creating_order' }
  | { kind: 'verifying' }
  | {
      kind: 'success';
      message: string;
      orderId: string;
      paymentId: string;
      amountInr: number;
      providerStatus: string;
      alreadyGranted: boolean;
    }
  | {
      kind: 'failed';
      title: string;
      message: string;
      paymentId?: string;
    }
  | {
      kind: 'cancelled';
      message: string;
    }
  | {
      kind: 'unavailable';
      message: string;
      missingEnvVars: string[];
      liveKeyRejected: boolean;
    };

export function CoursesPage({
  siteName,
  onBackToHome,
  onOpenLearningDirectory,
  onOpenFreeSample,
  onOpenPremiumLesson,
  onOpenFilingCoverLetter,
  onOpenJudgmentLibrary,
}: CoursesPageProps) {
  const course = COURT_REGISTRY_ESSENTIALS_COURSE;

  const [learner, setLearner] = useState<User | null>(auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [accessState, setAccessState] = useState<AccessState>({ status: 'signed_out' });

  const [statusLoading, setStatusLoading] = useState(true);
  const [checkoutStatus, setCheckoutStatus] = useState<CheckoutStatusResponse | null>(null);
  const [outcome, setOutcome] = useState<CheckoutOutcome>({ kind: 'idle' });
  const modalResolvedRef = useRef(false);

  useEffect(() => {
    let active = true;

    async function loadStatus() {
      setStatusLoading(true);
      try {
        const status = await fetchCheckoutStatus(course.id);
        if (!active) return;
        setCheckoutStatus(status);
      } catch {
        if (!active) return;
        setCheckoutStatus({
          available: false,
          provider: 'razorpay',
          mode: 'test',
          courseId: course.id,
          courseTitle: course.title,
          amountInr: 1499,
          amountPaise: 149900,
          currency: 'INR',
          missingEnvVars: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'],
          liveKeyRejected: false,
          statusMessage: 'Test checkout unavailable',
          requiredSettings: [
            {
              name: 'RAZORPAY_KEY_ID',
              description: 'Razorpay Test Mode Key ID (must begin with rzp_test_).',
            },
            {
              name: 'RAZORPAY_KEY_SECRET',
              description: 'Matching Razorpay Test Mode Key Secret (stored server-side only).',
            },
          ],
        });
      } finally {
        if (active) {
          setStatusLoading(false);
        }
      }
    }

    loadStatus();
    return () => {
      active = false;
    };
  }, [course.id, course.title]);

  const refreshServerAccess = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser) {
        setAccessState({ status: 'signed_out' });
        return;
      }

      setAccessState({ status: 'loading' });
      try {
        const idToken = await currentUser.getIdToken();
        const result = await fetchCourseAccess(course.id, idToken);
        if (!result.ok) {
          setAccessState({
            status: 'error',
            message: result.message,
          });
          return;
        }
        if (result.hasAccess && result.access) {
          setAccessState({ status: 'unlocked', access: result.access });
        } else {
          setAccessState({ status: 'locked' });
        }
      } catch {
        setAccessState({
          status: 'error',
          message: 'Could not check your saved course access on the server.',
        });
      }
    },
    [course.id]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setLearner(nextUser);
      setAuthNotice(null);
      setOutcome({ kind: 'idle' });
      void refreshServerAccess(nextUser);
    });
    return () => unsubscribe();
  }, [refreshServerAccess]);

  const handleGoogleSignIn = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthNotice(
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed before completing.'
          : 'Google sign-in did not complete. Please allow popups and try again.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthNotice(null);
    try {
      await signOut(auth);
    } catch {
      setAuthNotice('Could not sign out right now. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  const isBusy = outcome.kind === 'creating_order' || outcome.kind === 'verifying';
  const isAvailable = checkoutStatus?.available === true;
  const hasCourseAccess = accessState.status === 'unlocked';
  const serverAmountDisplay = checkoutStatus
    ? `₹${checkoutStatus.amountInr.toLocaleString('en-IN')}`
    : course.examplePrice;

  const handleStartTestCheckout = async () => {
    if (isBusy) return;

    if (!learner) {
      setOutcome({
        kind: 'failed',
        title: 'Sign in with Google first',
        message:
          'Sign in with Google above before starting Test checkout so the server links the test order and unlocked access to your account.',
      });
      return;
    }

    modalResolvedRef.current = false;
    setOutcome({ kind: 'creating_order' });

    try {
      const idToken = await learner.getIdToken();
      const orderResult = await createTestCheckoutOrder(course.id, idToken);

      if (!orderResult.ok) {
        if (orderResult.code === 'UNAVAILABLE') {
          const missing = orderResult.missingEnvVars ?? ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'];
          setOutcome({
            kind: 'unavailable',
            message: 'Test checkout unavailable',
            missingEnvVars: missing,
            liveKeyRejected: Boolean(orderResult.liveKeyRejected),
          });
          setCheckoutStatus((prev) =>
            prev
              ? {
                  ...prev,
                  available: false,
                  missingEnvVars: missing,
                  liveKeyRejected: Boolean(orderResult.liveKeyRejected),
                  statusMessage: 'Test checkout unavailable',
                }
              : prev
          );
          return;
        }

        setOutcome({
          kind: 'failed',
          title: 'Could not start test checkout',
          message: orderResult.message,
        });
        return;
      }

      await loadRazorpayCheckoutScript();
      if (!window.Razorpay) {
        setOutcome({
          kind: 'failed',
          title: 'Checkout script unavailable',
          message: 'Razorpay Checkout did not initialize in this browser.',
        });
        return;
      }

      setOutcome({ kind: 'idle' });

      const checkout = new window.Razorpay({
        key: orderResult.keyId,
        amount: orderResult.amountPaise,
        currency: orderResult.currency,
        name: siteName,
        description: `${orderResult.courseTitle} (Test Mode)`,
        order_id: orderResult.orderId,
        prefill: {
          name: learner.displayName ?? undefined,
          email: learner.email ?? undefined,
        },
        notes: {
          courseId: orderResult.courseId,
          learnerUid: orderResult.learnerUid,
          mode: 'test',
        },
        theme: {
          color: '#1E3A8A',
        },
        modal: {
          escape: true,
          ondismiss: () => {
            if (!modalResolvedRef.current) {
              setOutcome({
                kind: 'cancelled',
                message:
                  'Test checkout was closed before payment completed. No test payment was recorded and the premium practice lesson remains locked.',
              });
            }
          },
        },
        handler: async (response: RazorpaySuccessHandlerPayload) => {
          modalResolvedRef.current = true;
          setOutcome({ kind: 'verifying' });

          try {
            const verifyToken = await learner.getIdToken();
            const verification = await verifyTestCheckoutPayment(
              {
                courseId: orderResult.courseId,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              },
              verifyToken
            );

            if (!verification.ok) {
              setOutcome({
                kind: 'failed',
                title: 'Test payment failed verification',
                message: verification.message,
                paymentId: response.razorpay_payment_id,
              });
              return;
            }

            setAccessState({
              status: 'unlocked',
              access: verification.access,
            });
            setOutcome({
              kind: 'success',
              message: verification.message,
              orderId: verification.orderId,
              paymentId: verification.paymentId,
              amountInr: verification.amountInr,
              providerStatus: verification.providerStatus,
              alreadyGranted: verification.alreadyGranted,
            });
          } catch {
            setOutcome({
              kind: 'failed',
              title: 'Could not verify test payment',
              message:
                'The server could not verify this test payment with Razorpay. Course access remains locked.',
              paymentId: response.razorpay_payment_id,
            });
          }
        },
      });

      checkout.on('payment.failed', (failure: RazorpayFailedEventPayload) => {
        modalResolvedRef.current = true;
        const description =
          failure.error?.description ||
          failure.error?.reason ||
          'Razorpay reported that the test payment failed. Course access remains locked.';
        setOutcome({
          kind: 'failed',
          title: 'Test payment failed',
          message: description,
          paymentId: failure.error?.metadata?.payment_id,
        });
      });

      checkout.open();
    } catch (error) {
      setOutcome({
        kind: 'failed',
        title: 'Test checkout failed',
        message:
          error instanceof Error
            ? error.message
            : 'Unable to launch Razorpay Test Mode checkout.',
      });
    }
  };

  const missingSettings =
    outcome.kind === 'unavailable'
      ? outcome.missingEnvVars
      : (checkoutStatus?.missingEnvVars ?? []);
  const liveKeyRejected =
    outcome.kind === 'unavailable'
      ? outcome.liveKeyRejected
      : Boolean(checkoutStatus?.liveKeyRejected);
  const showUnavailableNotice =
    !statusLoading && (!isAvailable || outcome.kind === 'unavailable');

  const formatGrantedDate = (iso: string): string => {
    try {
      return new Intl.DateTimeFormat('en-IN', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Breadcrumb Back Navigation */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-stone-600 mb-6">
        <a
          href="#/"
          onClick={(event) => {
            event.preventDefault();
            onBackToHome();
          }}
          className="inline-flex items-center gap-2 font-medium text-stone-700 hover:text-stone-950 transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to {siteName} Home</span>
        </a>
        <span aria-hidden="true" className="text-stone-400">
          /
        </span>
        <a
          href="#/directory"
          onClick={(event) => {
            event.preventDefault();
            onOpenLearningDirectory();
          }}
          className="inline-flex items-center min-h-[44px] hover:text-stone-950 transition-colors"
        >
          Learning Directory
        </a>
      </div>

      {/* Page Header */}
      <header className="pb-8 border-b border-stone-200">
        <div className="text-xs font-medium tracking-widest uppercase text-stone-500">
          Courses · Razorpay Test Mode · Server-Verified Access
        </div>
        <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-950 text-balance leading-tight">
          Structured Courses
        </h1>
        <p className="mt-4 text-base sm:text-lg text-stone-700 leading-relaxed max-w-2xl">
          Try the New Case Filing free sample without signing in, or sign in with Google and
          complete a Razorpay Test Mode checkout to unlock the Module 02 premium practice lesson on
          your account.
        </p>
      </header>

      {/* Main Course Offer Card */}
      <article
        aria-labelledby="course-title-heading"
        className="mt-10 bg-white border border-stone-200 rounded-lg overflow-hidden"
      >
        {/* Course Hero Header & Test Checkout Panel */}
        <div className="p-6 sm:p-8 lg:p-10 border-b border-stone-200">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-stone-500">
            <span className="font-semibold uppercase tracking-widest text-[#1E3A8A]">
              Course 01
            </span>
            <span aria-hidden="true">·</span>
            <span>{course.audienceSummary}</span>
            <span aria-hidden="true">·</span>
            <span>5 modules</span>
            <span aria-hidden="true">·</span>
            <span>Free sample open</span>
          </div>

          <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7">
              <h2
                id="course-title-heading"
                className="font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-stone-950 leading-tight"
              >
                {course.title}
              </h2>
              <p className="mt-3 text-base text-stone-700 leading-relaxed">{course.subtitle}</p>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <a
                  href={course.freeSampleRouteHash}
                  onClick={(event) => {
                    event.preventDefault();
                    onOpenFreeSample();
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm sm:text-base font-medium text-stone-900 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                >
                  <span>{course.freeSampleLabel}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </a>

                {hasCourseAccess && (
                  <a
                    href={course.premiumLessonRouteHash}
                    onClick={(event) => {
                      event.preventDefault();
                      onOpenPremiumLesson();
                    }}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm sm:text-base font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                  >
                    <Unlock className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Open Premium Practice Lesson</span>
                  </a>
                )}
              </div>
            </div>

            {/* Test Mode Price, Google Learner Account & Checkout Box */}
            <aside
              aria-label="Test checkout and course access panel"
              className="lg:col-span-5 bg-[#F4F0E8] border border-stone-300/80 rounded-lg p-5 sm:p-6"
            >
              <div className="text-xs font-semibold uppercase tracking-widest text-stone-600">
                Test Amount · Razorpay Test Mode
              </div>
              <div className="mt-2 flex items-baseline gap-2.5">
                <span className="font-serif text-3xl sm:text-4xl font-semibold text-stone-950 tabular-nums">
                  {serverAmountDisplay}
                </span>
                <span className="text-xs font-medium text-stone-600">
                  INR (test mode only)
                </span>
              </div>
              <p className="mt-2.5 text-xs sm:text-sm text-stone-700 leading-relaxed">
                {course.examplePriceNote}
              </p>

              {/* Learner Google Sign-In Box */}
              <div className="mt-4 pt-4 border-t border-stone-300/80">
                <div className="text-xs font-semibold uppercase tracking-widest text-stone-600">
                  Learner Account
                </div>

                {!learner ? (
                  <div className="mt-2">
                    <p className="text-xs text-stone-700 leading-relaxed">
                      Sign in with Google so the server links your test order and saved course
                      access to your account.
                    </p>
                    <button
                      type="button"
                      onClick={handleGoogleSignIn}
                      disabled={authBusy}
                      className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                    >
                      {authBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                      ) : (
                        <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>Sign in with Google</span>
                    </button>
                  </div>
                ) : (
                  <div className="mt-2 bg-white border border-stone-300/80 rounded-md p-3">
                    <div className="text-xs text-stone-500">Signed in as</div>
                    <div className="mt-0.5 text-sm font-medium text-stone-950 break-all">
                      {learner.email ?? learner.displayName ?? 'Google learner'}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleGoogleSignIn}
                        disabled={authBusy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium text-stone-800 border border-stone-300 rounded-md hover:bg-stone-100 transition-colors"
                      >
                        <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Switch account</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSignOut}
                        disabled={authBusy}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[40px] text-xs font-medium text-stone-700 border border-stone-300 rounded-md hover:bg-stone-100 transition-colors"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sign out</span>
                      </button>
                    </div>
                  </div>
                )}

                {authNotice && (
                  <p role="alert" className="mt-2 text-xs text-red-800">
                    {authNotice}
                  </p>
                )}
              </div>

              {/* Course Access Status / Test Checkout Action */}
              <div className="mt-4 pt-4 border-t border-stone-300/80">
                {accessState.status === 'loading' && (
                  <div className="flex items-center gap-2 text-xs text-stone-700 py-2">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                    <span>Checking saved course access on the server...</span>
                  </div>
                )}

                {accessState.status === 'error' && (
                  <div
                    role="alert"
                    className="mb-3 bg-red-50 border border-red-300 rounded-md p-3 text-xs text-red-900"
                  >
                    {accessState.message}
                  </div>
                )}

                {accessState.status === 'unlocked' ? (
                  <div
                    role="status"
                    className="bg-emerald-50 border border-emerald-300 rounded-md p-4 text-sm text-emerald-950"
                  >
                    <div className="flex items-start gap-2.5">
                      <ShieldCheck
                        className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold">Course access unlocked (Test Mode)</div>
                        <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                          Stored on the server for your Google account. It remains unlocked after
                          refreshing or signing back in.
                        </p>
                        <dl className="mt-2.5 pt-2 border-t border-emerald-200 space-y-1 text-xs tabular-nums text-emerald-900">
                          <div>
                            <dt className="inline font-semibold">Order ID: </dt>
                            <dd className="inline break-all">{accessState.access.orderId}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold">Payment ID: </dt>
                            <dd className="inline break-all">{accessState.access.paymentId}</dd>
                          </div>
                          <div>
                            <dt className="inline font-semibold">Granted: </dt>
                            <dd className="inline">
                              {formatGrantedDate(accessState.access.grantedAt)}
                            </dd>
                          </div>
                        </dl>
                        <a
                          href={course.premiumLessonRouteHash}
                          onClick={(event) => {
                            event.preventDefault();
                            onOpenPremiumLesson();
                          }}
                          className="mt-3.5 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors sm:whitespace-nowrap"
                        >
                          <span>Open Premium Practice Lesson</span>
                          <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </div>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={handleStartTestCheckout}
                      disabled={statusLoading || isBusy}
                      className={`w-full inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-sm font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                        statusLoading || isBusy
                          ? 'bg-stone-300 text-stone-700 cursor-wait'
                          : isAvailable && learner
                            ? 'bg-[#1E3A8A] text-white hover:bg-[#172E6E]'
                            : 'bg-stone-800 text-white hover:bg-stone-900'
                      }`}
                    >
                      {statusLoading || isBusy ? (
                        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                      ) : (
                        <CreditCard className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {statusLoading
                          ? 'Checking test checkout...'
                          : outcome.kind === 'creating_order'
                            ? 'Creating test order...'
                            : outcome.kind === 'verifying'
                              ? 'Verifying payment & unlocking...'
                              : 'Test checkout'}
                      </span>
                    </button>

                    <p className="mt-2.5 text-xs text-stone-600 leading-relaxed">
                      {course.checkoutNotice}
                    </p>
                  </>
                )}

                {/* Outcome 1: Successful server-verified test payment */}
                {outcome.kind === 'success' && (
                  <div
                    role="status"
                    className="mt-4 bg-emerald-50 border border-emerald-300 rounded-md p-4 text-sm text-emerald-950"
                  >
                    <div className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-semibold">Test payment successful</div>
                        <p className="mt-1 text-xs leading-relaxed text-emerald-900">
                          Verified with Razorpay Test Mode on the server for{' '}
                          <span className="font-semibold tabular-nums">
                            ₹{outcome.amountInr.toLocaleString('en-IN')} INR
                          </span>{' '}
                          (status: {outcome.providerStatus}).{' '}
                          {outcome.alreadyGranted
                            ? 'Existing server access record confirmed (no duplicate created).'
                            : 'Premium practice lesson is now unlocked for this Google account.'}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Outcome 2: Failed payment */}
                {outcome.kind === 'failed' && (
                  <div
                    role="alert"
                    className="mt-4 bg-red-50 border border-red-300 rounded-md p-4 text-sm text-red-950"
                  >
                    <div className="flex items-start gap-2.5">
                      <XCircle
                        className="w-5 h-5 text-red-700 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-semibold">{outcome.title}</div>
                        <p className="mt-1 text-xs leading-relaxed text-red-900">
                          {outcome.message}
                        </p>
                        {outcome.paymentId && (
                          <p className="mt-1.5 text-xs tabular-nums text-red-800 break-all">
                            Reference Payment ID: {outcome.paymentId}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Outcome 3: Cancelled checkout */}
                {outcome.kind === 'cancelled' && (
                  <div
                    role="status"
                    className="mt-4 bg-amber-50 border border-amber-300 rounded-md p-4 text-sm text-amber-950"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        className="w-5 h-5 text-amber-700 mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div>
                        <div className="font-semibold">Test checkout cancelled</div>
                        <p className="mt-1 text-xs leading-relaxed text-amber-900">
                          {outcome.message}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Outcome 4: Missing or non-test server credentials */}
                {showUnavailableNotice && !hasCourseAccess && (
                  <div
                    role="status"
                    className="mt-4 bg-white border border-stone-300 rounded-md p-4 text-sm text-stone-900"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-stone-950">
                          Test checkout unavailable
                        </div>
                        <p className="mt-1 text-xs text-stone-700 leading-relaxed">
                          {liveKeyRejected
                            ? 'Live Razorpay keys are blocked in Test Mode. Set a Razorpay Test Mode key starting with rzp_test_ in server-side Secrets.'
                            : 'Add these server-side Razorpay Test Mode secrets to enable Test checkout (never place secret keys in browser code):'}
                        </p>
                        <ul className="mt-2.5 space-y-1.5 text-xs text-stone-800">
                          {(checkoutStatus?.requiredSettings ?? [
                            {
                              name: 'RAZORPAY_KEY_ID',
                              description: 'Razorpay Test Mode Key ID (starts with rzp_test_).',
                            },
                            {
                              name: 'RAZORPAY_KEY_SECRET',
                              description: 'Matching Razorpay Test Mode Key Secret (server-side only).',
                            },
                          ]).map((setting) => {
                            const isMissing = missingSettings.includes(setting.name);
                            return (
                              <li key={setting.name} className="leading-relaxed">
                                <code className="font-mono font-semibold text-stone-950">
                                  {setting.name}
                                </code>
                                {isMissing ? ' (missing)' : ''} — {setting.description}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </aside>
          </div>
        </div>

        {/* Who It Is For & What Learners Will Practise */}
        <div className="p-6 sm:p-8 lg:p-10 border-b border-stone-200 grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              Audience
            </div>
            <h3 className="mt-2 font-serif text-xl sm:text-2xl font-semibold text-stone-950">
              Who This Course Is For
            </h3>
            <ul className="mt-4 space-y-3 text-sm sm:text-base text-stone-700 leading-relaxed">
              {course.whoItIsFor.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1E3A8A] mt-1 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              Practical Skills
            </div>
            <h3 className="mt-2 font-serif text-xl sm:text-2xl font-semibold text-stone-950">
              What You Will Practise
            </h3>
            <ul className="mt-4 space-y-3 text-sm sm:text-base text-stone-700 leading-relaxed">
              {course.whatYouWillPractise.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-[#1E3A8A] mt-1 shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Short Syllabus */}
        <div className="p-6 sm:p-8 lg:p-10">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-5 border-b border-stone-200">
            <div>
              <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
                Course Outline
              </div>
              <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-semibold text-stone-950">
                Short Syllabus
              </h3>
            </div>
            <span className="text-xs text-stone-600 tabular-nums">
              {course.syllabus.length} modules · Module 01 free · Module 02 unlocked after test
              payment
            </span>
          </div>

          <ol className="mt-6 divide-y divide-stone-200">
            {course.syllabus.map((module) => {
              const isPremiumDrill = Boolean(module.premiumLessonSlug);
              return (
                <li
                  key={module.number}
                  className="py-5 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-stone-500">
                      <span className="tabular-nums font-semibold text-[#1E3A8A]">
                        Module {module.number}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          module.isFreeSample
                            ? 'font-semibold text-stone-900'
                            : isPremiumDrill && hasCourseAccess
                              ? 'font-semibold text-emerald-800'
                              : 'text-stone-500'
                        }
                      >
                        {isPremiumDrill && hasCourseAccess
                          ? 'Unlocked on your Google account'
                          : module.accessLabel}
                      </span>
                    </div>
                    <h4 className="mt-1.5 font-serif text-lg sm:text-xl font-semibold text-stone-950">
                      {module.title}
                    </h4>
                    <p className="mt-1.5 text-sm text-stone-700 leading-relaxed">
                      {module.summary}
                    </p>
                  </div>

                  <div className="shrink-0 sm:pt-1">
                    {module.isFreeSample ? (
                      <a
                        href={course.freeSampleRouteHash}
                        onClick={(event) => {
                          event.preventDefault();
                          onOpenFreeSample();
                        }}
                        className="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                      >
                        <span>Open Free Sample</span>
                        <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                      </a>
                    ) : isPremiumDrill && module.premiumLessonRouteHash ? (
                      <a
                        href={module.premiumLessonRouteHash}
                        onClick={(event) => {
                          event.preventDefault();
                          onOpenPremiumLesson();
                        }}
                        className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium rounded-md transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A] ${
                          hasCourseAccess
                            ? 'text-white bg-[#1E3A8A] hover:bg-[#172E6E]'
                            : 'text-stone-800 bg-white border border-stone-300 hover:bg-stone-100'
                        }`}
                      >
                        {hasCourseAccess ? (
                          <Unlock className="w-4 h-4 shrink-0" aria-hidden="true" />
                        ) : (
                          <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                        )}
                        <span>
                          {hasCourseAccess ? 'Open Premium Lesson' : 'Locked · Direct Link'}
                        </span>
                      </a>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-500 py-2">
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>Planned module</span>
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </article>

      {/* Open Materials Still Freely Accessible */}
      <div className="mt-10 pt-8 border-t border-stone-200">
        <div className="max-w-2xl mb-5">
          <div className="text-xs font-semibold uppercase tracking-widest text-stone-500">
            Open Study Materials · No Sign-In Required
          </div>
          <h2 className="mt-1.5 font-serif text-xl sm:text-2xl font-semibold text-stone-950">
            Available Right Now
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="#/registry/new-case-filing"
            onClick={(event) => {
              event.preventDefault();
              onOpenFreeSample();
            }}
            className="group bg-white border border-stone-200 rounded-lg p-5 hover:border-stone-400 transition-colors flex flex-col justify-between gap-4 min-h-[44px]"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Free Sample Lesson</span>
                <Scale className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
              </div>
              <div className="mt-2 font-serif text-lg font-medium text-stone-950 group-hover:text-[#1E3A8A] transition-colors">
                New Case Filing
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
              <span>Open Lesson</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </a>

          <a
            href="#/drafting/filing-cover-letter"
            onClick={(event) => {
              event.preventDefault();
              onOpenFilingCoverLetter();
            }}
            className="group bg-white border border-stone-200 rounded-lg p-5 hover:border-stone-400 transition-colors flex flex-col justify-between gap-4 min-h-[44px]"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Drafting Exercise</span>
                <FileText className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
              </div>
              <div className="mt-2 font-serif text-lg font-medium text-stone-950 group-hover:text-[#1E3A8A] transition-colors">
                Filing Cover Letter
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
              <span>Open Exercise</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </a>

          <a
            href="#/judgments"
            onClick={(event) => {
              event.preventDefault();
              onOpenJudgmentLibrary();
            }}
            className="group bg-white border border-stone-200 rounded-lg p-5 hover:border-stone-400 transition-colors flex flex-col justify-between gap-4 min-h-[44px]"
          >
            <div>
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span>Verified Starter Collection</span>
                <BookOpen className="w-4 h-4 text-[#1E3A8A]" aria-hidden="true" />
              </div>
              <div className="mt-2 font-serif text-lg font-medium text-stone-950 group-hover:text-[#1E3A8A] transition-colors">
                Judgment Library
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E3A8A]">
              <span>Open Library</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
