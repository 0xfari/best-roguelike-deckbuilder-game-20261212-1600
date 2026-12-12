// Procedural WebAudio sound: tiny synthesized blips, no audio files.
// The context is created on the first user gesture (browser policy), and
// every cue is a short oscillator envelope shaped by kind.

let audioContext = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

function ensureContext() {
  if (!audioContext) {
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    audioContext = new Factory();
  }
  if (audioContext.state === "suspended") audioContext.resume();
  return audioContext;
}

const CUES = {
  click: { notes: [660], type: "sine", seconds: 0.07, gain: 0.05 },
  card: { notes: [520, 780], type: "triangle", seconds: 0.12, gain: 0.07 },
  hit: { notes: [180, 90], type: "sawtooth", seconds: 0.16, gain: 0.09 },
  hurt: { notes: [220, 140], type: "square", seconds: 0.18, gain: 0.06 },
  block: { notes: [340, 340], type: "sine", seconds: 0.1, gain: 0.06 },
  heal: { notes: [523, 659, 784], type: "sine", seconds: 0.28, gain: 0.06 },
  coin: { notes: [988, 1319], type: "sine", seconds: 0.14, gain: 0.05 },
  victory: { notes: [523, 659, 784, 1047], type: "triangle", seconds: 0.5, gain: 0.08 },
  defeat: { notes: [392, 330, 262, 196], type: "triangle", seconds: 0.7, gain: 0.08 },
  turn: { notes: [440, 554], type: "sine", seconds: 0.12, gain: 0.05 },
};

export function playCue(kind) {
  if (muted) return;
  const cue = CUES[kind];
  const context = cue && ensureContext();
  if (!context) return;
  const start = context.currentTime;
  cue.notes.forEach((frequency, index) => {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    const noteStart = start + index * (cue.seconds / cue.notes.length) * 0.7;
    oscillator.type = cue.type;
    oscillator.frequency.setValueAtTime(frequency, noteStart);
    envelope.gain.setValueAtTime(cue.gain, noteStart);
    envelope.gain.exponentialRampToValueAtTime(0.0001, noteStart + cue.seconds);
    oscillator.connect(envelope).connect(context.destination);
    oscillator.start(noteStart);
    oscillator.stop(noteStart + cue.seconds + 0.02);
  });
}
