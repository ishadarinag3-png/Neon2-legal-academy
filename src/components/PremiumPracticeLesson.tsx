import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';
import {
  fetchPremiumPracticeLesson,
  type CourseAccessRecord,
  type PremiumPracticeLessonData,
} from '../lib/razorpayClient';

interface PremiumPracticeLessonProps {
  siteName: string;
  courseId: string;
  lessonSlug: string;
  onBackToCourses: () => void;
  onOpenFreeSample: () => void;
  onBackToHome: () => void;
}

type LessonLoadState =
  | { status: 'initializing' }
  | { status: 'signed_out'; message: string }
  | { status: 'checking' }
  | { status: 'locked'; message: string; learnerEmail: string | null }
  | { status: 'error'; message: string }
  | { status: 'unlocked'; access: CourseAccessRecord; lesson: PremiumPracticeLessonData };

export function PremiumPracticeLesson({
  siteName,
  courseId,
  lessonSlug,
  onBackToCourses,
  onOpenFreeSample,
  onBackToHome,
}: PremiumPracticeLessonProps) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [loadState, setLoadState] = useState<LessonLoadState>({ status: 'initializing' });

  // Interactive drill state (only populated when server unlocks the lesson)
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [revealedQuestions, setRevealedQuestions] = useState<Record<string, boolean>>({});
  const [checkedChecklist, setCheckedChecklist] = useState<Record<number, boolean>>({});

  const loadLessonForUser = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser) {
        setLoadState({
          status: 'signed_out',
          message:
            'Sign in with Google so the server can verify course access before opening this premium practice lesson.',
        });
        return;
      }

      setLoadState({ status: 'checking' });
      try {
        const idToken = await currentUser.getIdToken();
        const result = await fetchPremiumPracticeLesson(courseId, lessonSlug, idToken);

        if (result.status === 'unlocked') {
          setLoadState({
            status: 'unlocked',
            access: result.access,
            lesson: result.lesson,
          });
        } else if (result.status === 'auth_required') {
          setLoadState({
            status: 'signed_out',
            message: result.message,
          });
        } else if (result.status === 'locked') {
          setLoadState({
            status: 'locked',
            message: result.message,
            learnerEmail: result.learnerEmail ?? currentUser.email ?? null,
          });
        } else {
          setLoadState({
            status: 'error',
            message: result.message,
          });
        }
      } catch {
        setLoadState({
          status: 'error',
          message: 'Unable to verify course access right now. Please try again.',
        });
      }
    },
    [courseId, lessonSlug]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthError(null);
      setSelectedAnswers({});
      setRevealedQuestions({});
      setCheckedChecklist({});
      void loadLessonForUser(nextUser);
    });
    return () => unsubscribe();
  }, [loadLessonForUser]);

  const handleGoogleSignIn = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const message =
        error instanceof Error && error.message.includes('popup-closed-by-user')
          ? 'Google sign-in popup was closed before finishing.'
          : 'Google sign-in did not complete. Please allow popups and try again.';
      setAuthError(message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Could not sign out right now. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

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
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
      {/* Breadcrumb Navigation */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-stone-600 mb-6">
        <a
          href="#/courses"
          onClick={(event) => {
            event.preventDefault();
            onBackToCourses();
          }}
          className="inline-flex items-center gap-2 font-medium text-stone-700 hover:text-stone-950 transition-colors min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Courses</span>
        </a>
        <span aria-hidden="true" className="text-stone-400">
          /
        </span>
        <a
          href="#/"
          onClick={(event) => {
            event.preventDefault();
            onBackToHome();
          }}
          className="inline-flex items-center min-h-[44px] hover:text-stone-950 transition-colors"
        >
          {siteName} Home
        </a>
      </div>

      {/* Loading / Checking Server Gate */}
      {(loadState.status === 'initializing' || loadState.status === 'checking') && (
        <div
          role="status"
          className="bg-white border border-stone-200 rounded-lg p-8 sm:p-10 text-center"
        >
          <Loader2
            className="w-6 h-6 text-[#1E3A8A] animate-spin mx-auto"
            aria-hidden="true"
          />
          <h1 className="mt-4 font-serif text-2xl font-semibold text-stone-950">
            Checking Course Access
          </h1>
          <p className="mt-2 text-sm text-stone-600 max-w-md mx-auto">
            Confirming your Google sign-in and server-side access record for Court Registry
            Essentials.
          </p>
        </div>
      )}

      {/* Gate 1: Not Signed In (401) */}
      {loadState.status === 'signed_out' && (
        <article className="bg-white border border-stone-200 rounded-lg p-6 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Court Registry Essentials · Module 02 · Server-Protected Lesson</span>
          </div>
          <h1 className="mt-3 font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-stone-950">
            Sign In to Open This Premium Practice Lesson
          </h1>
          <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed max-w-2xl">
            {loadState.message} Opening this direct lesson link requires a signed-in Google
            account with verified Test Mode course access on the server.
          </p>

          {authError && (
            <div
              role="alert"
              className="mt-5 bg-red-50 border border-red-300 rounded-md p-4 text-sm text-red-900 flex items-start gap-2.5"
            >
              <XCircle className="w-4 h-4 text-red-700 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authBusy}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
            >
              {authBusy ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
              ) : (
                <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>Sign in with Google</span>
            </button>

            <a
              href="#/courses"
              onClick={(event) => {
                event.preventDefault();
                onBackToCourses();
              }}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap"
            >
              <span>Go to Court Registry Essentials</span>
            </a>
          </div>

          <div className="mt-8 pt-6 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-stone-600">
              Looking for open study material? The Module 01 sample lesson stays free without
              sign-in.
            </p>
            <a
              href="#/registry/new-case-filing"
              onClick={(event) => {
                event.preventDefault();
                onOpenFreeSample();
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:text-[#172E6E] whitespace-nowrap min-h-[44px]"
            >
              <span>Open Free Sample: New Case Filing</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </article>
      )}

      {/* Gate 2: Signed In Without Course Access (403) */}
      {loadState.status === 'locked' && (
        <article className="bg-white border border-stone-200 rounded-lg p-6 sm:p-10">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-amber-800">
            <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Access Locked · Server Check Required</span>
          </div>
          <h1 className="mt-3 font-serif text-2xl sm:text-4xl font-semibold tracking-tight text-stone-950">
            Course Access Required
          </h1>
          <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed max-w-2xl">
            {loadState.message}
          </p>

          <div className="mt-6 bg-[#F4F0E8] border border-stone-300/80 rounded-md p-4 sm:p-5">
            <div className="text-xs font-semibold uppercase tracking-widest text-stone-600">
              Signed-In Google Account
            </div>
            <div className="mt-1.5 text-sm font-medium text-stone-950 break-all">
              {loadState.learnerEmail ?? user?.email ?? 'Signed-in account'}
            </div>
            <p className="mt-2 text-xs text-stone-700 leading-relaxed">
              The server checked this account and confirmed it does not have verified course
              access for Court Registry Essentials. Access earned on another Google account cannot
              be shared across accounts.
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="mt-5 bg-red-50 border border-red-300 rounded-md p-4 text-sm text-red-900 flex items-start gap-2.5"
            >
              <XCircle className="w-4 h-4 text-red-700 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{authError}</span>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <a
              href="#/courses"
              onClick={(event) => {
                event.preventDefault();
                onBackToCourses();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap"
            >
              <span>Go to Course &amp; Test Checkout</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={authBusy}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Switch Google Account</span>
            </button>

            <button
              type="button"
              onClick={handleSignOut}
              disabled={authBusy}
              className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-sm font-medium text-stone-700 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap disabled:opacity-60"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-sm text-stone-600">
              Module 01 remains freely accessible without sign-in or checkout.
            </p>
            <a
              href="#/registry/new-case-filing"
              onClick={(event) => {
                event.preventDefault();
                onOpenFreeSample();
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:text-[#172E6E] whitespace-nowrap min-h-[44px]"
            >
              <span>Open Free Sample: New Case Filing</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </article>
      )}

      {/* Gate 3: Unexpected Server Error */}
      {loadState.status === 'error' && (
        <article
          role="alert"
          className="bg-white border border-red-200 rounded-lg p-6 sm:p-8"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-700 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h1 className="font-serif text-2xl font-semibold text-stone-950">
                Could Not Verify Lesson Access
              </h1>
              <p className="mt-2 text-sm text-stone-700 leading-relaxed">{loadState.message}</p>
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => void loadLessonForUser(user)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors"
                >
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>Try Again</span>
                </button>
                <a
                  href="#/courses"
                  onClick={(event) => {
                    event.preventDefault();
                    onBackToCourses();
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-900 border border-stone-300 rounded-md hover:bg-stone-100 transition-colors"
                >
                  <span>Back to Courses</span>
                </a>
              </div>
            </div>
          </div>
        </article>
      )}

      {/* Unlocked: Server-Delivered Premium Practice Lesson (200) */}
      {loadState.status === 'unlocked' && (
        <article className="space-y-8">
          {/* Verified Server Access Strip */}
          <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3 min-w-0">
              <ShieldCheck
                className="w-5 h-5 text-emerald-700 mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-emerald-950">
                  Verified Course Access Active (Test Mode)
                </div>
                <p className="mt-0.5 text-xs text-emerald-900 break-all">
                  Signed in as {loadState.access.email ?? user?.email ?? 'Verified learner'} ·
                  Order {loadState.access.orderId} · Granted{' '}
                  {formatGrantedDate(loadState.access.grantedAt)}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs font-medium text-emerald-950 bg-white border border-emerald-300 rounded-md hover:bg-emerald-100/60 transition-colors whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Switch Account</span>
              </button>
              <button
                type="button"
                onClick={handleSignOut}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[44px] text-xs font-medium text-emerald-950 bg-white border border-emerald-300 rounded-md hover:bg-emerald-100/60 transition-colors whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Lesson Header */}
          <header className="pb-6 border-b border-stone-200">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              {loadState.lesson.courseTitle} · {loadState.lesson.moduleNumber}
            </div>
            <h1 className="mt-3 font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-950 leading-tight">
              {loadState.lesson.title}
            </h1>
            <div className="mt-3 text-xs font-medium text-stone-600">
              {loadState.lesson.classification}
            </div>
            <p className="mt-4 bg-[#F4F0E8] border border-stone-300/80 rounded-md p-4 text-sm text-stone-700 leading-relaxed">
              {loadState.lesson.scopeNotice}
            </p>
          </header>

          {/* Section 1: Fictional Filing Scenario */}
          <section className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              01 · Fictional Filing Scenario
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-stone-950">
              {loadState.lesson.scenario.caption}
            </h2>
            <div className="mt-1 text-xs font-mono text-stone-600">
              Intake Reference: {loadState.lesson.scenario.intakeReference}
            </div>
            <p className="mt-4 text-sm sm:text-base text-stone-700 leading-relaxed">
              {loadState.lesson.scenario.summary}
            </p>

            <div className="mt-6 pt-5 border-t border-stone-200">
              <h3 className="text-xs font-semibold uppercase tracking-widest text-stone-600">
                Documents Presented at the Intake Desk
              </h3>
              <ol className="mt-3 space-y-3 text-sm sm:text-base text-stone-800 leading-relaxed">
                {loadState.lesson.scenario.packetContents.map((item, idx) => (
                  <li key={item} className="flex items-start gap-3">
                    <span className="font-mono text-xs font-semibold text-[#1E3A8A] pt-1 shrink-0">
                      0{idx + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Section 2: Three Formal Defects to Spot */}
          <section className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              02 · Consolidated Defect Inspection
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-stone-950">
              Three Formal Defects to Record Together
            </h2>
            <div className="mt-5 divide-y divide-stone-200">
              {loadState.lesson.defectsToSpot.map((defect) => (
                <div key={defect.number} className="py-5 first:pt-1 last:pb-1">
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-mono text-xs font-semibold text-[#1E3A8A]">
                      {defect.number}.
                    </span>
                    <h3 className="font-serif text-lg font-semibold text-stone-950">
                      {defect.packetItem}
                    </h3>
                  </div>
                  <p className="mt-2 text-sm text-stone-700 leading-relaxed">
                    <span className="font-semibold text-stone-900">Why it is flagged: </span>
                    {defect.whatIsWrong}
                  </p>
                  <p className="mt-1.5 text-sm text-stone-700 leading-relaxed">
                    <span className="font-semibold text-stone-900">Registry action: </span>
                    {defect.registryAction}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Section 3: Try-First Practice Questions */}
          <section className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
            <div className="text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              03 · Try-First Practice Questions
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-stone-950">
              Check Your Registry Judgement
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              Choose an option for each question, then reveal the model answer to check your
              reasoning.
            </p>

            <div className="mt-6 space-y-6">
              {loadState.lesson.questions.map((question) => {
                const chosen = selectedAnswers[question.id] ?? '';
                const isRevealed = Boolean(revealedQuestions[question.id]);
                const isCorrect = chosen === question.correctOptionId;

                return (
                  <fieldset
                    key={question.id}
                    className="border border-stone-200 rounded-lg p-5 bg-[#FBF9F5]"
                  >
                    <legend className="font-serif text-base sm:text-lg font-semibold text-stone-950 px-1">
                      {question.prompt}
                    </legend>
                    <div className="mt-3 space-y-2.5">
                      {question.options.map((option) => {
                        const checked = chosen === option.id;
                        return (
                          <label
                            key={option.id}
                            className={`flex items-start gap-3 p-3 min-h-[44px] rounded-md border cursor-pointer transition-colors ${
                              checked
                                ? 'bg-white border-[#1E3A8A] text-stone-950'
                                : 'bg-white border-stone-200 text-stone-800 hover:border-stone-400'
                            }`}
                          >
                            <input
                              type="radio"
                              name={question.id}
                              value={option.id}
                              checked={checked}
                              onChange={() =>
                                setSelectedAnswers((prev) => ({
                                  ...prev,
                                  [question.id]: option.id,
                                }))
                              }
                              className="mt-1 shrink-0 accent-[#1E3A8A]"
                            />
                            <span className="text-sm leading-relaxed">{option.label}</span>
                          </label>
                        );
                      })}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={!chosen}
                        onClick={() =>
                          setRevealedQuestions((prev) => ({ ...prev, [question.id]: true }))
                        }
                        className="inline-flex items-center justify-center px-4 py-2 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors disabled:bg-stone-300 disabled:text-stone-600 disabled:cursor-not-allowed"
                      >
                        {isRevealed ? 'Answer Revealed' : 'Check Answer'}
                      </button>
                      {!chosen && (
                        <span className="text-xs text-stone-500">
                          Select an option first to reveal the explanation.
                        </span>
                      )}
                    </div>

                    {isRevealed && (
                      <div
                        role="status"
                        className={`mt-4 rounded-md p-4 text-sm border ${
                          isCorrect
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                            : 'bg-amber-50 border-amber-300 text-amber-950'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          {isCorrect ? (
                            <CheckCircle2
                              className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <AlertCircle
                              className="w-4 h-4 text-amber-700 mt-0.5 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <div>
                            <div className="font-semibold">
                              {isCorrect
                                ? 'Correct choice'
                                : 'Review the recommended registry practice'}
                            </div>
                            <p className="mt-1 text-xs sm:text-sm leading-relaxed">
                              {question.explanation}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </fieldset>
                );
              })}
            </div>
          </section>

          {/* Section 4: Resubmission Desk Checklist */}
          <section className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              <ClipboardCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>04 · Resubmission Verification Checklist</span>
            </div>
            <h2 className="mt-2 font-serif text-2xl font-semibold text-stone-950">
              Before Assigning a Case Number
            </h2>
            <p className="mt-2 text-sm text-stone-600">
              Tick off each step as you inspect the cured packet returned under{' '}
              <code className="font-mono text-stone-900">
                {loadState.lesson.scenario.intakeReference}
              </code>
              .
            </p>

            <ul className="mt-5 space-y-2.5">
              {loadState.lesson.resubmissionChecklist.map((item, idx) => {
                const isChecked = Boolean(checkedChecklist[idx]);
                return (
                  <li key={item}>
                    <label className="flex items-start gap-3 p-3 min-h-[44px] rounded-md border border-stone-200 hover:border-stone-400 cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() =>
                          setCheckedChecklist((prev) => ({ ...prev, [idx]: !prev[idx] }))
                        }
                        className="mt-1 shrink-0 accent-[#1E3A8A]"
                      />
                      <span
                        className={`text-sm leading-relaxed ${
                          isChecked ? 'line-through text-stone-500' : 'text-stone-800'
                        }`}
                      >
                        {item}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Bottom Navigation */}
          <div className="pt-4 border-t border-stone-200 flex flex-wrap items-center justify-between gap-4">
            <a
              href="#/courses"
              onClick={(event) => {
                event.preventDefault();
                onBackToCourses();
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] text-sm font-medium text-stone-900 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Return to Court Registry Essentials</span>
            </a>
            <a
              href="#/registry/new-case-filing"
              onClick={(event) => {
                event.preventDefault();
                onOpenFreeSample();
              }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#1E3A8A] hover:text-[#172E6E] min-h-[44px]"
            >
              <span>Review Free Sample: New Case Filing</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </article>
      )}
    </section>
  );
}
