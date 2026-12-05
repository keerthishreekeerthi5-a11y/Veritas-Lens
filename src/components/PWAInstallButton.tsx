import { useState } from 'react';
import { Check, Copy, Download, MonitorSmartphone, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  // Automatically suppress when already running as an installed standalone PWA
  if (isInstalled) {
    return null;
  }

  const isInIframe =
    typeof window !== 'undefined' &&
    (() => {
      try {
        return window.self !== window.top;
      } catch {
        return true;
      }
    })();

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted contexts
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        title="Install Veritas Lens app"
        aria-label="Install Veritas Lens app"
        className="p-1.5 sm:px-3 sm:py-2 text-sm font-medium text-[#9A3412] bg-[#FFF3E8] hover:bg-[#FDE6D2] border border-[#F3D2B8] rounded-lg transition-colors whitespace-nowrap shrink-0 inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C2410C]"
      >
        {isIOS ? (
          <Smartphone className="h-4 w-4 shrink-0" />
        ) : (
          <Download className="h-4 w-4 shrink-0" />
        )}
        <span className="hidden sm:inline">Install App</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-stone-950/40 backdrop-blur-[1px] p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-[#FFFDF9] border border-[#E6DDD0] p-6 shadow-xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/assets/aistudio/image_1fd03660.png"
                  alt="Veritas Lens icon"
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 rounded-xl object-cover ring-1 ring-[#E6DDD0]"
                />
                <div>
                  <h3 className="font-display text-lg font-semibold text-stone-900">
                    Install Veritas Lens
                  </h3>
                  <p className="text-xs text-stone-500">
                    {isIOS
                      ? 'Add to your iPhone or iPad Home Screen'
                      : 'Install as a full-screen mobile or desktop app'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1.5 text-stone-400 hover:text-stone-900 rounded-lg hover:bg-[#F4EFE6]"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            {isInIframe && (
              <div className="rounded-xl bg-[#FAF5EC] border border-[#E6DDD0] p-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5 text-sm text-stone-700 leading-relaxed">
                  <MonitorSmartphone className="h-4.5 w-4.5 text-[#C2410C] shrink-0 mt-0.5" />
                  <p>
                    Browsers block one-tap app installation inside embedded previews. Open this app directly in its own browser tab on your phone or computer to install it.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="w-full py-2 px-3 text-xs font-medium text-[#9A3412] bg-[#FFFDF9] hover:bg-[#FFF3E8] border border-[#E6DDD0] rounded-lg transition-colors inline-flex items-center justify-center gap-1.5"
                >
                  {copiedUrl ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#15803D]" />
                      <span className="text-[#15803D]">App link copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy app link to open on phone</span>
                    </>
                  )}
                </button>
              </div>
            )}

            {isIOS ? (
              <ol className="space-y-3 text-sm text-stone-700 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#C2410C] mt-0.5">01</span>
                  <span>
                    Open Veritas Lens in <strong className="text-stone-900">Safari</strong> on your iPhone or iPad.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#C2410C] mt-0.5">02</span>
                  <span>
                    Tap the{' '}
                    <strong className="text-stone-900 inline-flex items-center gap-1">
                      Share <Share className="h-3.5 w-3.5 inline" />
                    </strong>{' '}
                    button in Safari&apos;s bottom bar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#C2410C] mt-0.5">03</span>
                  <span>
                    Scroll down and tap <strong className="text-stone-900">Add to Home Screen</strong>, then tap <strong className="text-stone-900">Add</strong>.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-sm text-stone-700 leading-relaxed">
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#C2410C] mt-0.5">01</span>
                  <span>
                    <strong className="text-stone-900">Android (Chrome):</strong> Open the app URL, tap the menu <strong className="text-stone-900">⋮</strong>, and choose <strong className="text-stone-900">Install app</strong> or <strong className="text-stone-900">Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#C2410C] mt-0.5">02</span>
                  <span>
                    <strong className="text-stone-900">iPhone / iPad (Safari):</strong> Tap <strong className="text-stone-900">Share</strong> and select <strong className="text-stone-900">Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="font-mono text-xs font-semibold text-[#C2410C] mt-0.5">03</span>
                  <span>
                    <strong className="text-stone-900">Desktop (Chrome / Edge):</strong> Click the install icon in the browser address bar or click <strong className="text-stone-900">Install App</strong> when opened directly.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full py-2.5 text-sm font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-xl transition-colors"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}
