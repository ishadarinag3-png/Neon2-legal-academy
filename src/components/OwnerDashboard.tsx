import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Copy,
  ExternalLink,
  Lock,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { auth, firebaseProjectInfo, googleProvider } from '../firebase';
import {
  checkOwnerRole,
  HOMEPAGE_HEADING_MAX_LENGTH,
  HOMEPAGE_HEADING_MIN_LENGTH,
  HOMEPAGE_INTRO_MAX_LENGTH,
  HOMEPAGE_INTRO_MIN_LENGTH,
  saveSiteSettings,
  SITE_NAME_MAX_LENGTH,
  SITE_NAME_MIN_LENGTH,
  validateHomepageHeading,
  validateHomepageIntro,
  validateSiteName,
  type OwnerAccessStatus,
  type SiteSettingsRecord,
} from '../lib/siteSettings';

interface OwnerDashboardProps {
  siteSettings: SiteSettingsRecord;
  onSettingsSaved?: (nextSettings: SiteSettingsRecord) => void;
  onNavigateHome: () => void;
}

function formatReadableError(error: unknown): string {
  if (!(error instanceof Error)) {
    return 'Unable to complete the request. Please try again.';
  }

  try {
    const parsed = JSON.parse(error.message) as { error?: string };
    if (parsed.error) {
      if (parsed.error.toLowerCase().includes('permission')) {
        return 'Permission denied by Firestore security rules. Only a verified Owner account can change site settings.';
      }
      if (parsed.error.toLowerCase().includes('quota')) {
        return 'Firestore daily quota exceeded. Please try again tomorrow or upgrade the project plan.';
      }
      return parsed.error;
    }
  } catch {
    // Standard non-JSON Error message
  }

  return error.message;
}

