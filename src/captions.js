// Draws the captions and the big "HUSS" hits on top of the 3D frame.
import { hussHit, captionChunks, shotAt } from './story.js';

const FONT = '"Arial Black", "Segoe UI Black", Impact, sans-serif';
const ROUND_FONT = '"Arial Rounded MT Bold", Nunito, "Segoe UI Black", "Arial Black", sans-serif';
const cache = new WeakMap();

const chunksFor = (shot, words) => {
  const byWords = cache.get(shot) ?? cache.set(shot, {}).get(shot);
  return (byWords[words] ??= captionChunks(shot, words));
};

const popScale = (age) => (age < 0.16 ? 0.7 + 0.4 * (age / 0.16) : Math.max(1, 1.1 - (age - 0.16) * 1.2));

function outlined(g, text, x, y, fill, lineWidth) {
  g.lineWidth = lineWidth;
  g.strokeStyle = '#0b0b10';
  g.strokeText(text, x, y);
  g.fillStyle = fill;
  g.fillText(text, x, y);
}

// One word at a time in the middle of the screen, the way the trend does it.
function oneWord(g, width, height, chunk, age) {
  const unit = width / 1080;
  const word = chunk.words[0].word;
  let size = 120 * unit;
  g.font = `bold ${size}px ${ROUND_FONT}`;
  const wide = g.measureText(word).width;
  if (wide > width * 0.86) {
    size *= (width * 0.86) / wide;
    g.font = `bold ${size}px ${ROUND_FONT}`;
  }
  g.textAlign = 'center';
  g.translate(width / 2, height * 0.6);
  const scale = age < 0.09 ? 0.86 + 0.14 * (age / 0.09) : 1;
  g.scale(scale, scale);
  outlined(g, word, 0, 0, '#ffffff', size * 0.17);
}

// Up to three words with the spoken one highlighted.
function wordGroup(g, width, height, chunk, t) {
  const unit = width / 1080;
  let size = 92 * unit;
  const gap = () => size * 0.3;
  const lineWidth = () => chunk.words.reduce((w, item) => w + g.measureText(item.word.toUpperCase()).width, 0) + gap() * (chunk.words.length - 1);
  g.font = `900 ${size}px ${FONT}`;
  const available = width * 0.86;
  if (lineWidth() > available) {
    size *= available / lineWidth();
    g.font = `900 ${size}px ${FONT}`;
  }
  const total = lineWidth();
  g.translate(width / 2, height * 0.69);
  const scale = popScale(t - chunk.start);
  g.scale(scale, scale);
  g.textAlign = 'left';
  let x = -total / 2;
  for (const item of chunk.words) {
    const word = item.word.toUpperCase();
    const active = t >= item.start && t < item.end;
    outlined(g, word, x, 0, active ? '#ffe033' : '#ffffff', size * 0.22);
    x += g.measureText(word).width + gap();
  }
}

export function drawOverlay(g, width, height, timeline, time, { words = 1 } = {}) {
  const shot = shotAt(timeline, time);
  const t = time - shot.start;
  const unit = width / 1080;

  // Soft dark corners pull the eye to the middle.
  const shade = g.createRadialGradient(width / 2, height / 2, width * 0.45, width / 2, height / 2, height * 0.68);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(0,0,0,0.38)');
  g.fillStyle = shade;
  g.fillRect(0, 0, width, height);

  g.save();
  g.lineJoin = 'round';
  g.textBaseline = 'middle';

  const chunk = chunksFor(shot, words).findLast((c) => t >= c.start);
  const hussStarted = shot.huss && t >= shot.hussAt;
  if (chunk && !hussStarted && t <= shot.voiceAt + shot.voiceLength + 0.3) {
    if (words === 1) oneWord(g, width, height, chunk, t - chunk.start);
    else wordGroup(g, width, height, chunk, t);
  }

  if (hussStarted) {
    const { index, age } = hussHit(t - shot.hussAt);
    if (age < 0.34) {
      const second = index >= 3;
      const place = index % 3;
      const size = (second ? 205 : 180) * unit;
      g.font = `900 ${size}px ${FONT}`;
      g.textAlign = 'center';
      g.translate(width * [0.36, 0.5, 0.64][place], height * ((second ? 0.73 : 0.66) + place * 0.015));
      g.rotate((place - 1) * 0.12);
      const scale = popScale(age);
      g.scale(scale, scale);
      outlined(g, 'HUSS', 0, 0, second ? '#ff3b3b' : '#ffe033', size * 0.2);
    }
  }
  g.restore();

  // White flash on the first huss.
  if (hussStarted && t - shot.hussAt < 0.18) {
    g.fillStyle = `rgba(255,255,255,${0.35 * (1 - (t - shot.hussAt) / 0.18)})`;
    g.fillRect(0, 0, width, height);
  }
}
