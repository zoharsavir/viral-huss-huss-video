import { parseStory, buildTimeline } from './story.js';
import { createDirector } from './director.js';
import { drawOverlay } from './captions.js';
import { narrate, asClip, trimSilence, mixSoundtrack } from './audio.js';
import { splitAtPauses } from './split.js';
import { createTrimmer } from './trim.js';
import { exportVideo } from './export.js';

const $ = (id) => document.getElementById(id);
const ui = {
  story: $('story'), example: $('example'), voice: $('voice'), size: $('size'), music: $('music'),
  captions: $('captions'), recording: $('recording'), own: $('own'), hear: $('hear'), copy: $('copy'), hussfile: $('hussfile'),
  preview: $('preview'), make: $('make'), status: $('status'), bar: $('bar'),
  screen: $('screen'), result: $('result'), download: $('download'), done: $('done'),
};

const screen = ui.screen.getContext('2d');
let director = null;
let playing = null;

const status = (text, progress) => {
  ui.status.textContent = text;
  ui.bar.hidden = progress === undefined;
  if (progress !== undefined) ui.bar.value = progress;
};

const trimmer = createTrimmer({ input: ui.hussfile, box: $('trim'), canvas: $('wave'), button: $('playpart'), onStatus: status });

function setSize() {
  const [width, height] = ui.size.value.split('x').map(Number);
  ui.screen.width = width;
  ui.screen.height = height;
  director ??= createDirector(width, height);
  director.resize(width, height);
}

function drawFrame(timeline, t) {
  director.render(t);
  screen.drawImage(director.canvas, 0, 0, ui.screen.width, ui.screen.height);
  drawOverlay(screen, ui.screen.width, ui.screen.height, timeline, t, { words: Number(ui.captions.value) });
}

const loading = (line) => (p) => (p < 1 ? status('Loading the narrator voice (it downloads the first time)…', p) : line());

async function speak(text, voice, line = () => {}) {
  line();
  try {
    return await narrate(text, voice, loading(line));
  } catch (error) {
    throw new Error(`the narrator could not load (${error.message}). Check your internet, or choose "No voice".`);
  }
}

// The user's own narration: one file per line, or one file of the whole script.
async function readRecording(spokenShots) {
  const files = [...ui.recording.files].sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  const lines = spokenShots.length;
  if (files.length !== 1 && files.length !== lines) {
    throw new Error(`choose one recording of the whole script, or exactly ${lines} files (one per line).`);
  }
  status('Reading your recording…');
  const context = new AudioContext();
  try {
    const sounds = await Promise.all(files.map(async (file) => {
      const audio = await context.decodeAudioData(await file.arrayBuffer());
      return { samples: audio.getChannelData(0).slice(), rate: audio.sampleRate };
    }));
    let pieces = sounds;
    if (files.length === 1 && lines > 1) {
      const cut = splitAtPauses(sounds[0].samples, sounds[0].rate, lines);
      if (!cut) throw new Error(`could not find ${lines - 1} pauses in that recording. Leave a short silence between lines.`);
      pieces = cut.map((samples) => ({ samples, rate: sounds[0].rate }));
    }
    return pieces.map(({ samples, rate }) => asClip(trimSilence(samples, rate), rate));
  } finally {
    context.close();
  }
}

// Story text in, timeline and finished soundtrack out.
async function prepare() {
  const shots = parseStory(ui.story.value);
  if (!shots.length) throw new Error('Write at least one line first.');

  const voice = ui.voice.value;
  const spokenShots = shots.filter((shot) => shot.speak);
  const voices = [];
  if (voice === 'own') {
    const clips = await readRecording(spokenShots);
    spokenShots.forEach((shot, i) => { voices[shot.index] = clips[i]; });
  } else if (voice !== 'none') {
    for (const shot of spokenShots) {
      voices[shot.index] = await speak(shot.speak, voice, () => status(`Recording the narrator, line ${shot.index + 1} of ${shots.length}…`, shot.index / shots.length));
    }
  }

  const timeline = buildTimeline(shots, voices.map((v) => v?.seconds));
  status('Mixing the sound…');
  const audio = await mixSoundtrack(timeline, voices, { music: ui.music.checked, hussSound: trimmer.selection() });
  director.setTimeline(timeline);
  return { timeline, audio };
}

