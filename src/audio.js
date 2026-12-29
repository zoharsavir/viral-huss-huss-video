// Narrator (Kokoro, runs in the browser) plus sound effects and music made from scratch.
import { HUSS_BEAT, HUSS_HITS } from './story.js';

const RATE = 48000;

const spoken = new Map();
const waiting = new Map();
let worker = null;
let lastId = 0;
let report = () => {};

function narratorWorker() {
  if (worker) return worker;
  worker = new Worker(new URL('./narrator-worker.js', import.meta.url), { type: 'module' });
  worker.onmessage = ({ data }) => {
    if (data.type === 'progress') return report(data.value);
    const job = waiting.get(data.id);
    waiting.delete(data.id);
    if (data.type === 'done') job?.resolve(data);
    else job?.reject(new Error(data.message));
  };
  // The worker itself failed to start, for example because there is no internet.
  worker.onerror = (event) => {
    for (const job of waiting.values()) job.reject(new Error(event.message || 'could not start'));
    waiting.clear();
    worker.terminate();
    worker = null;
  };
  return worker;
}

function generate(text, voice) {
  return new Promise((resolve, reject) => {
    const id = ++lastId;
    waiting.set(id, { resolve, reject });
    narratorWorker().postMessage({ id, text, voice });
  });
}

// Cut the silence the model leaves at both ends so captions line up with the words.
export function trimSilence(samples, rate, threshold = 0.012) {
  let first = 0;
  let last = samples.length - 1;
  while (first < last && Math.abs(samples[first]) < threshold) first++;
  while (last > first && Math.abs(samples[last]) < threshold) last--;
  const pad = Math.round(rate * 0.03);
  return samples.slice(Math.max(0, first - pad), Math.min(samples.length, last + pad));
}

// A voice choice looks like "am_michael@1.3": the model's voice, then how much to speed it up.
// Speeding up the recording raises the pitch with it, which is the sound of the trend.
export async function narrate(text, choice, onProgress = () => {}) {
  const [voice, speed = '1'] = choice.split('@');
  const key = `${voice}|${text}`;
  if (!spoken.has(key)) {
    report = onProgress;
    const { samples: raw, rate } = await generate(text, voice);
    spoken.set(key, { samples: trimSilence(raw, rate), rate });
  }
  const clip = spoken.get(key);
  return asClip(clip.samples, clip.rate * Number(speed));
}

export const asClip = (samples, rate) => ({ samples, rate: Math.round(rate), seconds: samples.length / Math.round(rate) });

function toolkit(ctx, out) {
  const noise = ctx.createBuffer(1, RATE, RATE);
  const data = noise.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < data.length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }

  const envelope = (at, attack, length, peak, to = out) => {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(to);
    return gain;
  };
  const filter = (type, frequency, q, to) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(to);
    return node;
  };
  const hiss = (at, length, to) => {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    source.connect(to);
    source.start(at, (at * 0.37) % 0.5, length);
  };
  const tone = (type, from, to, at, length, target) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, at);
    if (to !== from) osc.frequency.exponentialRampToValueAtTime(to, at + length);
    osc.connect(target);
    osc.start(at);
    osc.stop(at + length + 0.02);
  };

  return {
    kick(at, level = 0.8) { tone('sine', 150, 42, at, 0.26, envelope(at, 0.005, 0.28, level)); },
    hat(at, level = 0.12) { hiss(at, 0.06, filter('highpass', 7000, 1, envelope(at, 0.003, 0.05, level))); },
    clap(at, level = 0.35) { hiss(at, 0.16, filter('bandpass', 1800, 0.9, envelope(at, 0.004, 0.15, level))); },
    bass(at, note, level = 0.3) {
      const low = filter('lowpass', 420, 4, envelope(at, 0.01, 0.34, level));
      tone('sawtooth', note, note, at, 0.34, low);
    },
    pluck(at, note, level = 0.07) { tone('triangle', note, note, at, 0.45, envelope(at, 0.008, 0.45, level)); },
    pad(at, length, notes, level = 0.035) {
      const soft = filter('lowpass', 900, 0.7, envelope(at, Math.min(0.4, length / 3), length, level));
      for (const note of notes) {
        tone('triangle', note, note, at, length, soft);
        tone('sine', note * 1.004, note * 1.004, at, length, soft);
      }
    },
    whoosh(at, level = 0.12) {
      const band = filter('bandpass', 300, 1.4, envelope(at, 0.12, 0.26, level));
      band.frequency.setValueAtTime(300, at);
      band.frequency.exponentialRampToValueAtTime(3200, at + 0.24);
      hiss(at, 0.27, band);
    },
    boom(at, level = 0.9) { tone('sine', 90, 28, at, 0.9, envelope(at, 0.008, 0.9, level)); },
    bounce(at, level = 0.6) {
      tone('sine', 190, 70, at, 0.13, envelope(at, 0.003, 0.14, level));
      hiss(at, 0.05, filter('lowpass', 1400, 1, envelope(at, 0.002, 0.05, level * 0.5)));
    },
    splash(at, level = 0.3) {
      const band = filter('bandpass', 1800, 0.7, envelope(at, 0.02, 0.6, level));
      band.frequency.setValueAtTime(2600, at);
      band.frequency.exponentialRampToValueAtTime(500, at + 0.6);
      hiss(at, 0.62, band);
    },
    cheer(at, length, level = 0.16) {
      for (const pitch of [700, 1150, 1700]) {
        hiss(at, Math.min(length, 0.98), filter('bandpass', pitch, 2.5, envelope(at, 0.25, Math.min(length, 0.98), level)));
      }
    },
  };
}

