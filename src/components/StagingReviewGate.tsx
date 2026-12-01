import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { Loader2, Lock, LogIn, LogOut, ShieldCheck, XCircle } from 'lucide-react';
import { auth, googleProvider } from '../firebase';

interface StagingReviewGateProps {
  siteName: string;
  children: ReactNode;
}

type GateState =
  | { status: 'checking_mode' }
  | { status: 'open_preview' }
  | { status: 'sign_in_required'; message: string }
  | { status: 'verifying_reviewer' }
  | { status: 'denied'; email: string | null; message: string }
  | { status: 'approved'; email: string | null };

export function StagingReviewGate({ siteName, children }: StagingReviewGateProps) {
  const [gateState, setGateState] = useState<GateState>({ status: 'checking_mode' });
  const [privateStagingEnabled, setPrivateStagingEnabled] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function checkStagingMode() {
      try {
        const res = await fetch('/api/staging/status', {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        if (!res.ok) {
          if (active) setGateState({ status: 'open_preview' });
          return;
        }
        const data = (await res.json()) as { privateStagingEnabled?: boolean };
        if (!active) return;

        if (data.privateStagingEnabled === true) {
          setPrivateStagingEnabled(true);
          setGateState({ status: 'verifying_reviewer' });
        } else {
          setPrivateStagingEnabled(false);
          setGateState({ status: 'open_preview' });
        }
      } catch {
        if (active) {
          setPrivateStagingEnabled(false);
          setGateState({ status: 'open_preview' });
        }
      }
    }

    void checkStagingMode();
    return () => {
      active = false;
    };
  }, []);

  const verifyCurrentReviewer = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
      setGateState({
        status: 'sign_in_required',
        message:
          'Sign in with an approved reviewer Google account to open this private staging preview.',
      });
      return;
    }

    setGateState({ status: 'verifying_reviewer' });
    try {
      const idToken = await currentUser.getIdToken();
      const res = await fetch('/api/staging/verify', {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
      });
      const data = (await res.json()) as {
        ok?: boolean;
        approved?: boolean;
        email?: string | null;
        message?: string;
      };

      if (res.ok && data.approved === true) {
        setGateState({
          status: 'approved',
          email: data.email ?? currentUser.email ?? null,
        });
        return;
      }

      if (res.status === 401) {
        setGateState({
          status: 'sign_in_required',
          message:
            data.message ??
            'Sign in with an approved reviewer Google account to continue.',
        });
        return;
      }

      setGateState({
        status: 'denied',
        email: data.email ?? currentUser.email ?? null,
        message:
          data.message ??
          'This Google account is not on the approved private staging reviewer list.',
      });
    } catch {
      setGateState({
        status: 'denied',
        email: currentUser.email ?? null,
        message: 'Could not verify reviewer access with the server. Please try again.',
      });
    }
  }, []);

  useEffect(() => {
    if (!privateStagingEnabled) return;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setAuthError(null);
      void verifyCurrentReviewer(nextUser);
    });
    return () => unsubscribe();
  }, [privateStagingEnabled, verifyCurrentReviewer]);

  const handleGoogleSignIn = async () => {
    if (authBusy) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      setAuthError(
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
    setAuthError(null);
    try {
      await signOut(auth);
    } catch {
      setAuthError('Could not sign out right now. Please try again.');
    } finally {
      setAuthBusy(false);
    }
  };

  if (gateState.status === 'open_preview') {
    return <>{children}</>;
  }

  if (gateState.status === 'approved') {
    return (
      <>
        <div className="bg-[#1E3A8A] text-white text-xs px-4 py-2">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                Private Staging Preview · Razorpay Test Mode · Approved reviewer:{' '}
                <strong className="font-semibold">{gateState.email ?? 'Verified'}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              disabled={authBusy}
              className="underline underline-offset-2 hover:text-stone-200 transition-colors"
            >
              Sign out
            </button>
          </div>
        </div>
        {children}
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#FBF9F5] text-[#1C1917] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg bg-white border border-stone-200 rounded-lg p-6 sm:p-8">
        {gateState.status === 'checking_mode' || gateState.status === 'verifying_reviewer' ? (
          <div className="text-center py-6" role="status">
            <Loader2
              className="w-6 h-6 text-[#1E3A8A] animate-spin mx-auto"
              aria-hidden="true"
            />
            <h1 className="mt-4 font-serif text-2xl font-semibold text-stone-950">
              Checking Private Staging Access
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              Verifying reviewer access for {siteName}.
            </p>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-[#1E3A8A]">
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Private Staging Preview · Approved Reviewers Only</span>
            </div>
            <h1 className="mt-3 font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-stone-950">
              {siteName}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-stone-700 leading-relaxed">
              {gateState.message}
            </p>

            {gateState.status === 'denied' && gateState.email && (
              <div className="mt-4 bg-[#F4F0E8] border border-stone-300/80 rounded-md p-3.5 text-xs text-stone-800">
                <div className="font-semibold text-stone-950">Signed-in account</div>
                <div className="mt-0.5 break-all">{gateState.email}</div>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="mt-4 bg-red-50 border border-red-300 rounded-md p-3.5 text-xs text-red-900 flex items-start gap-2"
              >
                <XCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={authBusy}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[44px] text-sm font-medium text-white bg-[#1E3A8A] rounded-md hover:bg-[#172E6E] transition-colors whitespace-nowrap disabled:opacity-60"
              >
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
                ) : (
                  <LogIn className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {gateState.status === 'denied' ? 'Switch Google Account' : 'Sign in with Google'}
                </span>
              </button>

              {gateState.status === 'denied' && (
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={authBusy}
                  className="inline-flex items-center justify-center gap-2 px-4 py-3 min-h-[44px] text-sm font-medium text-stone-800 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap disabled:opacity-60"
                >
                  <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
