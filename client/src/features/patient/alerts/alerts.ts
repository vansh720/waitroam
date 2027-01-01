import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useLanguage } from '@/i18n/language';
import { api } from '@/lib/api';
import { needsHomeScreen, serviceWorker } from '@/lib/pwa';
import { playChime, unlockSound } from '@/lib/sound';
import type { PatientToken } from '../patient';

type Checked = 'on' | 'off' | 'blocked' | 'needs-home-screen' | 'unavailable';
export type AlertState = Checked | 'failed';

/** Looks at what this phone allows. With permission from an earlier visit it signs up by itself. */
async function checkAlerts(publicId: string, language: string): Promise<Checked> {
  if (!('Notification' in window) || !('PushManager' in window)) {
    return needsHomeScreen() ? 'needs-home-screen' : 'unavailable';
  }
  if (Notification.permission === 'denied') return 'blocked';

  const { key } = await api<{ key: string | null }>('/patient/push-key');
  if (!serviceWorker || !key) return 'unavailable';
  if (Notification.permission === 'default') return 'off';

  // On a slow connection the worker is ready a little later than the page.
  const subscription = await subscribe(await serviceWorker, key);
  await api(`/patient/tokens/${encodeURIComponent(publicId)}/phones`, {
    method: 'POST',
    body: JSON.stringify({ language, subscription }),
  });
  return 'on';
}

async function subscribe({ pushManager }: ServiceWorkerRegistration, key: string) {
  // A subscription made with another key cannot be used any more, and blocks a new one.
  const old = await pushManager.getSubscription();
  if (old && toBase64Url(old.options.applicationServerKey) !== key) await old.unsubscribe();

  return pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
}

const toBase64Url = (buffer: ArrayBuffer | null) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer ?? new ArrayBuffer())))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

/** Notifications for one token, for when the phone is in a pocket. */
export function useAlerts({ publicId, code }: PatientToken) {
  const { t, language } = useLanguage();
  const queryClient = useQueryClient();
  const queryKey = ['alerts', publicId, language];

  const query = useQuery({
    queryKey,
    queryFn: () => checkAlerts(publicId, language),
    staleTime: 5 * 60_000,
  });

  const turnOn = useMutation({
    mutationFn: async () => {
      const state = await checkAlerts(publicId, language);
      if (state === 'on') {
        // Shows the patient what to expect, and that it works on this phone.
        await (
          await serviceWorker
        )?.showNotification(t.alerts.welcomeTitle, {
          body: t.alerts.welcomeText(code),
          icon: '/icons/notice-wait.png',
          badge: '/icons/badge.png',
          tag: publicId,
          data: { url: `/t/${publicId}` },
        });
      }
      return state;
    },
    onSuccess: (state) => queryClient.setQueryData<Checked>(queryKey, state),
  });

  const state: AlertState | undefined = query.isError || turnOn.isError ? 'failed' : query.data;
  return {
    state,
    isBusy: turnOn.isPending,
    // Safari shows its question only when it is asked directly from the tap.
    turnOn: () => void Notification.requestPermission().then(() => turnOn.mutate()),
  };
}

/** Lets a page make a sound later. Every tap counts, also the one on "Get my token". */
export function useSoundAfterTap() {
  useEffect(() => {
    document.addEventListener('click', unlockSound);
    return () => document.removeEventListener('click', unlockSound);
  }, []);
}

/** Rings and vibrates when the patient is called while the page is open, and again on every call. */
export function useTurnAlert(token: PatientToken | undefined) {
  useSoundAfterTap();
  const calls = token && (token.status === 'serving' ? token.callCount : 0);
  const known = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (calls === undefined) return;
    const isNew = known.current !== undefined && calls > known.current;
    known.current = calls;
    if (!isNew) return;

    playChime(3);
    navigator.vibrate?.([400, 150, 400, 150, 400]);
  }, [calls]);
}
