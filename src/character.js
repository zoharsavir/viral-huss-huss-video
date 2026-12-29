// Original blocky characters built from rounded boxes, with faces drawn on a canvas.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { HUSS_BEAT, HUSS_HITS, hussHit } from './story.js';

const materials = new Map();
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra }));
  return materials.get(key);
}

export function box(w, h, d, material, x = 0, y = 0, z = 0, radius = 0) {
  const geometry = radius
    ? new RoundedBoxGeometry(w, h, d, 3, radius)
    : new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function cylinder(rTop, rBottom, height, material, x = 0, y = 0, z = 0, segments = 12) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBottom, height, segments), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

export function ball(radius, material, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 12), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  return mesh;
}

const faces = new Map();
function faceTexture(mood) {
  if (faces.has(mood)) return faces.get(mood);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  g.fillStyle = g.strokeStyle = '#15151c';
  g.lineCap = 'round';
  g.lineWidth = 12;

  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  const oval = (x, y, rx, ry) => { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
  const arc = (x, y, r, a, b) => { g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); };
  const paint = (color, draw) => { g.fillStyle = g.strokeStyle = color; draw(); g.fillStyle = g.strokeStyle = '#15151c'; };
  const eyes = (ry = 24) => {
    oval(82, 104, 15, ry); oval(174, 104, 15, ry);
    paint('#fff', () => { oval(87, 96, 5, 7); oval(179, 96, 5, 7); });
  };

  if (mood === 'happy') { eyes(); arc(128, 148, 46, 0.15 * Math.PI, 0.85 * Math.PI); }
  else if (mood === 'laugh') {
    arc(82, 112, 22, 1.15 * Math.PI, 1.85 * Math.PI); arc(174, 112, 22, 1.15 * Math.PI, 1.85 * Math.PI);
    g.beginPath(); g.arc(128, 154, 52, 0, Math.PI); g.closePath(); g.fill();
    paint('#ff6b7d', () => oval(128, 190, 24, 12));
  } else if (mood === 'sad') {
    eyes(17); line(58, 74, 102, 60); line(198, 74, 154, 60);
    arc(128, 214, 42, 1.2 * Math.PI, 1.8 * Math.PI);
    paint('#59b8ff', () => oval(66, 150, 10, 16));
  } else if (mood === 'cry') {
    paint('#59b8ff', () => { g.fillRect(70, 112, 24, 130); g.fillRect(162, 112, 24, 130); });
    arc(82, 96, 20, 0.15 * Math.PI, 0.85 * Math.PI); arc(174, 96, 20, 0.15 * Math.PI, 0.85 * Math.PI);
    g.beginPath(); g.ellipse(128, 188, 34, 24, 0, 0, Math.PI * 2); g.fill();
  } else if (mood === 'angry') {
    paint('rgba(230, 40, 40, 0.45)', () => { oval(62, 150, 30, 20); oval(194, 150, 30, 20); });
    eyes(16); line(46, 50, 110, 90); line(210, 50, 146, 90);
    arc(128, 210, 40, 1.2 * Math.PI, 1.8 * Math.PI);
  } else if (mood === 'shock') {
    g.lineWidth = 9; arc(82, 100, 27, 0, 7); arc(174, 100, 27, 0, 7);
    oval(82, 100, 9, 9); oval(174, 100, 9, 9); oval(128, 184, 24, 34);
  } else if (mood === 'determined') {
    eyes(17); line(52, 58, 108, 82); line(204, 58, 148, 82);
    g.beginPath(); g.roundRect(88, 160, 80, 34, 10); g.fill();
    paint('#fff', () => g.fillRect(96, 166, 64, 10));
  } else if (mood === 'smirk') {
    eyes(15); line(58, 68, 108, 68); line(150, 56, 198, 70);
    g.beginPath(); g.moveTo(92, 174); g.quadraticCurveTo(140, 190, 178, 156); g.stroke();
  } else if (mood === 'sleep') {
    line(62, 108, 104, 108); line(152, 108, 194, 108); oval(128, 176, 12, 12);
  } else if (mood === 'faded') {
    // Heavy lids over red eyes, and a lazy lopsided grin.
    for (const x of [82, 174]) {
      paint('#ffb3b3', () => oval(x, 108, 27, 20));
      oval(x, 112, 11, 11);
      g.clearRect(x - 30, 80, 60, 26);
      line(x - 27, 106, x + 27, 106);
    }
    paint('rgba(240, 70, 90, 0.4)', () => { oval(56, 148, 26, 14); oval(200, 148, 26, 14); });
    g.beginPath(); g.moveTo(88, 164); g.quadraticCurveTo(128, 206, 176, 160); g.stroke();
  } else if (mood.startsWith('alien')) {
    for (const [x, tilt] of [[74, 0.45], [182, -0.45]]) {
      g.beginPath(); g.ellipse(x, 110, 34, 50, -tilt, 0, Math.PI * 2); g.fill();
      paint('#fff', () => oval(x + 10, 88, 9, 12));
    }
    if (mood === 'alien-angry') {
      line(34, 40, 112, 76); line(222, 40, 144, 76);
      arc(128, 218, 30, 1.2 * Math.PI, 1.8 * Math.PI);
    } else if (mood === 'alien-faded') {
      paint('#69c95a', () => { g.fillRect(28, 52, 92, 56); g.fillRect(136, 52, 92, 56); });
      line(38, 108, 112, 108); line(144, 108, 218, 108);
      paint('#ff5c6c', () => { oval(70, 132, 12, 7); oval(186, 132, 12, 7); });
      g.beginPath(); g.arc(128, 176, 40, 0, Math.PI); g.closePath(); g.fill();
    } else line(108, 190, 148, 190);
  } else { eyes(); line(100, 172, 156, 172); }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  faces.set(mood, texture);
  return texture;
}

