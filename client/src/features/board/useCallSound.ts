import { useEffect, useRef, useState } from 'react';
import type { BoardRoom } from './board';

/** Two falling notes, like a doorbell. Made in code, so there is no sound file to load. */
function playChime(audio: AudioContext) {
  const notes = [
    { frequency: 784, start: 0 },
    { frequency: 587, start: 0.45 },
  ];
  for (const { frequency, start } of notes) {
    const at = audio.currentTime + start;
    const volume = new GainNode(audio, { gain: 0 });
    volume.gain.setValueAtTime(0, at);
    volume.gain.linearRampToValueAtTime(0.5, at + 0.02);
    volume.gain.exponentialRampToValueAtTime(0.001, at + 1.2);

    const note = new OscillatorNode(audio, { frequency });
    note.connect(volume).connect(audio.destination);
    note.start(at);
    note.stop(at + 1.2);
  }
}

/** Rings when a patient is called. Browsers allow sound only after somebody has pressed a button. */
export function useCallSound(rooms: BoardRoom[] | undefined) {
  const [audio, setAudio] = useState<AudioContext | null>(null);
  const heard = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!rooms) return;
    const calls = rooms.flatMap(({ serving }) =>
      serving ? [`${serving.code} ${serving.calledAt}`] : [],
    );
    const isNew = calls.some((call) => heard.current && !heard.current.has(call));
    heard.current = new Set(calls);
    if (isNew && audio) void audio.resume().then(() => playChime(audio));
  }, [rooms, audio]);

  const turnOn = () => {
    const context = new AudioContext();
    playChime(context);
    setAudio(context);
  };
  return { isOn: audio !== null, turnOn };
}
