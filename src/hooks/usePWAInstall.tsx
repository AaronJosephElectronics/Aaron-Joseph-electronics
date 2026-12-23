import React, { useEffect, useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const PWA_COPY = {
  en: {
    installNow: 'Install App',
    getApp: 'Mobile App',
    installOnIos: 'Install on iOS',
    modalTitle: 'Use as an Android / Mobile App',
    androidIntro:
      'Install Aaron Joseph Electronics directly onto your phone home screen so it opens full-screen without a browser bar and works offline:',
    androidStep1: '1. If you opened this inside another app, tap ⋮ and choose "Open in Chrome".',
    androidStep2: '2. In Chrome, tap the ⋮ menu at the top right.',
    androidStep3: '3. Tap "Install app" or "Add to Home screen", then confirm.',
    iosStep1: '1. Tap the Share button in the Safari toolbar.',
    iosStep2: '2. Scroll down and tap "Add to Home Screen".',
    browserNote: 'You can keep using it normally in Chrome or launch the standalone app anytime.',
    gotIt: 'Got It',
    offlineBanner: 'Offline Mode — Calculators & saved workspace active',
  },
  ml: {
    installNow: 'ആപ്പ് ഇൻസ്റ്റാൾ',
    getApp: 'മൊബൈൽ ആപ്പ്',
    installOnIos: 'iOS-ൽ ഇൻസ്റ്റാൾ',
    modalTitle: 'ആൻഡ്രോയിഡ് / മൊബൈൽ ആപ്പായി ഉപയോഗിക്കുക',
    androidIntro:
      'ബ്രൗസർ ബാർ ഇല്ലാതെ ഫുൾ-സ്ക്രീനായും ഓഫ്‌ലൈനായും ഉപയോഗിക്കാൻ Aaron Joseph Electronics ഹോം സ്ക്രീനിലേക്ക് ചേർക്കുക:',
    androidStep1: '1. മറ്റൊരു ആപ്പിനുള്ളിലാണ് തുറന്നതെങ്കിൽ ⋮ ടാപ്പ് ചെയ്ത് "Open in Chrome" തിരഞ്ഞെടുക്കുക.',
    androidStep2: '2. Chrome-ന്റെ മുകളിൽ വലതുവശത്തുള്ള ⋮ മെനുവിൽ ടാപ്പ് ചെയ്യുക.',
    androidStep3: '3. "Install app" അല്ലെങ്കിൽ "Add to Home screen" തിരഞ്ഞെടുത്ത് ഉറപ്പാക്കുക.',
    iosStep1: '1. Safari ടൂൾബാറിലെ Share ബട്ടൺ ടാപ്പ് ചെയ്യുക.',
    iosStep2: '2. താഴേക്ക് സ്ക്രോൾ ചെയ്ത് "Add to Home Screen" ടാപ്പ് ചെയ്യുക.',
    browserNote: 'ബ്രൗസറിലും ഇൻസ്റ്റാൾ ചെയ്ത ആപ്പിലും ഒരേപോലെ ഉപയോഗിക്കാം.',
    gotIt: 'മനസ്സിലായി',
    offlineBanner: 'ഓഫ്‌ലൈൻ മോഡ് — കാൽക്കുലേറ്ററുകൾ പ്രവർത്തിക്കുന്നു',
  },
  hi: {
    installNow: 'ऐप इंस्टॉल करें',
    getApp: 'मोबाइल ऐप',
    installOnIos: 'iOS पर इंस्टॉल करें',
    modalTitle: 'Android / मोबाइल ऐप के रूप में चलाएं',
    androidIntro:
      'Aaron Joseph Electronics को अपने फ़ोन की होम स्क्रीन पर इंस्टॉल करें ताकि यह बिना ब्राउज़र बार के फुल-स्क्रीन और ऑफ़लाइन चले:',
    androidStep1: '1. यदि यह किसी अन्य ऐप के भीतर खुला है, तो ⋮ दबाएं और "Open in Chrome" चुनें।',
    androidStep2: '2. Chrome में ऊपर दाईं ओर ⋮ मेनू पर टैप करें।',
    androidStep3: '3. "Install app" या "Add to Home screen" पर टैप करके पुष्टि करें।',
    iosStep1: '1. Safari टूलबार में Share बटन दबाएं।',
    iosStep2: '2. नीचे स्क्रॉल करें और "Add to Home Screen" चुनें।',
    browserNote: 'आप इसे सामान्य ब्राउज़र में या इंस्टॉल किए गए मोबाइल ऐप दोनों तरह से चला सकते हैं।',
    gotIt: 'समझ गया',
    offlineBanner: 'ऑफ़लाइन मोड — कैलकुलेटर और सेव डेटा सक्रिय',
  },
} as const;

let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<(prompt: BeforeInstallPromptEvent | null) => void>();

function setSharedDeferredPrompt(prompt: BeforeInstallPromptEvent | null) {
  cachedDeferredPrompt = prompt;
  promptListeners.forEach((listener) => listener(prompt));
}

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    setSharedDeferredPrompt(e as BeforeInstallPromptEvent);
  });
  window.addEventListener('appinstalled', () => {
    setSharedDeferredPrompt(null);
  });
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => cachedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const userAgent = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(userAgent));
    setIsAndroid(/android/.test(userAgent));

    const listener = (prompt: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(prompt);
    };
    promptListeners.add(listener);
    // Sync in case prompt arrived before effect ran
    setDeferredPrompt(cachedDeferredPrompt);

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setSharedDeferredPrompt(null);
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      promptListeners.delete(listener);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  const install = async () => {
    const promptEvent = cachedDeferredPrompt;
    if (!promptEvent) return false;
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setSharedDeferredPrompt(null);
      return true;
    }
    setSharedDeferredPrompt(null);
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    isAndroid,
    install,
  };
}

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { language } = useLanguage();
  const copy = PWA_COPY[language];
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  const buttonLabel = isInstallable ? copy.installNow : isIOS ? copy.installOnIos : copy.getApp;

  return (
    <>
      <button
        type="button"
        onClick={() => void handleClick()}
        data-testid={compact ? 'pwa-install-nav-btn' : 'pwa-install-btn'}
        className={
          compact
            ? 'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0'
            : 'inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-900 bg-amber-100/90 hover:bg-amber-200/90 border border-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0'
        }
      >
        {isInstallable ? (
          <Download className="w-3.5 h-3.5 text-[#B94B0C]" aria-hidden="true" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 text-[#B94B0C]" aria-hidden="true" />
        )}
        <span>{buttonLabel}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-title"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6 border border-slate-200 shadow-xl text-left">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 id="pwa-install-title" className="text-base font-bold text-slate-900">
                {copy.modalTitle}
              </h3>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="p-1 text-slate-500 hover:text-slate-900 rounded"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mb-3">
              {copy.androidIntro}
            </p>

            {isIOS ? (
              <div className="space-y-2 rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs sm:text-sm text-slate-700">
                <p>{copy.iosStep1}</p>
                <p>{copy.iosStep2}</p>
              </div>
            ) : (
              <div className="space-y-2 rounded-lg bg-slate-50 border border-slate-200 p-3.5 text-xs sm:text-sm text-slate-700">
                <p>{copy.androidStep1}</p>
                <p>{copy.androidStep2}</p>
                <p>{copy.androidStep3}</p>
              </div>
            )}

            <p className="mt-3 text-xs text-slate-500 leading-relaxed">{copy.browserNote}</p>

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 w-full rounded-lg bg-slate-900 hover:bg-[#D95D16] py-2.5 text-xs font-semibold text-white transition-colors"
            >
              {copy.gotIt}
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export function useOnlineStatus() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  return isOnline;
}

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  const { language } = useLanguage();
  const copy = PWA_COPY[language];

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-slate-900 border border-amber-500/60 px-3.5 py-2 text-xs font-medium text-amber-300 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{copy.offlineBanner}</span>
    </div>
  );
};