// Plays just the first line, to choose a voice without making a video.
async function hear() {
  stop();
  const voice = ui.voice.value;
  if (voice === 'none' || voice === 'own') { status('Choose one of the built-in voices to hear it.'); return; }
  const context = new AudioContext();            // created during the click so it may play
  const line = parseStory(ui.story.value).find((shot) => shot.speak)?.speak ?? 'In this town, nobody sleeps.';
  const clip = await speak(line, voice, () => status('Recording a sample line…'));
  const buffer = context.createBuffer(1, clip.samples.length, clip.rate);
  buffer.getChannelData(0).set(clip.samples);
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(context.destination);
  source.onended = () => context.close();
  await context.resume();
  source.start();
  status(`That was "${ui.voice.selectedOptions[0].text}".`);
}

async function copyLines() {
  const lines = parseStory(ui.story.value).map((shot) => shot.speak).filter(Boolean);
  await navigator.clipboard.writeText(lines.join('\n\n'));
  status(`Copied ${lines.length} lines. Paste them into your voice tool, then choose the audio file here.`);
}

function stop() {
  if (!playing) return;
  cancelAnimationFrame(playing.frame);
  playing.context.close();
  playing = null;
  ui.preview.textContent = '▶ Preview';
}

async function preview() {
  if (playing) { stop(); status('Stopped.'); return; }
  const context = new AudioContext();            // created during the click so it may play
  try {
    const { timeline, audio } = await prepare();
    await context.resume();
    const source = context.createBufferSource();
    source.buffer = audio;
    source.connect(context.destination);
    source.start();
    const began = context.currentTime;
    playing = { context, frame: 0 };
    ui.preview.textContent = '■ Stop';
    status(`Playing a ${timeline.duration.toFixed(0)} second preview.`);
    const tick = () => {
      const t = context.currentTime - began;
      if (t >= timeline.duration) { stop(); status('Preview finished.'); return; }
      drawFrame(timeline, t);
      playing.frame = requestAnimationFrame(tick);
    };
    tick();
  } catch (error) {
    context.close();
    throw error;
  }
}

async function make() {
  stop();
  const { timeline, audio } = await prepare();
  const started = performance.now();
  const blob = await exportVideo({
    canvas: ui.screen,
    duration: timeline.duration,
    audio,
    drawFrame: (t) => drawFrame(timeline, t),
    onProgress: (p) => status(`Making your video… ${Math.round(p * 100)}%`, p),
  });
  if (ui.result.src) URL.revokeObjectURL(ui.result.src);
  const url = URL.createObjectURL(blob);
  ui.result.src = url;
  ui.download.href = url;
  ui.done.hidden = false;
  window.lastVideo = blob;                       // handy for scripts and debugging
  const seconds = ((performance.now() - started) / 1000).toFixed(0);
  status(`Done! ${timeline.duration.toFixed(0)} second video, rendered in ${seconds} seconds.`);
}

const run = (job) => async () => {
  const stopping = job === preview && playing;
  const locked = [ui.make, ui.preview, ui.size, ui.story, ui.example, ui.voice, ui.hear, ui.captions, ui.recording, ui.hussfile];
  if (!stopping) locked.forEach((control) => { control.disabled = true; });
  try {
    await job();
  } catch (error) {
    console.error(error);
    status(`Something went wrong: ${error.message}`);
  } finally {
    locked.forEach((control) => { control.disabled = false; });
  }
};

async function loadExample() {
  const response = await fetch(`stories/${ui.example.value}.txt`);
  if (response.ok) ui.story.value = await response.text();
  showFirstFrame();
}

function showFirstFrame() {
  if (playing) return;
  const shots = parseStory(ui.story.value);
  if (!shots.length) return;
  const timeline = buildTimeline(shots);
  director.setTimeline(timeline);
  drawFrame(timeline, Math.min(0.6, timeline.duration / 2));
}

ui.preview.addEventListener('click', run(preview));
ui.make.addEventListener('click', run(make));
ui.hear.addEventListener('click', run(hear));
ui.copy.addEventListener('click', run(copyLines));
ui.voice.addEventListener('change', () => { ui.own.hidden = ui.voice.value !== 'own'; });
ui.captions.addEventListener('change', () => { stop(); showFirstFrame(); });
ui.example.addEventListener('change', loadExample);
ui.size.addEventListener('change', () => { stop(); setSize(); showFirstFrame(); });
ui.story.addEventListener('change', showFirstFrame);

try {
  ui.own.hidden = ui.voice.value !== 'own';
  setSize();
  await loadExample();
  status('Ready. Press Preview to watch it, or Make video to save it.');
} catch (error) {
  console.error(error);
  status(`Could not start the 3D engine: ${error.message}`);
}
