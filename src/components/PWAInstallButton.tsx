import { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
      >
        <Download className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 min-h-[40px] text-xs font-medium text-stone-800 bg-white border border-stone-300 rounded-md hover:bg-stone-100 transition-colors whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1E3A8A]"
        >
          <Smartphone className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" aria-hidden="true" />
          <span>Install App</span>
        </button>

        {showIOSGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-heading"
            className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4"
          >
            <div className="w-full max-w-sm rounded-lg bg-[#FBF9F5] border border-stone-300 p-6 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <h2 id="ios-install-heading" className="font-serif text-xl font-semibold text-stone-950">
                  Install on iPhone or iPad
                </h2>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close installation guide"
                  className="inline-flex items-center justify-center w-9 h-9 rounded-md text-stone-600 hover:bg-stone-200"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
              <ol className="mt-4 space-y-2.5 text-sm text-stone-700 leading-relaxed">
                <li>1. Tap the <strong>Share</strong> icon in Safari’s toolbar.</li>
                <li>2. Scroll down and select <strong>Add to Home Screen</strong>.</li>
                <li>3. Only eligible public published revisions saved for offline reading are stored locally; private drafts and sessions stay out of shared caches.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-md bg-[#1E3A8A] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#172E6E] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 sm:right-auto z-40 inline-flex items-center gap-2 rounded-md border border-amber-400 bg-amber-950 px-3.5 py-2.5 text-xs font-medium text-amber-50 shadow-lg"
    >
      <WifiOff className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
      <span>Offline Mode — Only saved eligible public revisions and local practice tools are active.</span>
    </div>
  );
}
