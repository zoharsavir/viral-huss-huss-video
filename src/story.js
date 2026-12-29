// Turns plain story text into a timed shot list. No imports, so it runs in Node tests too.

export const HUSS_BEAT = 0.42;   // seconds between two bounces of the ball
// "huss huss huss, huss huss huss": when each one starts, as measured from the trend.
export const HUSS_HITS = [0, 0.21, 0.4, 0.96, 1.17, 1.36];
const HUSS_LENGTH = 1.65;

// Which huss is sounding `since` seconds into the chant, and for how long it has.
export function hussHit(since) {
  let index = -1;
  while (index + 1 < HUSS_HITS.length && since >= HUSS_HITS[index + 1]) index++;
  return { index, age: index < 0 ? Infinity : since - HUSS_HITS[index] };
}

export const PLACES = [
  'street', 'house', 'school', 'gym', 'park', 'court', 'pool', 'party', 'stadium',
  'pizza', 'shop', 'beach', 'stage', 'library', 'jail', 'forest', 'rooftop', 'hospital',
];
export const TIMES = ['day', 'sunset', 'night'];
export const CASTS = ['hero', 'friends', 'crowd', 'duo', 'boss', 'empty'];
export const ACTIONS = [
  'idle', 'walk', 'run', 'sneak', 'jump', 'fall', 'sit', 'sleep', 'wave', 'point',
  'dance', 'cheer', 'clap', 'laugh', 'sad', 'cry', 'angry', 'shock', 'think',
  'train', 'pushup', 'flex', 'dribble', 'shoot', 'swim', 'eat', 'read', 'phone', 'hack', 'smoke', 'chill', 'huss',
];
export const SHOTS = ['wide', 'medium', 'close', 'face', 'low', 'side', 'orbit', 'aerial'];
export const THINGS = ['ball', 'pizza', 'book', 'phone', 'trophy', 'cake', 'fish', 'hats', 'couple', 'aliens', 'ufo'];

