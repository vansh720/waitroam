import { useEffect, useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

const HOUR = 60 * 60 * 1000;

/** The background worker. It exists only in a real build, and not in every browser. */
export const serviceWorker =
  import.meta.env.PROD && 'serviceWorker' in navigator ? navigator.serviceWorker.ready : null;

/** Saves the app on the device, and moves to a new version while nobody is looking at the page. */
export function startServiceWorker(openPage: (url: string) => void) {
  if (!serviceWorker) return;

  // Somebody tapped a notification while the app was open.
  navigator.serviceWorker.addEventListener('message', ({ data }) => {
    if (data?.type === 'OPEN' && data.url !== location.pathname) openPage(data.url);
  });

  const update = registerSW({
    onNeedRefresh: () => {
      const updateWhenHidden = () => {
        if (document.hidden) void update(true);
      };
      document.addEventListener('visibilitychange', updateWhenHidden);
      updateWhenHidden();
    },
    // The desk keeps its page open all day, so it has to ask by itself.
    onRegisteredSW: (_url, registration) => {
      setInterval(() => void registration?.update().catch(() => undefined), HOUR);
    },
  });
}

/** Chrome and Edge send this when the app can be installed. TypeScript does not know it. */
type InstallEvent = Event & { prompt: () => Promise<unknown> };

let installEvent: InstallEvent | null = null;
const listeners = new Set<() => void>();

function setInstallEvent(event: InstallEvent | null) {
  installEvent = event;
  listeners.forEach((listener) => listener());
}

// The event can arrive before the first page is drawn, so this does not wait for a component.
window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  setInstallEvent(event as InstallEvent);
});
window.addEventListener('appinstalled', () => setInstallEvent(null));

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Opens the browser's install box, or is null when the app cannot be installed right now. */
export function useInstall() {
  const event = useSyncExternalStore(subscribe, () => installEvent);
  if (!event) return null;

  return () => {
    // The browser accepts each event only once. It sends a new one when it is possible again.
    setInstallEvent(null);
    void event.prompt();
  };
}

const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches ||
  (navigator as { standalone?: boolean }).standalone === true;

/** Apple allows notifications only for apps on the home screen. An iPad calls itself a Mac. */
export const needsHomeScreen = () =>
  !isInstalled() &&
  (/iPhone|iPad|iPod/.test(navigator.userAgent) ||
    (navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1));

/** An app installed from this token's page opens on this token. */
export function useTokenManifest(publicId: string) {
  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')!;
    const usual = link.href;
    link.href = `/t/${publicId}/app.webmanifest`;
    return () => {
      link.href = usual;
    };
  }, [publicId]);
}