const CHORDS = {
  day: [[261.6, 329.6, 392.0], [196.0, 246.9, 392.0], [220.0, 261.6, 329.6], [174.6, 261.6, 349.2]],
  sunset: [[220.0, 277.2, 329.6], [146.8, 220.0, 293.7]],
  night: [[220.0, 261.6, 329.6], [174.6, 220.0, 261.6], [164.8, 196.0, 246.9]],
};

// hussSound: { samples, rate } from your own recording, to replace sounds/huss.wav.
export async function mixSoundtrack(timeline, voices, { music = true, hussSound = null } = {}) {
  const ctx = new OfflineAudioContext(2, Math.ceil(timeline.duration * RATE), RATE);
  const master = ctx.createDynamicsCompressor();
  master.threshold.value = -12;
  master.ratio.value = 5;
  master.attack.value = 0.003;
  master.release.value = 0.2;
  const headroom = ctx.createGain();
  headroom.gain.value = 0.7;
  master.connect(headroom).connect(ctx.destination);
  const fx = toolkit(ctx, master);

  const play = (clip, at, level, speed = 1) => {
    const buffer = ctx.createBuffer(1, clip.samples.length, clip.rate);
    buffer.getChannelData(0).set(clip.samples);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = speed;
    const gain = ctx.createGain();
    gain.gain.value = level;
    source.connect(gain).connect(master);
    source.start(at);
  };

  let huss = null;
  if (timeline.shots.some((shot) => shot.huss)) {
    let own = hussSound;
    if (!own) {
      const bytes = await (await fetch(new URL('../sounds/huss.wav', import.meta.url))).arrayBuffer();
      const file = await ctx.decodeAudioData(bytes);
      own = { samples: file.getChannelData(0), rate: file.sampleRate };
    }
    const samples = trimSilence(own.samples, own.rate);
    // Recordings differ a lot in volume, so bring every one to the same peak.
    const peak = samples.reduce((top, v) => Math.max(top, Math.abs(v)), 0.001);
    huss = asClip(samples.map((v) => (v * 0.8) / peak), own.rate);
  }
  // Sound effects that follow what is happening on screen.
  const effects = (shot) => {
    const { start, duration, action } = shot;
    const every = (step, from, fire) => { for (let at = from; at < duration - 0.1; at += step) fire(start + at); };
    if (action === 'dribble') every(HUSS_BEAT, 0.05, (at) => fx.bounce(at, 0.45));
    if (action === 'shoot') every(1.7, 0.55, (at) => fx.whoosh(at, 0.2));
    if (action === 'clap') every(0.314, 0.1, (at) => fx.clap(at, 0.25));
    if (action === 'swim') every(1.3, 0.1, (at) => fx.splash(at));
    if (action === 'jump') every(0.68, 0.68, (at) => fx.kick(at, 0.35));
    if (action === 'fall') fx.boom(start + Math.min(0.8, duration - 0.3), 0.7);
    if (action === 'cheer' || (shot.place === 'stadium' && action !== 'sad' && !shot.quiet)) fx.cheer(start, duration, action === 'cheer' ? 0.2 : 0.07);
  };

  timeline.shots.forEach((shot, i) => {
    const { start, duration } = shot;
    if (i > 0 && !shot.quiet) fx.whoosh(Math.max(0, start - 0.12));

    if (voices[i]) play(voices[i], start + shot.voiceAt, 1.5);
    effects(shot.lead ? { ...shot, action: shot.lead.action, duration: shot.hussAt } : shot);

    if (shot.huss) {
      const from = start + shot.hussAt;
      // A long sound is already a whole chant; a short one is a single huss.
      if (huss.seconds > 0.6) play(huss, from, 1.3);
      // each of the three a touch higher
      else HUSS_HITS.forEach((hit, n) => play(huss, from + hit, 1.3, [1, 1.02, 1.045][n % 3]));
    }

    if (shot.quiet) {
      fx.boom(start, 0.55);
      return;
    }
    const musicLength = duration;
    if (!music || musicLength < 0.5) return;

    if (shot.action === 'dance') {
      for (let at = 0, n = 0; at < musicLength - 0.1; at += 0.25, n++) {
        if (n % 2 === 0) fx.kick(start + at, 0.3);
        else fx.hat(start + at, 0.09);
        if (n % 4 === 2) fx.clap(start + at, 0.12);
        fx.bass(start + at, [65.4, 65.4, 98, 87.3][Math.floor(n / 4) % 4], 0.09);
      }
    } else {
      const chords = CHORDS[shot.time];
      const chord = chords[i % chords.length];
      fx.pad(start, musicLength, chord);
      for (let at = 0.2, n = 0; at < musicLength - 0.3; at += 0.42, n++) {
        fx.pluck(start + at, chord[n % chord.length] * 2, 0.035);
      }
    }
  });

  return ctx.startRendering();
}
