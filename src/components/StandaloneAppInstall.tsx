import React, { useState } from 'react';
import { Download, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export type StandaloneAppId = 'esp' | 'led';

const ORIGINAL_PHOTO_SRC = '/assets/aistudio/IMG_20261223_211936_90f9edb5.jpg';

export const STANDALONE_APP_META: Record<
  StandaloneAppId,
  {
    name: string;
    path: string;
    view: 'st-joseph-esp' | 'st-joseph-led';
    manifestPath: string;
    icon512: string;
  }
> = {
  esp: {
    name: 'St. Joseph ESP',
    path: '/st-joseph-esp',
    view: 'st-joseph-esp',
    manifestPath: '/manifest-st-joseph-esp.json',
    icon512: '/st-joseph-esp-512.png',
  },
  led: {
    name: 'St. Joseph LED',
    path: '/st-joseph-led',
    view: 'st-joseph-led',
    manifestPath: '/manifest-st-joseph-led.json',
    icon512: '/st-joseph-led-512.png',
  },
};

interface StandaloneAppIconProps {
  app: StandaloneAppId;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Displays the user's unmodified photo directly on a clean layout
 * with the bold app name underneath in the exact AJE logo blue (#075985).
 */
export const StandaloneAppIcon: React.FC<StandaloneAppIconProps> = ({ app, size = 'md' }) => {
  const meta = STANDALONE_APP_META[app];
  const frameClass =
    size === 'sm'
      ? 'w-16 h-16 p-1.5 rounded-xl gap-0.5'
      : size === 'lg'
        ? 'w-28 h-28 p-2 rounded-2xl gap-1'
        : 'w-20 h-20 p-1.5 rounded-2xl gap-0.5';

  const imgClass =
    size === 'sm' ? 'w-10 h-10' : size === 'lg' ? 'w-[74px] h-[74px]' : 'w-12 h-12';

  const textClass =
    size === 'sm'
      ? 'text-[7.5px] leading-none'
      : size === 'lg'
        ? 'text-[11px] leading-tight'
        : 'text-[8.5px] leading-none';

  return (
    <div
      className={`${frameClass} flex flex-col items-center justify-center shrink-0 select-none`}
      aria-label={`${meta.name} app icon`}
    >
      <img
        src={ORIGINAL_PHOTO_SRC}
        alt={meta.name}
        className={`${imgClass} object-contain shrink-0`}
      />
      <span className={`${textClass} font-bold text-[#075985] tracking-tight whitespace-nowrap`}>
        {meta.name}
      </span>
    </div>
  );
};

interface StandaloneAppInstallButtonProps {
  app: StandaloneAppId;
  /** Optional handler to open the app's dedicated page so its standalone manifest loads. */
  onOpenAppPage?: () => void;
  /** True when rendered directly inside the standalone app's own route. */
  isActiveRoute?: boolean;
  className?: string;
}

export const StandaloneAppInstallButton: React.FC<StandaloneAppInstallButtonProps> = ({
  app,
  onOpenAppPage,
  isActiveRoute = false,
  className = '',
}) => {
  const meta = STANDALONE_APP_META[app];
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showModal, setShowModal] = useState(false);

  if (isInstalled && isActiveRoute) {
    return null;
  }

  const handleClick = async () => {
    // On the standalone app's own route, launch the native browser install immediately in 1 click.
    if (isActiveRoute) {
      if (isInstallable) {
        const accepted = await install();
        if (!accepted) {
          setShowModal(true);
        }
        return;
      }
      setShowModal(true);
      return;
    }

    // From the home page, open the standalone app's own route so Chrome binds the native
    // install prompt directly to St. Joseph ESP / St. Joseph LED (not the main AJE app).
    if (typeof window !== 'undefined') {
      window.location.assign(meta.path);
      return;
    }

    if (onOpenAppPage) {
      onOpenAppPage();
    } else {
      setShowModal(true);
    }
  };

  const buttonStyle =
    isActiveRoute && isInstallable
      ? 'text-white bg-[#075985] hover:bg-[#0C4A6E] border-[#075985]'
      : 'text-[#075985] bg-white hover:bg-[#F0F9FF] border-[#075985]/30';

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-sm font-semibold border rounded-lg transition-colors whitespace-nowrap ${buttonStyle} ${className}`}
      >
        <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
        <span>Install App</span>
      </button>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={`install-${app}-title`}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 border border-slate-200 shadow-xl text-left space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <StandaloneAppIcon app={app} size="sm" />
                <div>
                  <h3
                    id={`install-${app}-title`}
                    className="text-base font-bold text-[#1F2328]"
                  >
                    Install {meta.name}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Standalone App · Aaron Joseph Electronics
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                aria-label="Close install instructions"
                className="p-1 text-slate-500 hover:text-slate-900 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {!isActiveRoute && onOpenAppPage && (
              <div className="rounded-lg bg-[#F0F9FF] border border-[#075985]/20 p-3 text-xs text-slate-700 leading-relaxed space-y-2.5">
                <p>
                  Open the dedicated <strong>{meta.name}</strong> page first so your phone installs it with the <strong>{meta.name}</strong> name and icon.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    onOpenAppPage();
                  }}
                  className="w-full rounded-lg bg-[#075985] hover:bg-[#0C4A6E] py-2 text-xs font-semibold text-white transition-colors"
                >
                  Open {meta.name} Page to Install
                </button>
              </div>
            )}

            {isIOS ? (
              <div className="space-y-1.5 rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                <p className="font-semibold text-slate-900">On iPhone / iPad (Safari):</p>
                <p>1. Tap the <strong>Share</strong> button in the toolbar.</p>
                <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
                <p>3. Confirm <strong>{meta.name}</strong> and tap <strong>Add</strong>.</p>
              </div>
            ) : (
              <div className="space-y-1.5 rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                <p className="font-semibold text-slate-900">On Android (Chrome):</p>
                <p>1. Open the <strong>⋮</strong> menu in the top right of Chrome.</p>
                <p>2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
                <p>3. Confirm to place <strong>{meta.name}</strong> on your home screen.</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="w-full rounded-lg bg-slate-900 hover:bg-[#075985] py-2.5 text-xs font-semibold text-white transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </>
  );
};
