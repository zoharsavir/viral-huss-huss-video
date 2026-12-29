import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { parseStory, buildTimeline, captionChunks, shotAt, HUSS_HITS, hussHit, PLACES, ACTIONS } from '../src/story.js';
import { splitAtPauses } from '../src/split.js';

test('picks the scene from the words when there are no tags', () => {
  const [party, home, laugh, stop] = parseStory([
    'In this town, everybody goes out partying at night.',
    'But one guy stayed home.',
    'Everyone laughed at him.',
    'Then one night, the music stopped.',
  ].join('\n'));

  assert.deepEqual([party.place, party.time, party.cast, party.action], ['party', 'night', 'crowd', 'dance']);
  assert.deepEqual([home.place, home.time, home.cast, home.action], ['house', 'night', 'hero', 'sit']);
  assert.deepEqual([laugh.cast, laugh.action], ['crowd', 'laugh']);
  assert.equal(stop.quiet, true);
});

test('tags win over the words and are not read aloud', () => {
  const [shot] = parseStory('He stayed home. [gym, day] [crowd wide]');
  assert.deepEqual([shot.place, shot.time, shot.cast, shot.shot], ['gym', 'day', 'crowd', 'wide']);
  assert.equal(shot.speak, 'He stayed home.');
});

test('trailing huss becomes a sound effect, not narration', () => {
  const [only, mixed] = parseStory('Huss huss huss!\nThen he went huss huss');
  assert.equal(only.speak, '');
  assert.equal(only.huss, true);
  assert.equal(mixed.speak, 'Then he went');
  assert.equal(mixed.huss, true);
});

test('blank lines and # comments are ignored', () => {
  assert.equal(parseStory('# title\n\n  \nHello.\n').length, 1);
  assert.equal(parseStory('').length, 0);
});

test('shots follow each other and leave room for the voice and the huss', () => {
  const timeline = buildTimeline(parseStory('One two three.\nHuss huss huss'), [2.5]);
  const [first, second] = timeline.shots;
  assert.equal(first.start, 0);
  assert.ok(first.duration >= 2.5);
  assert.equal(second.start, first.duration);
  assert.ok(second.duration > second.hussAt + HUSS_HITS.at(-1) + 0.2);
  assert.equal(timeline.duration, first.duration + second.duration);
  assert.equal(shotAt(timeline, 0).index, 0);
  assert.equal(shotAt(timeline, second.start + 0.01).index, 1);
  assert.equal(shotAt(timeline, 999).index, 1);
});

test('captions keep every word, in order, inside the spoken time', () => {
  const [shot] = buildTimeline(parseStory('In this town, everybody goes out partying at night.'), [3]).shots;
  const chunks = captionChunks(shot);
  const words = chunks.flatMap((c) => c.words.map((w) => w.word));
  assert.equal(words.join(' '), shot.caption);
  assert.ok(chunks.every((c) => c.words.length <= 3));
  assert.ok(Math.abs(chunks.at(-1).end - (shot.voiceAt + 3)) < 1e-9);
});

test('new places and actions are picked from plain words', () => {
  const scene = (line) => {
    const [shot] = parseStory(line);
    return [shot.place, shot.action, shot.cast];
  };
  assert.deepEqual(scene('Everyone swims in the pool.'), ['pool', 'swim', 'crowd']);
  assert.deepEqual(scene('The mayor was furious.'), ['stage', 'angry', 'boss']);
  assert.deepEqual(scene('He did push-ups in the forest.'), ['forest', 'pushup', 'hero']);
  assert.deepEqual(scene('At the library, he cried.'), ['library', 'cry', 'hero']);
  assert.deepEqual(scene('Nobody eats pizza like him.'), ['pizza', 'eat', 'hero']);
});

test('a basketball story ends with a dribble on the huss', () => {
  const last = parseStory('He dribbles alone.\nHuss huss huss').at(-1);
  assert.ok(last.things.includes('ball'));
  assert.ok(!parseStory('He reads alone.\nHuss huss huss').at(-1).things.includes('ball'));
});

test('one-word captions give every word its own moment', () => {
  const [shot] = buildTimeline(parseStory('But one guy stayed home.'), [2]).shots;
  assert.deepEqual(captionChunks(shot, 1).map((c) => c.words.length), [1, 1, 1, 1, 1]);
});

test('one recording is cut into lines at the longest pauses', () => {
  const rate = 1000;
  const part = (seconds, level) => Array.from({ length: seconds * rate }, (_, i) => (i % 2 ? level : -level));
  const audio = Float32Array.from([part(1, 0.5), part(0.6, 0), part(0.4, 0.5), part(0.2, 0), part(0.4, 0.5), part(0.8, 0), part(1, 0.5)].flat());
  const pieces = splitAtPauses(audio, rate, 3);
  assert.deepEqual(pieces.map((p) => Math.round((p.length / rate) * 10) / 10), [1, 1, 1]);
  assert.equal(splitAtPauses(audio, rate, 6), null);
});

test('every example story uses only real tags', () => {
  const known = new Set([...PLACES, ...ACTIONS, 'day', 'sunset', 'night', 'hero', 'friends', 'crowd', 'duo', 'boss', 'empty',
    'wide', 'medium', 'close', 'face', 'low', 'side', 'orbit', 'aerial', 'quiet', 'ball', 'pizza', 'book', 'phone', 'trophy', 'cake', 'fish', 'hats']);
  for (const file of readdirSync(new URL('../stories/', import.meta.url))) {
    const text = readFileSync(new URL(`../stories/${file}`, import.meta.url), 'utf8');
    for (const [, inner] of text.matchAll(/\[([^\]]*)\]/g)) {
      for (const tag of inner.split(/[\s,]+/)) assert.ok(known.has(tag), `${file}: unknown tag ${tag}`);
    }
  }
});

test('the chant is two quick groups of three', () => {
  assert.equal(HUSS_HITS.length, 6);
  assert.equal(hussHit(-0.1).index, -1);
  assert.equal(hussHit(0.22).index, 1);
  assert.equal(hussHit(1.0).index, 3);
  assert.equal(hussHit(5).index, 5);
});

test('a narrated line that ends in huss plays its own scene first', () => {
  const [shot] = parseStory('He dribbles alone at night. Huss huss huss');
  assert.equal(shot.action, 'huss');
  assert.equal(shot.lead.action, 'dribble');
  assert.ok(shot.things.includes('ball'));
  assert.equal(parseStory('Huss huss huss')[0].lead, null);
});

test('"# say" lines change the pronunciation but not the captions', () => {
  const [shot, other] = parseStory('# say Siobhan = Shivawn\nSiobhan waved at Siobhans.\nNobody else did.');
  assert.equal(shot.say, 'Shivawn waved at Siobhans.');
  assert.equal(shot.speak, 'Siobhan waved at Siobhans.');
  assert.equal(shot.caption, 'Siobhan waved at Siobhans.');
  assert.equal(other.say, other.speak);
});