export function OwnerDashboard({
  siteSettings,
  onSettingsSaved,
  onNavigateHome,
}: OwnerDashboardProps) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [checkingRole, setCheckingRole] = useState(false);
  const [ownerStatus, setOwnerStatus] = useState<OwnerAccessStatus | null>(null);
  const [roleError, setRoleError] = useState<string | null>(null);

  const [siteNameInput, setSiteNameInput] = useState(siteSettings.siteName);
  const [headingInput, setHeadingInput] = useState(siteSettings.homepageHeading);
  const [introInput, setIntroInput] = useState(siteSettings.homepageIntro);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [copiedUid, setCopiedUid] = useState(false);

  useEffect(() => {
    setSiteNameInput(siteSettings.siteName);
    setHeadingInput(siteSettings.homepageHeading);
    setIntroInput(siteSettings.homepageIntro);
  }, [siteSettings.siteName, siteSettings.homepageHeading, siteSettings.homepageIntro]);

  const verifyOwnerAccess = useCallback(async (activeUser: User | null) => {
    if (!activeUser) {
      setOwnerStatus(null);
      setRoleError(null);
      return;
    }

    setCheckingRole(true);
    setRoleError(null);
    try {
      const status = await checkOwnerRole(activeUser.uid);
      setOwnerStatus(status);
    } catch (error) {
      setOwnerStatus({ isOwner: false, roleDocExists: false, roleValue: null });
      setRoleError(formatReadableError(error));
    } finally {
      setCheckingRole(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      setAuthError(null);
      setSaveMessage(null);
      setSaveError(null);
      void verifyOwnerAccess(nextUser);
    });
    return () => unsubscribe();
  }, [verifyOwnerAccess]);

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code =
        error && typeof error === 'object' && 'code' in error
          ? String((error as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in was canceled before completion.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'The sign-in popup was blocked by your browser. Please allow popups and try again.'
        );
      } else {
        setAuthError(formatReadableError(error));
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setAuthError(null);
    setSaveMessage(null);
    setSaveError(null);
    try {
      await signOut(auth);
    } catch (error) {
      setAuthError(formatReadableError(error));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      await navigator.clipboard.writeText(user.uid);
      setCopiedUid(true);
      window.setTimeout(() => setCopiedUid(false), 2000);
    } catch {
      // Fallback: user can still highlight and copy the UID directly
    }
  };

  const siteNameValidation = validateSiteName(siteNameInput);
  const headingValidation = validateHomepageHeading(headingInput);
  const introValidation = validateHomepageIntro(introInput);
  const allValid = siteNameValidation.valid && headingValidation.valid && introValidation.valid;

  const hasUnsavedChanges =
    siteNameInput.trim() !== siteSettings.siteName ||
    headingInput.trim() !== siteSettings.homepageHeading ||
    introInput.replace(/\r\n/g, '\n').trim() !== siteSettings.homepageIntro;

  const isVerifiedOwner = Boolean(user && user.emailVerified && ownerStatus?.isOwner);

  const handleSaveSettings = async (event: FormEvent) => {
    event.preventDefault();
    setSaveMessage(null);
    setSaveError(null);

    if (!siteNameValidation.valid) {
      setSaveError(siteNameValidation.error);
      return;
    }
    if (!headingValidation.valid) {
      setSaveError(headingValidation.error);
      return;
    }
    if (!introValidation.valid) {
      setSaveError(introValidation.error);
      return;
    }

    setSaving(true);
    try {
      const saved = await saveSiteSettings(
        {
          siteName: siteNameInput,
          homepageHeading: headingInput,
          homepageIntro: introInput,
        },
        siteSettings
      );
      setSiteNameInput(saved.siteName);
      setHeadingInput(saved.homepageHeading);
      setIntroInput(saved.homepageIntro);
      onSettingsSaved?.(saved);
      setSaveMessage(
        `Saved site settings for "${saved.siteName}" to Firestore. Refresh the page or return to Home to verify persistence.`
      );
    } catch (error) {
      setSaveError(formatReadableError(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <a
        href="#/"
        onClick={(event) => {
          event.preventDefault();
          onNavigateHome();
        }}
        className="inline-flex items-center gap-2 text-sm font-medium text-stone-600 hover:text-stone-950 transition-colors mb-8 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A]"
      >
        <ArrowLeft className="w-4 h-4" aria-hidden="true" />
        <span>Back to {siteSettings.siteName} Home</span>
      </a>

      <div className="text-xs font-medium tracking-widest uppercase text-stone-500 mb-3">
        Owner Administration · Firebase Auth &amp; Firestore
      </div>

      <h1 className="font-serif text-3xl sm:text-5xl font-semibold tracking-tight text-stone-950 text-balance leading-tight">
        Owner Dashboard
      </h1>

      <p className="mt-4 text-base text-stone-700 leading-relaxed max-w-2xl">
        Manage public site settings with Google authentication and Firestore security rules.
        Signing in alone never grants Owner access—an explicit Owner role record is required in
        Firestore.
      </p>

      {/* Current Public Values Summary */}
      <div className="mt-8 bg-[#F4F0E8] border border-stone-200 rounded-lg px-5 py-4 space-y-2 text-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="text-stone-600">Current public site name: </span>
            <strong className="font-semibold text-stone-950">{siteSettings.siteName}</strong>
          </div>
          <div className="text-xs text-stone-600 tabular-nums">
            {siteSettings.updatedAt
              ? `Last saved ${siteSettings.updatedAt.toLocaleString()}`
              : 'Using default homepage text'}
          </div>
        </div>
        <div className="pt-2 border-t border-stone-300/70 text-xs sm:text-sm text-stone-700">
          <span className="text-stone-600">Homepage heading: </span>
          <span className="text-stone-900">{siteSettings.homepageHeading}</span>
        </div>
      </div>

      {!authReady ? (
        <div className="mt-8 bg-white border border-stone-200 rounded-lg p-8 text-sm text-stone-600">
          Checking sign-in status...
        </div>
      ) : !user ? (
        /* Signed-Out State */
        <div className="mt-8 bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <Lock className="w-5 h-5 text-[#1E3A8A] mt-1 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="font-serif text-2xl font-medium text-stone-950">
                Sign in with Google
              </h2>
              <p className="mt-2 text-sm sm:text-base text-stone-700 leading-relaxed max-w-xl">
                Signed-out visitors can browse the public homepage, but cannot change site
                settings. Sign in with your Google account to verify whether it has been assigned
                the Owner role.
              </p>

              {authError && (
                <p
                  role="alert"
                  className="mt-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-3"
                >
                  {authError}
                </p>
              )}

              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={authBusy}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] disabled:opacity-60 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  <span>{authBusy ? 'Signing in...' : 'Sign in with Google'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {/* Account & Role Status Card */}
          <div className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-stone-200">
              <div>
                <div className="text-xs font-medium uppercase tracking-widest text-stone-500">
                  Signed-In Account
                </div>
                <div className="mt-1 text-base font-semibold text-stone-950">
                  {user.email ?? 'Google Account'}
                </div>
                <div className="mt-1 text-xs text-stone-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>
                    Role:{' '}
                    <strong className="font-semibold text-stone-900">
                      {checkingRole
                        ? 'Checking Firestore...'
                        : isVerifiedOwner
                          ? 'Verified Owner'
                          : 'Standard Signed-In Account (No Owner Access)'}
                    </strong>
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Email verified: {user.emailVerified ? 'Yes' : 'No'}</span>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => void verifyOwnerAccess(user)}
                  disabled={checkingRole}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-stone-800 border border-stone-300 rounded-md hover:bg-stone-100 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${checkingRole ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>Re-check Role</span>
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={authBusy}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-stone-800 border border-stone-300 rounded-md hover:bg-stone-100 disabled:opacity-60 transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {/* UID Copy Row */}
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-stone-50 border border-stone-200 rounded-md px-4 py-3">
              <div className="min-w-0">
                <div className="text-xs text-stone-500">Your Firebase Auth User UID</div>
                <code className="block mt-0.5 text-xs sm:text-sm font-mono text-stone-900 break-all">
                  {user.uid}
                </code>
              </div>
              <button
                type="button"
                onClick={handleCopyUid}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap shrink-0"
              >
                {copiedUid ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                    <span>Copied UID</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Copy UID</span>
                  </>
                )}
              </button>
            </div>

            {roleError && (
              <p
                role="alert"
                className="mt-4 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-3"
              >
                {roleError}
              </p>
            )}
          </div>

          {isVerifiedOwner ? (
            /* Owner Settings Form: Site Name + Homepage Heading + Homepage Introduction (Stage 2B) */
            <form
              onSubmit={handleSaveSettings}
              className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8"
            >
              <div className="flex items-start gap-3 pb-5 border-b border-stone-200">
                <ShieldCheck className="w-5 h-5 text-[#1E3A8A] mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-serif text-2xl font-medium text-stone-950">
                    Site Settings
                  </h2>
                  <p className="mt-1 text-sm text-stone-600">
                    Edit the Site name, Homepage heading, and Homepage introduction in plain
                    English. Saving updates Firestore and preserves your existing site name unless
                    you change it below.
                  </p>
                </div>
              </div>

              <div className="mt-6 space-y-6 max-w-2xl">
                {/* Field 1: Site name */}
                <div>
                  <label
                    htmlFor="site-name-input"
                    className="block text-sm font-medium text-stone-900"
                  >
                    Site name
                  </label>
                  <input
                    id="site-name-input"
                    type="text"
                    value={siteNameInput}
                    onChange={(event) => {
                      setSiteNameInput(event.target.value);
                      setSaveMessage(null);
                      setSaveError(null);
                    }}
                    minLength={SITE_NAME_MIN_LENGTH}
                    maxLength={SITE_NAME_MAX_LENGTH}
                    required
                    placeholder="Legal Academy"
                    className="mt-2 block w-full rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-950 placeholder:text-stone-400 focus:border-[#1E3A8A] focus:outline-2 focus:outline-offset-0 focus:outline-[#1E3A8A]"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                    <span>
                      {SITE_NAME_MIN_LENGTH}–{SITE_NAME_MAX_LENGTH} characters, single line.
                    </span>
                    <span className="tabular-nums">
                      {siteNameInput.trim().length} / {SITE_NAME_MAX_LENGTH}
                    </span>
                  </div>
                  {!siteNameValidation.valid && siteNameInput.length > 0 && (
                    <p
                      role="alert"
                      className="mt-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2"
                    >
                      {siteNameValidation.error}
                    </p>
                  )}
                </div>

                {/* Field 2: Homepage heading */}
                <div>
                  <label
                    htmlFor="homepage-heading-input"
                    className="block text-sm font-medium text-stone-900"
                  >
                    Homepage heading
                  </label>
                  <input
                    id="homepage-heading-input"
                    type="text"
                    value={headingInput}
                    onChange={(event) => {
                      setHeadingInput(event.target.value);
                      setSaveMessage(null);
                      setSaveError(null);
                    }}
                    minLength={HOMEPAGE_HEADING_MIN_LENGTH}
                    maxLength={HOMEPAGE_HEADING_MAX_LENGTH}
                    required
                    placeholder="Practical training for court registry filing, legal drafting, and case law research."
                    className="mt-2 block w-full rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-950 placeholder:text-stone-400 focus:border-[#1E3A8A] focus:outline-2 focus:outline-offset-0 focus:outline-[#1E3A8A]"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                    <span>
                      Plain English text, {HOMEPAGE_HEADING_MIN_LENGTH}–
                      {HOMEPAGE_HEADING_MAX_LENGTH} characters.
                    </span>
                    <span className="tabular-nums">
                      {headingInput.trim().length} / {HOMEPAGE_HEADING_MAX_LENGTH}
                    </span>
                  </div>
                  {!headingValidation.valid && headingInput.length > 0 && (
                    <p
                      role="alert"
                      className="mt-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2"
                    >
                      {headingValidation.error}
                    </p>
                  )}
                </div>

                {/* Field 3: Homepage introduction */}
                <div>
                  <label
                    htmlFor="homepage-intro-input"
                    className="block text-sm font-medium text-stone-900"
                  >
                    Homepage introduction
                  </label>
                  <textarea
                    id="homepage-intro-input"
                    rows={4}
                    value={introInput}
                    onChange={(event) => {
                      setIntroInput(event.target.value);
                      setSaveMessage(null);
                      setSaveError(null);
                    }}
                    minLength={HOMEPAGE_INTRO_MIN_LENGTH}
                    maxLength={HOMEPAGE_INTRO_MAX_LENGTH}
                    required
                    className="mt-2 block w-full rounded-md border border-stone-300 bg-white px-3.5 py-2.5 text-base text-stone-950 placeholder:text-stone-400 leading-relaxed focus:border-[#1E3A8A] focus:outline-2 focus:outline-offset-0 focus:outline-[#1E3A8A]"
                  />
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                    <span>
                      Plain English text, {HOMEPAGE_INTRO_MIN_LENGTH}–{HOMEPAGE_INTRO_MAX_LENGTH}{' '}
                      characters.
                    </span>
                    <span className="tabular-nums">
                      {introInput.replace(/\r\n/g, '\n').trim().length} /{' '}
                      {HOMEPAGE_INTRO_MAX_LENGTH}
                    </span>
                  </div>
                  {!introValidation.valid && introInput.length > 0 && (
                    <p
                      role="alert"
                      className="mt-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-md px-3 py-2"
                    >
                      {introValidation.error}
                    </p>
                  )}
                </div>
              </div>

              {saveError && (
                <p
                  role="alert"
                  className="mt-5 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md px-4 py-3 max-w-2xl"
                >
                  {saveError}
                </p>
              )}

              {saveMessage && (
                <p
                  role="status"
                  className="mt-5 text-sm text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-md px-4 py-3 max-w-2xl"
                >
                  {saveMessage}
                </p>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="submit"
                  disabled={saving || !allValid || !hasUnsavedChanges}
                  className="inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] disabled:opacity-50 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
                >
                  {saving ? 'Saving...' : 'Save Settings'}
                </button>

                {hasUnsavedChanges && (
                  <button
                    type="button"
                    onClick={() => {
                      setSiteNameInput(siteSettings.siteName);
                      setHeadingInput(siteSettings.homepageHeading);
                      setIntroInput(siteSettings.homepageIntro);
                      setSaveError(null);
                      setSaveMessage(null);
                    }}
                    disabled={saving}
                    className="inline-flex items-center justify-center px-4 py-2.5 text-sm font-medium text-stone-800 border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap"
                  >
                    Reset
                  </button>
                )}
              </div>
            </form>
          ) : (
            /* Signed-in Non-Owner Instructions */
            <div className="bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
              <div className="flex items-start gap-3 pb-5 border-b border-stone-200">
                <Lock className="w-5 h-5 text-stone-700 mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h2 className="font-serif text-2xl font-medium text-stone-950">
                    Owner Access Required
                  </h2>
                  <p className="mt-1 text-sm text-stone-700 leading-relaxed">
                    This Google account is signed in, but it does not have an Owner record in
                    Firestore. Both this interface and Firestore security rules block non-owners
                    from modifying site settings.
                  </p>
                </div>
              </div>

              <div className="mt-6">
                <h3 className="text-sm font-semibold text-stone-950">
                  How to grant the first Owner role in Firebase Console
                </h3>
                <ol className="mt-4 space-y-3 text-sm text-stone-700 leading-relaxed">
                  <li className="flex items-start gap-3">
                    <span className="font-semibold tabular-nums text-[#1E3A8A] shrink-0">01.</span>
                    <span>
                      Open Firestore for project{' '}
                      <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">
                        {firebaseProjectInfo.projectId}
                      </code>{' '}
                      (database{' '}
                      <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">
                        {firebaseProjectInfo.firestoreDatabaseId}
                      </code>
                      ).
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-semibold tabular-nums text-[#1E3A8A] shrink-0">02.</span>
                    <span>
                      Select <strong>Start collection</strong> and enter Collection ID:{' '}
                      <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">
                        owners
                      </code>
                      .
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-semibold tabular-nums text-[#1E3A8A] shrink-0">03.</span>
                    <span>
                      Set <strong>Document ID</strong> to your exact Firebase Auth User UID shown
                      above (
                      <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">
                        {user.uid}
                      </code>
                      ).
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-semibold tabular-nums text-[#1E3A8A] shrink-0">04.</span>
                    <span>
                      Add field{' '}
                      <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">
                        role
                      </code>{' '}
                      (type: <strong>string</strong>) with value{' '}
                      <code className="font-mono text-xs bg-stone-100 px-1.5 py-0.5 rounded">
                        owner
                      </code>
                      , then click <strong>Save</strong>.
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="font-semibold tabular-nums text-[#1E3A8A] shrink-0">05.</span>
                    <span>
                      Return here and click <strong>Re-check Role</strong> above to unlock the Site
                      Settings form.
                    </span>
                  </li>
                </ol>

                <div className="mt-6 pt-5 border-t border-stone-200 flex flex-wrap items-center gap-4">
                  <a
                    href={firebaseProjectInfo.firestoreConsoleUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap"
                  >
                    <span>Open Firestore Database in Firebase Console</span>
                    <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => void verifyOwnerAccess(user)}
                    disabled={checkingRole}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-stone-900 border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${checkingRole ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Re-check Role</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
