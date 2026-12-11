import React, { useState } from 'react';
import { Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [showInstructions, setShowInstructions] = useState(false);

  if (isInstalled) {
    return null;
  }

  async function handleClick() {
    if (isInstallable) {
      await install();
      return;
    }
    setShowInstructions(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center gap-1.5 rounded-lg border border-blue-600/30 bg-blue-50 font-semibold text-blue-700 hover:bg-blue-100 whitespace-nowrap shrink-0 cursor-pointer dark:border-blue-500/40 dark:bg-blue-950/50 dark:text-blue-300 dark:hover:bg-blue-900/50 ${
          compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-xs'
        }`}
      >
        <Smartphone className="h-3.5 w-3.5 shrink-0" />
        <span>{isInstallable ? 'Install Phone App' : 'Install on Phone'}</span>
      </button>

      {showInstructions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Install AI Forex Scalper on Your Phone
                </h3>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Installs as a full-screen standalone app linked to your remote 24/5 Windows VPS.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowInstructions(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer dark:hover:bg-slate-800"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
                <li>
                  Open this page in <strong>Safari</strong> on your iPhone or iPad.
                </li>
                <li>
                  Tap the <strong>Share</strong> icon in the bottom toolbar.
                </li>
                <li>
                  Scroll down and tap <strong>Add to Home Screen</strong>, then tap{' '}
                  <strong>Add</strong>.
                </li>
              </ol>
            ) : (
              <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-slate-700 dark:text-slate-300">
                <li>
                  Open this URL on your {isAndroid ? 'Android phone' : 'Android phone in Chrome'}.
                </li>
                <li>
                  Tap the <strong>three-dot menu (⋮)</strong> in the top-right corner of Chrome.
                </li>
                <li>
                  Tap <strong>Add to Home screen</strong> or <strong>Install app</strong> to add the
                  standalone app icon to your phone.
                </li>
              </ol>
            )}

            <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              Need a standalone <code className="font-mono">.apk</code> installer file? Sign in and
              open <strong>Android APK Experience</strong> in the left sidebar to download the cloud
              GitHub Actions Capacitor APK builder.
            </div>

            <button
              type="button"
              onClick={() => setShowInstructions(false)}
              className="mt-5 w-full rounded-lg bg-slate-900 py-2 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer dark:bg-blue-600"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
