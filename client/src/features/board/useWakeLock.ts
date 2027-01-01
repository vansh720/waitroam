import { useEffect } from 'react';

/** Keeps the screen on while this page is open. */
export function useWakeLock() {
  useEffect(() => {
    if (!('wakeLock' in navigator)) return;
    let lock: Promise<WakeLockSentinel | null> = Promise.resolve(null);

    // The browser lets go whenever the page is hidden, so this asks again when it is back.
    const keepAwake = () => {
      if (document.visibilityState !== 'visible') return;
      lock = navigator.wakeLock.request('screen').catch(() => null);
    };
    keepAwake();
    document.addEventListener('visibilitychange', keepAwake);

    return () => {
      document.removeEventListener('visibilitychange', keepAwake);
      void lock.then((held) => held?.release());
    };
  }, []);
}
