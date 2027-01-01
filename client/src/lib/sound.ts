let audio: AudioContext | null = null;

/** Browsers allow sound only after the person has tapped something, so call this from a tap. */
export function unlockSound() {
  audio ??= new AudioContext();
  resume(audio);
}

/** Two falling notes, like a doorbell. Made in code, so there is no sound file to load. */
export function playChime(times = 1) {
  if (!audio) return;
  resume(audio);
  for (let ring = 0; ring < times; ring++) {
    playNote(audio, 784, ring * 1.8);
    playNote(audio, 587, ring * 1.8 + 0.45);
  }
}

/** A phone stops the sound when it was locked or took a call. */
function resume(context: AudioContext) {
  if (context.state !== 'running') context.resume().catch(() => undefined);
}

function playNote(context: AudioContext, frequency: number, start: number) {
  const at = context.currentTime + start;
  const volume = new GainNode(context, { gain: 0 });
  volume.gain.setValueAtTime(0, at);
  volume.gain.linearRampToValueAtTime(0.5, at + 0.02);
  volume.gain.exponentialRampToValueAtTime(0.001, at + 1.2);

  const note = new OscillatorNode(context, { frequency });
  note.connect(volume).connect(context.destination);
  note.start(at);
  note.stop(at + 1.2);
}
