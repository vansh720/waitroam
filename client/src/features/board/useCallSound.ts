import { useEffect, useRef, useState } from 'react';
import { playChime, unlockSound } from '@/lib/sound';
import type { BoardRoom } from './board';

/** Rings when a patient is called. Browsers allow sound only after somebody has pressed a button. */
export function useCallSound(rooms: BoardRoom[] | undefined) {
  const [isOn, setIsOn] = useState(false);
  const heard = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!rooms) return;
    const calls = rooms.flatMap(({ serving }) =>
      serving ? [`${serving.code} ${serving.calledAt}`] : [],
    );
    const isNew = calls.some((call) => heard.current && !heard.current.has(call));
    heard.current = new Set(calls);
    if (isNew) playChime();
  }, [rooms]);

  const turnOn = () => {
    unlockSound();
    playChime();
    setIsOn(true);
  };
  return { isOn, turnOn };
}