// First match wins, so the order inside each table matters.
const PLACE_WORDS = [
  ['pool', /\b(pools?|swim(s|ming)?)\b/],
  ['beach', /\b(beach|sea|ocean|sand)\b/],
  ['pizza', /\b(pizza|restaurant|diner)\b/],
  ['stadium', /\b(stadium|big game|match|championship|tournament|final game)\b/],
  ['court', /\b(court|basketball|hoops?|dunk(s|ed)?|dribbl\w*)\b/],
  ['gym', /\b(gym|lift(s|ed|ing)?|workout|weights)\b/],
  ['jail', /\b(jail|prison|arrest\w*|police)\b/],
  ['hospital', /\b(hospital|doctor|nurse|sick)\b/],
  ['library', /\b(library|librarian)\b/],
  ['shop', /\b(shop(s|ping)?|store|market|buy(s|ing)?|bought|sell(s|ing)?)\b/],
  ['forest', /\b(forest|woods|camp(s|ed|ing|fire)?)\b/],
  ['rooftop', /\b(roof(top)?s?)\b/],
  ['school', /\b(school|class(room)?|teacher|test|exam|homework|lesson)\b/],
  ['party', /\b(part(y|ies|ying)|birthday|backyard)\b/],
  ['stage', /\b(stage|mayor|contest|talent show|speech|ceremony)\b/],
  ['park', /\b(park|trees?)\b/],
  ['house', /\b(home|house|room|bed|inside|asleep|sleep(s|ing)?)\b/],
  ['street', /\b(town|street|road|city|outside)\b/],
];
const TIME_WORDS = [
  ['night', /\b(night(ly)?|midnight|tonight|dark|moon|sleep(s|ing)?|asleep)\b/],
  ['sunset', /\b(sunset|evening)\b/],
  ['day', /\b(morning|day|noon|school|afternoon)\b/],
];
const CAST_WORDS = [
  ['boss', /\b(mayor|teacher|principal|police(man)?|doctor|chief|coach|boss|king|librarian)\b/],
  ['duo', /\b(rival|challenge[sd]?|another (guy|kid|one)|versus|vs|best player)\b/],
  ['crowd', /\b(everybody|everyone|people|they|whole town|the town|all|kids)\b/],
  ['friends', /\bfriends\b/],
  ['hero', /\b(one (guy|kid|girl|boy|man|person)|the (new |quiet |same )?kid|only|alone|nobody|he|she|him|her|his|i|me|my)\b/],
];
const ACTION_WORDS = [
  ['laugh', /\b(laugh(s|ed|ing)?|mock(s|ed)?|made fun)\b/],
  ['cry', /\b(cr(y|ies|ied|ying)|tears)\b/],
  ['angry', /\b(angry|mad|furious|yell(s|ed|ing)?|shout(s|ed|ing)?|hate[sd]?)\b/],
  ['chill', /\bchill(s|ed|ing)?\b/],
  ['smoke', /\b(smok(e|es|ed|ing)|weed|joints?|faded|fried|blunts?|stoned|gets? high)\b/],
  ['pushup', /\bpush[- ]?ups?\b/],
  ['flex', /\b(flex\w*|strongest|muscles?)\b/],
  ['swim', /\b(swim(s|ming)?|swam|dive[sd]?|splash\w*|float\w*)\b/],
  ['clap', /\b(clap(s|ped|ping)?|applau\w*)\b/],
  ['cheer', /\b(cheer(s|ed|ing)?|won|wins|champion|victory)\b/],
  ['shoot', /\b(shoot(s|ing)?|shot|dunk(s|ed)?|score[sd]?|throw(s|ing)?|threw)\b/],
  ['dance', /\b(part(y|ies|ying)|dance(s|d)?|dancing|celebrat\w*)\b/],
  ['sleep', /\b(sleeps?|sleeping|asleep|slept|in bed)\b/],
  ['sad', /\b(sad|lonely|lost|fail(s|ed)?|never gets?|left out)\b/],
  ['dribble', /\b(dribbl\w*|bounc\w*|basketball)\b/],
  ['train', /\b(train(s|ed|ing)?|lift(s|ed|ing)?|workout|practi[cs]\w*)\b/],
  ['eat', /\b(eat(s|ing)?|ate|pizza|food|snacks?|cake|dinner|lunch)\b/],
  ['read', /\b(read(s|ing)?|books?|stud(y|ies|ied|ying)|homework)\b/],
  ['hack', /\b(hack(s|ed|ing)?|codes?|coding|cyber\w*|computers?|laptops?)\b/],
  ['phone', /\b(phones?|text(s|ed|ing)?|scroll\w*)\b/],
  ['jump', /\b(jump(s|ed|ing)?)\b/],
  ['fall', /\b(fall(s|ing|en)?|fell|trip(s|ped)?|faint\w*)\b/],
  ['think', /\b(think(s|ing)?|thought|wonder\w*|plan(s|ned)?|idea)\b/],
  ['sneak', /\b(sneak\w*|secretly|quietly|hid(es|ing)?|hide|hidden)\b/],
  ['run', /\b(run(s|ning)?|ran|chase[sd]?)\b/],
  ['shock', /\b(stopped|shock\w*|suddenly|froze|disappear\w*|gone|scream\w*)\b/],
  ['sit', /\b(stay(s|ed)?|sat|sits?|wait(s|ed)?)\b/],
  ['walk', /\b(walk(s|ed|ing)?|goes|go|went|going|left|came|comes)\b/],
  ['point', /\b(point(s|ed)?|blame[sd]?)\b/],
  ['wave', /\b(wav(es|ed|ing)|hello|goodbye)\b/],
];
const THING_WORDS = [
  ['ball', /\b(basketball|ball|dribbl\w*|dunk(s|ed)?|hoops?)\b/],
  ['pizza', /\bpizza\b/],
  ['book', /\b(books?|homework|read(s|ing)?)\b/],
  ['phone', /\bphones?\b/],
  ['trophy', /\b(trophy|champion|championship)\b/],
  ['cake', /\b(cake|birthday)\b/],
  ['fish', /\b(fish|goldfish)\b/],
  ['hats', /\b(birthday|part(y|ies|ying))\b/],
  ['couple', /\b(his girl|girlfriend|his wife|couple)\b/],
  ['aliens', /\b(aliens?|martians?|invasion|invade\w*)\b/],
  ['ufo', /\b(ufos?|spaceships?|flying saucers?|invasion|invade\w*)\b/],
];
const ACTION_THING = { dribble: 'ball', shoot: 'ball', eat: 'pizza', read: 'book', phone: 'phone' };
// What people do when a line names one of these places and no action.
const PLACE_ACTION = { pool: 'swim', court: 'dribble', pizza: 'eat', library: 'read', party: 'dance' };