function hair(style, color) {
  const group = new THREE.Group();
  const m = mat(color);
  if (style === 'flat') {
    group.add(box(0.9, 0.24, 0.84, m, 0, 0.42, -0.02, 0.08), box(0.9, 0.5, 0.16, m, 0, 0.14, -0.4, 0.06));
  } else if (style === 'spiky') {
    group.add(box(0.88, 0.16, 0.82, m, 0, 0.38, -0.02, 0.06));
    for (let i = 0; i < 7; i++) {
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.38, 5), m);
      spike.position.set(-0.3 + (i % 4) * 0.2, 0.58, i < 4 ? 0.18 : -0.18);
      spike.rotation.z = (spike.position.x) * -0.9;
      spike.castShadow = true;
      group.add(spike);
    }
  } else if (style === 'cap') {
    group.add(box(0.9, 0.28, 0.86, m, 0, 0.42, 0, 0.12), box(0.62, 0.08, 0.4, m, 0, 0.34, 0.56, 0.03));
  } else if (style === 'long') {
    group.add(
      box(0.92, 0.24, 0.86, m, 0, 0.43, -0.02, 0.1),
      box(0.92, 0.95, 0.18, m, 0, -0.08, -0.42, 0.08),
      box(0.14, 0.8, 0.5, m, -0.45, -0.02, -0.14, 0.06),
      box(0.14, 0.8, 0.5, m, 0.45, -0.02, -0.14, 0.06),
    );
  } else if (style === 'bun') {
    group.add(box(0.9, 0.22, 0.84, m, 0, 0.42, -0.02, 0.09), box(0.36, 0.34, 0.36, m, 0, 0.68, -0.12, 0.15));
  }
  return group;
}

// A rolled joint: white paper with a glowing tip, pointing forward out of the hand.
function makeJoint() {
  const group = new THREE.Group();
  const paper = cylinder(0.12, 0.065, 0.7, mat(0xf8f4e6), 0, 0, 0.32, 10);
  const ember = cylinder(0.125, 0.125, 0.11, mat(0xff6b1a, { emissive: 0xff4400, emissiveIntensity: 1 }), 0, 0, 0.71, 10);
  paper.rotation.x = ember.rotation.x = Math.PI / 2;
  group.add(paper, ember);
  return group;
}

