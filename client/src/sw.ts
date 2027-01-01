/// <reference lib="webworker" />
/** Runs in the background: opens the app without internet and shows notifications. */
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute,
} from 'workbox-precaching';
import { NavigationRoute, registerRoute } from 'workbox-routing';

declare const self: ServiceWorkerGlobalScope;

/** What the server sends, see server/src/modules/push. */
type Message = {
  kind: 'turn' | 'soon' | 'missed';
  title: string;
  body: string;
  url: string;
  tag: string;
};

const icons = {
  turn: '/icons/notice-turn.png',
  soon: '/icons/notice-soon.png',
  missed: '/icons/notice-wait.png',
};

// The app itself is saved on the phone. Answers of the API are not: old numbers must never look new.
precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();
registerRoute(
  new NavigationRoute(createHandlerBoundToURL('/index.html'), { denylist: [/^\/api\//] }),
);

// A new version waits until the page says that this is a good moment, see lib/pwa.ts.
self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') void self.skipWaiting();
});

self.addEventListener('push', (event) => {
  const { kind, title, body, url, tag } = event.data!.json() as Message;
  const isTurn = kind === 'turn';

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: icons[kind],
      badge: '/icons/badge.png',
      // Newer news replaces older news about the same token, and still makes a sound.
      tag,
      renotify: true,
      requireInteraction: isTurn,
      vibrate: isTurn ? [400, 150, 400, 150, 400] : [200],
      data: { url },
      // TypeScript does not know the options that only Android uses.
    } as NotificationOptions),
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const { url } = event.notification.data as { url: string };

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((pages) => {
      // The worker knows only the address a page was first opened with. That is /c/... for a patient
      // who has just taken a token, so any patient page will do. It then goes to the token itself.
      const path = (page: WindowClient) => new URL(page.url).pathname;
      const open =
        pages.find((page) => path(page) === url) ??
        pages.find((page) => /^\/[ct]\//.test(path(page)));
      if (!open) return self.clients.openWindow(url);

      open.postMessage({ type: 'OPEN', url });
      return open.focus();
    }),
  );
});