const match = (table, text) => table.find(([, re]) => re.test(text))?.[0];

// "huss", "huss huss huss!" and friends at the end of a line are a sound, not narration.
const TRAILING_HUSS = /(?:[\s,.!?…:-]*\bh+u+s+\b)+[\s.!?…*]*$/i;

function cameraFor({ action, cast, secret, index, things }) {
  if (action === 'huss') return 'low';
  if (things.has('cake') || things.has('fish')) return 'medium';
  if (secret || action === 'sad' || action === 'cry') return 'close';
  if (index === 0) return 'aerial';
  if (things.has('couple') && cast !== 'crowd') return 'medium';   // two people need the width
  if (action === 'smoke' || action === 'chill') return cast === 'crowd' ? 'wide' : 'medium';
  if (action === 'shock' && cast === 'hero') return 'face';
  if (action === 'sit' || action === 'sleep' || action === 'shoot') return 'medium';
  if (action === 'pushup') return 'side';
  if (action === 'hack') return 'medium';
  if (action === 'swim' || cast === 'crowd') return 'wide';
  return ['medium', 'orbit', 'close', 'side'][index % 4];
}

// "# say Siobhan = Shivawn" changes how the narrator pronounces a word; the captions keep your spelling.
function pronunciations(source) {
  return [...source.matchAll(/^\s*#\s*say\s+([^=\r\n]+?)\s*=\s*([^\r\n]+?)\s*$/gim)].map(([, word, sound]) => {
    const literal = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return [new RegExp(`(?<![\\p{L}\\p{N}])${literal}(?![\\p{L}\\p{N}])`, 'giu'), sound];
  });
}

