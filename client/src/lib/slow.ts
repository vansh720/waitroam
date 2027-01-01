import { useSyncExternalStore } from 'react';

/** A free server sleeps when nobody uses it. It needs up to a minute to start again. */
const SLOW_MS = 4_000;

let slowRequests = 0;
const listeners = new Set<() => void>();

function change(by: number) {
  slowRequests += by;
  listeners.forEach((listener) => listener());
}

/** Passes a request on and notes when it takes long. */
export async function watchSlow<T>(request: Promise<T>) {
  let isSlow = false;
  const timer = setTimeout(() => {
    isSlow = true;
    change(1);
  }, SLOW_MS);

  try {
    return await request;
  } finally {
    clearTimeout(timer);
    if (isSlow) change(-1);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useIsSlow = () => useSyncExternalStore(subscribe, () => slowRequests > 0);