const PUFFS = 10;
function makeSmoke() {
  const geometry = new THREE.SphereGeometry(1, 10, 8);
  const group = new THREE.Group();
  for (let i = 0; i < PUFFS; i++) {
    group.add(new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      color: 0xf1f3f5, emissive: 0x777777, transparent: true, depthWrite: false,
    })));
  }
  return group;
}

function antennae(skin) {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const stalk = cylinder(0.035, 0.035, 0.45, mat(skin), side * 0.24, 0.56, 0, 8);
    stalk.rotation.z = -side * 0.35;
    group.add(stalk, ball(0.1, mat(0xff5cf0, { emissive: 0xc026d3 }), side * 0.33, 0.8, 0));
  }
  return group;
}

function partyHat(color) {
  const group = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.6, 16), mat(color));
  cone.position.y = 0.3;
  cone.castShadow = true;
  group.add(cone, ball(0.09, mat(0xffffff), 0, 0.64, 0));
  group.position.set(0.14, 0.52, 0);
  group.rotation.z = -0.22;
  return group;
}

function topHat() {
  const group = new THREE.Group();
  const black = mat(0x16161c, { roughness: 0.4 });
  group.add(cylinder(0.56, 0.56, 0.07, black, 0, 0, 0, 24), cylinder(0.34, 0.34, 0.6, black, 0, 0.32, 0, 24));
  group.add(cylinder(0.35, 0.35, 0.12, mat(0xc92a2a), 0, 0.12, 0, 24));
  group.position.y = 0.55;
  return group;
}

// Things a character can carry, positioned relative to the hand (or the chest for the book).
function makeBasketball() {
  const group = new THREE.Group();
  group.add(ball(0.32, mat(0xe8641b, { roughness: 0.6 })));
  const seam = mat(0x2a1508);
  for (const [x, y] of [[0, 0], [Math.PI / 2, 0], [0, Math.PI / 2]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.322, 0.012, 6, 40), seam);
    ring.rotation.set(x, y, 0);
    group.add(ring);
  }
  return group;
}

function makePizza() {
  const group = new THREE.Group();
  const shape = new THREE.Shape([new THREE.Vector2(0, -0.34), new THREE.Vector2(0.32, 0.26), new THREE.Vector2(-0.32, 0.26)]);
  const slice = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.07, bevelEnabled: false }), mat(0xffc94d));
  group.add(slice, box(0.68, 0.11, 0.12, mat(0xc7822f), 0, 0.3, 0.035, 0.05));
  for (const [x, y] of [[-0.1, 0.12], [0.11, 0.08], [0, -0.1]]) group.add(ball(0.065, mat(0xc92a2a), x, y, 0.07));
  return group;
}

function makeBook() {
  const group = new THREE.Group();
  for (const side of [-1, 1]) {
    const page = new THREE.Group();
    page.add(box(0.44, 0.58, 0.05, mat(0x1864ab), 0, 0, 0.02), box(0.4, 0.54, 0.04, mat(0xfff9e8), 0, 0, -0.02));
    page.add(box(0.26, 0.11, 0.01, mat(0xfff9e8), 0, 0.12, 0.05));
    page.position.x = side * 0.22;
    page.rotation.y = -side * 0.28;
    group.add(page);
  }
  return group;
}

function makePhone() {
  const group = new THREE.Group();
  group.add(box(0.3, 0.55, 0.07, mat(0x16161c), 0, 0, 0, 0.03));
  group.add(box(0.25, 0.47, 0.01, mat(0x66d9ff, { emissive: 0x2aa9ff, emissiveIntensity: 1 }), 0, 0, -0.042));
  return group;
}

