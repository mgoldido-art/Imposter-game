/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const PWA_MSG = {
  STATE: 'imposter:pwa-state',
  INSTALLED: 'imposter:pwa-installed',
  READY: 'imposter:pwa-ready',
  INSTALL: 'imposter:pwa-install',
} as const;

function isStandaloneMode(): boolean {
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true
    );
  } catch {
    return false;
  }
}

export default function App() {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const deferredPromptRef = useRef<BeforeInstallPromptEvent | null>(null);

  const postToIframe = (payload: { type: string; available?: boolean }) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    win.postMessage(payload, window.location.origin);
  };

  useEffect(() => {
    const syncState = () => {
      postToIframe({
        type: PWA_MSG.STATE,
        available: !isStandaloneMode() && Boolean(deferredPromptRef.current),
      });
    };

    const onBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      deferredPromptRef.current = e as BeforeInstallPromptEvent;
      syncState();
    };

    const onAppInstalled = () => {
      deferredPromptRef.current = null;
      postToIframe({ type: PWA_MSG.INSTALLED });
    };

    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (event.source !== iframeRef.current?.contentWindow) return;
      const data = event.data as { type?: string } | null;
      if (!data || typeof data.type !== 'string') return;

      if (data.type === PWA_MSG.READY) {
        syncState();
      } else if (data.type === PWA_MSG.INSTALL) {
        const promptEvt = deferredPromptRef.current;
        if (!promptEvt) {
          syncState();
          return;
        }
        deferredPromptRef.current = null;
        promptEvt
          .prompt()
          .then(() => promptEvt.userChoice)
          .catch(() => null)
          .finally(() => {
            syncState();
          });
      }
    };

    window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt);
    window.addEventListener('appinstalled', onAppInstalled);
    window.addEventListener('message', onMessage);

    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt);
      window.removeEventListener('appinstalled', onAppInstalled);
      window.removeEventListener('message', onMessage);
    };
  }, []);

  return (
    <iframe
      ref={iframeRef}
      src={`${import.meta.env.BASE_URL}imposter_stealth_v12.html`}
      title="IMPOSTER — Stealth Edition"
      className="fixed inset-0 h-[100dvh] w-full border-0 bg-[#07080c]"
      allow="clipboard-write; screen-wake-lock"
      onLoad={() => {
        postToIframe({
          type: PWA_MSG.STATE,
          available: !isStandaloneMode() && Boolean(deferredPromptRef.current),
        });
      }}
    />
  );
}