export function parseStory(source) {
  const sounds = pronunciations(String(source));
  const lines = String(source).split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));
  const shots = [];
  let place = 'street';
  let time = 'day';
  let cast = 'hero';

  lines.forEach((line) => {
    const tags = [];
    const text = line
      .replace(/\[([^\]]*)\]/g, (_, inner) => {
        tags.push(...inner.toLowerCase().split(/[\s,]+/).filter(Boolean));
        return ' ';
      })
      .replace(/\*/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const lower = text.toLowerCase();
    const tagged = (list) => list.find((v) => tags.includes(v));

    const huss = tags.includes('huss') || /\bhuss\b/.test(lower);
    const speak = text.replace(TRAILING_HUSS, '').trim();

    const placeHere = tagged(PLACES) ?? match(PLACE_WORDS, lower);
    place = placeHere ?? place;
    time = tagged(TIMES) ?? match(TIME_WORDS, lower) ?? time;
    cast = tagged(CASTS) ?? match(CAST_WORDS, lower) ?? cast;

    const plain = match(ACTION_WORDS, lower) ?? (placeHere && PLACE_ACTION[placeHere]) ?? 'idle';
    const action = tagged(ACTIONS) ?? (huss ? 'huss' : plain);
    const quiet = tags.includes('quiet') || /\b(music|everything)\b.*\b(stop(s|ped)?|silent)\b|\bsilence\b/.test(lower);
    const secret = /\b(why|secret|knew|knows)\b/.test(lower);

    const things = new Set(THINGS.filter((thing) => tags.includes(thing)));
    for (const [thing, re] of THING_WORDS) if (re.test(lower)) things.add(thing);
    for (const doing of huss && speak ? [action, plain] : [action]) {
      if (ACTION_THING[doing] && !(doing === 'eat' && things.has('cake'))) things.add(ACTION_THING[doing]);
    }
    if (place === 'party') things.add('hats');

    const index = shots.length;
    shots.push({
      index,
      caption: speak,
      speak,
      say: sounds.reduce((out, [re, sound]) => out.replace(re, () => sound), speak),
      huss,
      place,
      time,
      cast,
      action,
      shot: tagged(SHOTS) ?? cameraFor({ action, cast, secret, index, things }),
      // A line that ends in "huss" first plays out as a normal scene while it is narrated.
      lead: huss && speak && action === 'huss'
        ? { action: plain, shot: tagged(SHOTS) ?? cameraFor({ action: plain, cast, secret, index, things }) }
        : null,
      things: [...things],
      quiet,
      secret,
    });
  });

  // A basketball story finishes with a dribble on every huss.
  const ballStory = shots.some((s) => s.place === 'court' || s.things.includes('ball'));
  if (ballStory) for (const s of shots) if (s.huss && !s.things.includes('ball')) s.things.push('ball');

  return shots;
}

const countWords = (s) => (s ? s.split(/\s+/).length : 0);

// voiceSeconds[i] is the narrator's length for shot i, or 0 / undefined without a voice.
export function buildTimeline(shots, voiceSeconds = []) {
  let start = 0;
  const timed = shots.map((shot, i) => {
    const voice = voiceSeconds[i] || 0;
    const spoken = voice || (shot.speak ? 0.6 + countWords(shot.speak) * 0.3 : 0);
    const lead = shot.speak ? 0.1 : 0;
    let duration;
    let hussAt = null;
    if (shot.huss) {
      hussAt = shot.speak ? lead + spoken + 0.08 : 0.1;
      duration = hussAt + HUSS_LENGTH + 0.2;
    } else {
      duration = Math.max(1.25, lead + spoken + 0.25);
    }
    const out = { ...shot, start, duration, hussAt, voiceAt: lead, voiceLength: spoken };
    start += duration;
    return out;
  });
  return { shots: timed, duration: start };
}

// Splits a shot's caption into groups of up to maxWords words, timed by their length.
export function captionChunks(shot, maxWords = 3) {
  if (!shot.caption) return [];
  const words = shot.caption.split(/\s+/);
  const weights = words.map((w) => w.length + 2 + (/[.,!?…]$/.test(w) ? 3 : 0));
  const total = weights.reduce((a, b) => a + b, 0);

  let at = shot.voiceAt;
  const timed = words.map((word, i) => {
    const length = (weights[i] / total) * shot.voiceLength;
    const item = { word, start: at, end: at + length };
    at += length;
    return item;
  });

  const chunks = [];
  let group = [];
  timed.forEach((item, i) => {
    group.push(item);
    const chars = group.reduce((n, g) => n + g.word.length + 1, 0);
    const next = timed[i + 1];
    if (!next || group.length >= maxWords || /[.,!?…]$/.test(item.word) || chars + next.word.length > 18) {
      chunks.push({ start: group[0].start, end: item.end, words: group });
      group = [];
    }
  });
  return chunks;
}

export function shotAt(timeline, t) {
  const { shots } = timeline;
  for (let i = shots.length - 1; i >= 0; i--) if (t >= shots[i].start) return shots[i];
  return shots[0];
}