function makeTrophy() {
  const group = new THREE.Group();
  const gold = mat(0xffc933, { metalness: 0.75, roughness: 0.25, emissive: 0x4a3200 });
  group.add(cylinder(0.32, 0.14, 0.42, gold, 0, 0.42, 0, 18), cylinder(0.05, 0.05, 0.24, gold, 0, 0.1, 0), cylinder(0.2, 0.22, 0.1, mat(0x5c3b1e), 0, -0.06, 0, 16));
  for (const side of [-1, 1]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.03, 8, 16), gold);
    handle.position.set(side * 0.32, 0.44, 0);
    group.add(handle);
  }
  return group;
}

export function createCharacter({ shirt, pants, skin = 0xffd2a6, hairStyle = 'flat', hairColor = 0x3b2417, badge, tie, hat, alien }) {
  const root = new THREE.Group();
  const figure = new THREE.Group();    // the whole person, tipped over for falls and push-ups
  const body = new THREE.Group();      // everything above the hips
  body.position.y = 1.0;
  figure.add(body);
  root.add(figure);

  const shirtMat = mat(shirt);
  const skinMat = mat(skin);
  const torso = box(1.0, 1.08, 0.56, shirtMat, 0, 0.54, 0, 0.08);
  body.add(torso);
  if (badge) torso.add(box(0.34, 0.34, 0.04, mat(badge), 0, 0.08, 0.29, 0.015));
  if (tie) torso.add(box(0.3, 0.14, 0.04, mat(0xffffff), 0, 0.47, 0.29), box(0.16, 0.62, 0.04, mat(tie), 0, 0.1, 0.3, 0.015));

  const neck = new THREE.Group();
  neck.position.y = 1.08;
  const head = new THREE.Group();
  head.position.y = 0.42;
  head.add(box(0.84, 0.78, 0.76, skinMat, 0, 0, 0, 0.2), hair(hairStyle, hairColor));
  if (alien) { head.add(antennae(skin)); head.scale.setScalar(1.18); }
  let mood = alien ? 'alien' : 'neutral';
  const faceMaterial = new THREE.MeshStandardMaterial({ map: faceTexture(mood), transparent: true, roughness: 0.8 });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7), faceMaterial);
  face.position.z = 0.384;
  head.add(face);
  if (hat === 'top') head.add(topHat());
  const party = partyHat([0xff2d95, 0x22b8cf, 0xfacc15, 0x4ade80, 0xa78bfa][shirt % 5]);
  party.visible = false;
  head.add(party);
  neck.add(head);
  body.add(neck);

  const arm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.72, 0.98, 0);
    pivot.add(box(0.42, 0.62, 0.46, shirtMat, 0, -0.22, 0, 0.07));
    pivot.add(box(0.38, 0.44, 0.42, skinMat, 0, -0.74, 0, 0.07));
    const bell = new THREE.Group();
    bell.position.y = -0.98;
    bell.add(box(0.72, 0.1, 0.1, mat(0x9aa3ad, { metalness: 0.6, roughness: 0.35 })));
    for (const x of [-0.34, 0.34]) bell.add(box(0.16, 0.34, 0.34, mat(0x22252b), x, 0, 0, 0.04));
    bell.visible = false;
    pivot.add(bell);
    pivot.userData.bell = bell;
    body.add(pivot);
    return pivot;
  };
  const leg = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.26, 1.0, 0);
    pivot.add(box(0.46, 0.8, 0.5, mat(pants), 0, -0.4, 0, 0.06));
    pivot.add(box(0.48, 0.22, 0.62, mat(0x1d1f26), 0, -0.89, 0.05, 0.07));
    figure.add(pivot);
    return pivot;
  };
  const armL = arm(-1), armR = arm(1), legL = leg(-1), legR = leg(1);

  // Props are only built the first time somebody needs them.
  const held = {};
  const makers = {
    ball: () => { const m = makeBasketball(); root.add(m); return m; },
    pizza: () => { const m = makePizza(); m.position.set(0, -1.05, 0.3); m.rotation.x = 1.5; armR.add(m); return m; },
    book: () => { const m = makeBook(); m.position.set(0, 0.62, 0.95); m.rotation.x = -0.35; body.add(m); return m; },
    phone: () => { const m = makePhone(); m.position.set(0, -1.12, 0.12); m.rotation.x = 1.6; armR.add(m); return m; },
    trophy: () => { const m = makeTrophy(); m.position.set(0, -1.1, 0); m.rotation.x = Math.PI; armR.add(m); return m; },
    joint: () => { const m = makeJoint(); m.position.set(0, -1.0, 0); armR.add(m); return m; },
  };
  let holding = null;
  function hold(thing) {
    holding = makers[thing] ? thing : null;
    if (holding) held[holding] ??= makers[holding]();
    for (const [name, mesh] of Object.entries(held)) mesh.visible = name === holding;
  }

  const setMood = (wanted) => {
    // Aliens have their own three faces.
    const next = !alien ? wanted
      : wanted === 'angry' || wanted === 'determined' ? 'alien-angry'
      : wanted === 'faded' || wanted === 'happy' || wanted === 'laugh' ? 'alien-faded' : 'alien';
    if (next === mood) return;
    mood = next;
    faceMaterial.map = faceTexture(next);
  };

  // A dribbled ball touches the floor on every beat, with the right hand following it.
  function dribble(t, chant) {
    let s = (((t / HUSS_BEAT) % 1) + 1) % 1;
    let height = 1.05;
    if (chant && t >= 0) {   // one bounce per huss
      const { index, age } = hussHit(t);
      const gap = HUSS_HITS[index + 1] - HUSS_HITS[index];
      s = Number.isNaN(gap) ? (age / HUSS_BEAT) % 1 : age / gap;
      if (gap < 0.3) height = 0.6;
    }
    const up = Math.sin(Math.PI * s);
    held.ball.position.set(0.95, 0.32 + up * height, 0.65);
    armR.rotation.set(-0.45 - up * 0.5, 0, 0.12);
  }

  // Lifts the joint to the mouth, holds it there, and lowers it again.
  function drag(p) {
    const c = (((p / 3) % 1) + 1) % 1;
    const k = c < 0.14 ? c / 0.14 : c < 0.32 ? 1 : c < 0.46 ? 1 - (c - 0.32) / 0.14 : 0;
    const e = k * k * (3 - 2 * k);
    armR.rotation.set(-0.8 - e * 1.0, 0, 0.3 - e * 0.95);   // down and out, so the face shows
  }

  let smoke = null;
  function puff(t) {
    smoke ??= root.add(makeSmoke()).children.at(-1);
    smoke.visible = true;
    smoke.children.forEach((cloud, i) => {
      const u = (((t * 0.42 + i / PUFFS) % 1) + 1) % 1;
      cloud.position.set(
        Math.sin(i * 2.4 + u * 3) * 0.6 * u,
        body.position.y + 1.75 + u * 1.6,
        0.6 + Math.cos(i * 1.7) * 0.2 * u,
      );
      cloud.scale.setScalar(0.08 + u * 0.34);
      cloud.material.opacity = 0.48 * (1 - u) * Math.min(u * 8, 1);
    });
  }

  // A pose depends only on (action, time), so any frame can be rendered on its own.
  function pose(action, t, phase = 0) {
    for (const part of [figure, body, neck, head, armL, armR, legL, legR]) part.rotation.set(0, 0, 0);
    figure.position.set(0, 0, 0);
    root.userData.lift = 0;
    body.position.y = 1.0;
    legL.position.y = legR.position.y = 1.0;
    torso.scale.set(1, 1, 1);
    if (smoke) smoke.visible = false;
    armL.userData.bell.visible = armR.userData.bell.visible = action === 'train';
    armL.rotation.z = -0.06;
    armR.rotation.z = 0.06;
    const p = t + phase;

    switch (action) {
      case 'walk':
      case 'run': {
        const fast = action === 'run';
        const s = Math.sin(p * (fast ? 12 : 7.5));
        const amp = fast ? 1.05 : 0.6;
        legL.rotation.x = s * amp;
        legR.rotation.x = -s * amp;
        armL.rotation.x = -s * amp;
        armR.rotation.x = s * amp;
        body.position.y += Math.abs(s) * (fast ? 0.12 : 0.05);
        body.rotation.x = fast ? 0.24 : 0.05;
        setMood(fast ? 'determined' : 'neutral');
        break;
      }
      case 'sneak': {
        const s = Math.sin(p * 4.2);
        body.position.y = 0.84;
        body.rotation.x = 0.4;
        neck.rotation.x = -0.3;
        neck.rotation.y = Math.sin(p * 2.1) * 0.6;
        legL.position.y = legR.position.y = 0.95;
        legL.rotation.x = s * 0.6 - 0.15;
        legR.rotation.x = -s * 0.6 - 0.15;
        armL.rotation.x = -0.95 + s * 0.2;
        armR.rotation.x = -0.95 - s * 0.2;
        setMood('smirk');
        break;
      }
      case 'jump': {
        const h = Math.abs(Math.sin(p * 4.6));
        root.userData.lift = h * 0.95;
        armL.rotation.z = -(0.6 + h * 2.1);
        armR.rotation.z = 0.6 + h * 2.1;
        legL.rotation.x = legR.rotation.x = -h * 0.35;
        setMood('happy');
        break;
      }
      case 'fall': {
        const k = Math.min(Math.max(t - 0.25, 0) / 0.55, 1);
        figure.rotation.x = -k * k * (Math.PI / 2);
        figure.position.y = k * 0.3;
        armL.rotation.z = -(0.4 + k * 1.9);
        armR.rotation.z = 0.4 + k * 1.9;
        setMood('shock');
        break;
      }
      case 'dance': {
        const s = Math.sin(p * 7.5);
        body.position.y += Math.abs(s) * 0.2;
        body.rotation.y = Math.sin(p * 3.75) * 0.45;
        armL.rotation.z = -(2.35 + s * 0.55);
        armR.rotation.z = 2.35 - s * 0.55;
        legL.rotation.x = Math.max(0, s) * -0.45;
        legR.rotation.x = Math.max(0, -s) * -0.45;
        head.rotation.z = s * 0.16;
        setMood('happy');
        break;
      }
      case 'cheer': {
        const s = Math.sin(p * 9);
        root.userData.lift = Math.abs(Math.sin(p * 4.5)) * 0.25;
        armL.rotation.z = -(2.65 + s * 0.25);
        armR.rotation.z = 2.65 - s * 0.25;
        neck.rotation.x = -0.15;
        setMood('laugh');
        break;
      }
      case 'clap': {
        const open = Math.abs(Math.sin(p * 10));
        armL.rotation.set(-1.45, 0, 0.62 - open * 0.4);
        armR.rotation.set(-1.45, 0, -0.62 + open * 0.4);
        body.position.y += open * 0.03;
        setMood('happy');
        break;
      }
      case 'laugh': {
        const s = Math.sin(p * 19);
        body.rotation.x = -0.13 + s * 0.035;
        body.position.y += s * 0.035;
        head.rotation.x = -0.2;
        armR.rotation.x = -1.35 + s * 0.08;   // pointing
        armL.rotation.x = -0.6;
        armL.rotation.z = 0.35;               // holding the belly
        setMood('laugh');
        break;
      }
      case 'sad':
        neck.rotation.x = 0.42 + Math.sin(p * 1.6) * 0.04;
        body.rotation.x = 0.1;
        armL.rotation.x = armR.rotation.x = -0.12;
        setMood('sad');
        break;
      case 'cry': {
        const s = Math.sin(p * 17);
        neck.rotation.x = 0.3;
        body.rotation.x = 0.08 + s * 0.025;
        armL.rotation.set(-1.55, 0, 0.55);
        armR.rotation.set(-1.55, 0, -0.55);
        setMood('cry');
        break;
      }
      case 'angry': {
        const stomp = Math.max(0, Math.sin(p * 8));
        body.rotation.x = 0.12;
        head.rotation.y = Math.sin(p * 15) * 0.14;
        armL.rotation.z = -0.42;
        armR.rotation.z = 0.42;
        armL.rotation.x = armR.rotation.x = 0.2;
        legR.rotation.x = -stomp * 0.6;
        setMood('angry');
        break;
      }
      case 'shock': {
        const jump = Math.sin(Math.min(t / 0.45, 1) * Math.PI);
        root.userData.lift = jump * 0.45;
        armL.rotation.z = -2.5;
        armR.rotation.z = 2.5;
        head.rotation.y = Math.sin(p * 30) * 0.05;
        setMood('shock');
        break;
      }
      case 'think':
        armR.rotation.set(-1.75, 0, -0.72);
        armL.rotation.set(-0.7, 0, 0.75);
        head.rotation.z = 0.14 + Math.sin(p * 1.3) * 0.05;
        neck.rotation.y = -0.18;
        setMood('smirk');
        break;
      case 'point':
        armR.rotation.x = -1.55;
        body.rotation.x = 0.08;
        setMood('determined');
        break;
      case 'wave':
        armR.rotation.z = 2.55 + Math.sin(p * 11) * 0.35;
        setMood('happy');
        break;
      case 'sit':
        body.position.y = 0.78;
        legL.position.y = legR.position.y = 0.78;
        legL.rotation.x = legR.rotation.x = -1.52;
        armL.rotation.x = armR.rotation.x = -0.45;
        neck.rotation.x = 0.08 + Math.sin(p * 1.4) * 0.05;
        setMood('neutral');
        break;
      case 'sleep':
        torso.scale.set(1, 1, 1 + Math.sin(p * 2) * 0.05);
        setMood('sleep');
        break;
      case 'train': {
        const s = Math.sin(p * 6);
        armL.rotation.x = -1.15 - s * 1.0;
        armR.rotation.x = -1.15 + s * 1.0;
        legL.rotation.z = -0.1;
        legR.rotation.z = 0.1;
        body.position.y += Math.abs(s) * 0.04;
        setMood('determined');
        break;
      }
      case 'pushup': {
        const lift = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(p * 5));
        const tip = Math.PI / 2 - lift;
        figure.rotation.x = tip;
        figure.position.y = 0.3;
        armL.rotation.x = armR.rotation.x = -tip;
        neck.rotation.x = -0.7;
        setMood('determined');
        break;
      }
      case 'flex': {
        const s = Math.sin(p * 5);
        armL.rotation.z = -(1.95 + s * 0.22);
        armR.rotation.z = 1.95 + s * 0.22;
        torso.scale.set(1.07 + s * 0.04, 1, 1.08);
        body.rotation.y = Math.sin(p * 1.7) * 0.3;
        setMood('smirk');
        break;
      }
      case 'dribble':
        body.position.y += Math.sin(p * 7) * 0.03 - 0.06;
        body.rotation.x = 0.1;
        legL.rotation.z = -0.12;
        legR.rotation.z = 0.12;
        setMood('determined');
        break;
      case 'shoot': {
        const u = (t % 1.7) / 1.7;
        const raise = Math.min(u / 0.3, 1);
        armL.rotation.set(-0.8 - raise * 1.9, 0, 0.35);
        armR.rotation.set(-0.8 - raise * 1.9, 0, -0.35);
        root.userData.lift = Math.sin(Math.min(Math.max((u - 0.15) / 0.45, 0), 1) * Math.PI) * 0.6;
        setMood('determined');
        break;
      }
      case 'swim': {
        const s = Math.sin(p * 4);
        armL.rotation.set(-1.5 + s * 0.8, 0, -0.5);
        armR.rotation.set(-1.5 - s * 0.8, 0, 0.5);
        root.userData.lift = Math.sin(p * 2.3) * 0.08;
        head.rotation.z = s * 0.08;
        setMood('happy');
        break;
      }
      case 'eat': {
        const bite = Math.max(0, Math.sin(p * 6));
        armR.rotation.set(-1.25 - bite * 0.45, 0, -0.5);
        neck.rotation.x = bite * 0.14;
        setMood(bite > 0.6 ? 'laugh' : 'happy');
        break;
      }
      case 'read':
        armL.rotation.set(-1.15, 0, 0.42);
        armR.rotation.set(-1.15, 0, -0.42);
        neck.rotation.x = 0.3 + Math.sin(p * 1.2) * 0.04;
        neck.rotation.y = Math.sin(p * 2.4) * 0.08;
        setMood('neutral');
        break;
      case 'phone':
        armR.rotation.set(-1.55, 0, -0.5);
        neck.rotation.x = 0.26;
        head.rotation.z = Math.sin(p * 1.5) * 0.06;
        setMood('smirk');
        break;
      case 'hack':
        body.position.y = 0.78;
        legL.position.y = legR.position.y = 0.78;
        legL.rotation.x = legR.rotation.x = -1.52;
        armL.rotation.set(-1.12 + Math.sin(p * 19) * 0.07, 0, 0.3);
        armR.rotation.set(-1.12 + Math.sin(p * 19 + 2.4) * 0.07, 0, -0.3);
        neck.rotation.x = 0.16 + Math.sin(p * 1.3) * 0.03;
        setMood('determined');
        break;
      case 'smoke': {
        drag(p);
        armL.rotation.x = -0.12;
        body.rotation.z = Math.sin(p * 1.4) * 0.05;
        neck.rotation.x = -0.1;
        head.rotation.z = Math.sin(p * 1.1) * 0.11;
        setMood('faded');
        puff(p);
        break;
      }
      case 'chill': {   // sprawled on the ground, leaning back
        drag(p);
        body.position.y = 0.3;
        legL.position.y = legR.position.y = 0.3;
        legL.rotation.set(-1.55, 0.18, 0);
        legR.rotation.set(-1.55, -0.18, 0);
        body.rotation.x = -0.2;
        armL.rotation.x = 0.55;
        head.rotation.z = Math.sin(p * 0.9) * 0.14;
        neck.rotation.x = 0.1;
        setMood('faded');
        puff(p);
        break;
      }
      case 'huss': {
        const hit = Math.exp(-hussHit(t).age * 13);
        body.rotation.x = 0.05 + hit * 0.3;
        body.position.y -= hit * 0.14;
        neck.rotation.x = -0.12 + hit * 0.4;
        armL.rotation.set(-0.25 - hit * 0.8, 0, -(0.5 + hit * 0.75));
        armR.rotation.set(-0.25 - hit * 0.8, 0, 0.5 + hit * 0.75);
        legL.rotation.z = -0.14;
        legR.rotation.z = 0.14;
        torso.scale.set(1 + hit * 0.13, 1 - hit * 0.04, 1 + hit * 0.18);
        setMood('determined');
        break;
      }
      default: {
        body.position.y += Math.sin(p * 2.2) * 0.015;
        neck.rotation.y = Math.sin(p * 0.9) * 0.14;
        setMood('neutral');
      }
    }

    // The joint keeps pointing forward however the arm is turned.
    if (holding === 'joint') held.joint.quaternion.copy(armR.quaternion).invert();
    if (holding !== 'ball') return;
    if (action === 'dribble' || action === 'huss') dribble(t, action === 'huss');
    else if (action === 'shoot') {
      const u = (t % 1.7) / 1.7;
      const fly = Math.max(0, (u - 0.34) / 0.66);       // 0 while still in the hands
      const raise = Math.min(u / 0.3, 1);
      held.ball.position.set(
        0,
        1.5 + raise * 1.9 + fly * 1.2 + fly * (1 - fly) * 5.2,
        0.95 - raise * 0.5 + fly * 7.4,
      );
    } else held.ball.position.set(1.12, 1.25 + (body.position.y - 1), 0.22);   // tucked under the arm
  }

  return { root, pose, setMood, hold, setHat: (on) => { party.visible = on; } };
}
