// Every place in town. Each function builds one three.js group the first time it is needed.
// A group may set userData.animate(t) for things that move, like water or the audience.
import * as THREE from 'three';
import { createCharacter, box, mat, cylinder, ball } from './character.js';
import {
  random, shared, canvasTexture, sign, placed, ground, tiledFloor, pointLight, tree, pine, palm, house,
  lamp, car, balloons, garland, fence, table, cake, hoop, umbrella, PARTY_COLORS,
} from './props.js';

export const INDOOR = new Set(['house', 'school', 'gym', 'pizza', 'shop', 'library', 'jail', 'hospital']);
export const FLOOR = { stage: 0.7 };   // places where people stand above the ground

const WALLS = [0xff8787, 0x74c0fc, 0xffd43b, 0xb197fc, 0x8ce99a, 0xffa94d, 0xf783ac];
const ROOFS = [0x862e2e, 0x364fc7, 0x5c3b1e, 0x2b2f3a, 0x8b2252];

const glow = (color) => new THREE.MeshBasicMaterial({ color });

// Background spectators who clap and cheer.
function audience(group, spots, action = 'cheer') {
  const people = spots.map(([x, y, z, turn = 0], i) => {
    const person = createCharacter({
      shirt: PARTY_COLORS[(i * 3) % PARTY_COLORS.length],
      pants: [0x343a40, 0x364fc7, 0x5f3dc4][i % 3],
      skin: [0xffd2a6, 0x8d5524, 0xf1c27d, 0xc68642][i % 4],
      hairStyle: ['flat', 'cap', 'long', 'bun', 'spiky'][i % 5],
      hairColor: [0x111111, 0xf2c14e, 0x6b2d1a][i % 3],
    });
    person.root.position.set(x, y, z);
    person.root.rotation.y = turn;
    group.add(person.root);
    return { person, y, phase: i * 0.71 };
  });
  return (t) => people.forEach(({ person, y, phase }, i) => {
    person.pose(i % 3 ? action : 'clap', t, phase);
    person.root.position.y = y + person.root.userData.lift * 0.6;
  });
}

function room(floor, wall, side, width = 7) {
  const group = new THREE.Group();
  group.add(floor);
  group.add(box(width * 2 + 4, 10, 0.3, mat(wall), 0, 5, -5.6));
  group.add(box(0.3, 10, 14, mat(side), -width, 5, 1.2), box(0.3, 10, 14, mat(side), width, 5, 1.2));
  return group;
}

function skyline(group, z, baseY, seed, count, spread) {
  const rand = random(seed);
  for (let i = 0; i < count; i++) {
    const w = 2.5 + rand() * 2.5, h = 4 + rand() * 9;
    const x = (i / (count - 1) - 0.5) * spread;
    const depth = z - rand() * 8;
    group.add(box(w, h, 2, mat([0x2b3350, 0x39405f, 0x46325c][i % 3]), x, baseY + h / 2, depth));
    for (let row = 0.8; row < h - 0.5; row += 1.1) {
      for (let col = -w / 2 + 0.5; col < w / 2 - 0.2; col += 0.8) {
        if (rand() > 0.45) group.add(box(0.36, 0.5, 0.05, shared.windowGlass, x + col, baseY + row, depth + 1.02));
      }
    }
  }
}

export const builders = {
  street() {
    const group = new THREE.Group();
    const rand = random(7);
    group.add(ground(0x63b35a), ground(0x454a55, 120, 6.4, 0, 0.012));
    for (let x = -36; x <= 36; x += 3) group.add(box(1.4, 0.03, 0.18, mat(0xffe066), x, 0.03, 1.9));
    for (const z of [-3.9, 3.9]) group.add(box(120, 0.14, 1.4, mat(0xc4c9d1), 0, 0.07, z));
    for (let i = -5; i <= 5; i++) {
      group.add(house(i * 5.3, -10 - rand() * 1.6, WALLS[(i + 7) % WALLS.length], ROOFS[(i + 5) % ROOFS.length], 3.6 + rand(), 3.1 + rand() * 1.8));
      if (i % 2) group.add(tree(i * 5.3 + 2.6, -6.6, 0.8 + rand() * 0.3));
    }
    for (let i = -7; i <= 7; i++) group.add(house(i * 6 + 2, -20 - rand() * 3, WALLS[(i + 10) % WALLS.length], ROOFS[(i + 8) % ROOFS.length], 4, 5 + rand() * 4));
    for (const x of [-7.5, -3.3, 3.3, 7.5]) group.add(lamp(x, -4.4, Math.abs(x) < 5));
    group.add(car(-6.4, -2.3, 0x2f9e44), car(6.8, -2.3, 0x1c7ed6, Math.PI), car(9.5, 2.3, 0xe03131));
    return group;
  },

  house() {
    const group = room(ground(0xb9845a, 40), 0x6f8fd6, 0x5f7cc0, 5.4);
    for (let x = -6; x <= 6; x += 1.2) group.add(box(0.04, 0.01, 14, mat(0x8f6140), x, 0.008, 0));
    group.add(box(2.5, 2.2, 0.1, mat(0xffffff), 1.5, 3.6, -5.42));
    group.add(placed(new THREE.Mesh(new THREE.PlaneGeometry(2.25, 1.95), shared.roomWindow), 1.5, 3.6, -5.36));
    group.add(box(0.08, 1.95, 0.04, mat(0xffffff), 1.5, 3.6, -5.33), box(2.25, 0.08, 0.04, mat(0xffffff), 1.5, 3.6, -5.33));
    group.add(box(2.4, 0.55, 3.8, mat(0x7a4a28), -3.3, 0.3, -2.0, 0.08), box(2.2, 0.3, 3.6, mat(0xf4f6fb), -3.3, 0.68, -2.0, 0.1));
    group.add(box(1.6, 0.22, 0.75, mat(0xdbe4ff), -3.3, 0.92, -3.35, 0.1));
    group.add(box(2.4, 0.14, 1.1, mat(0x8a5a35), 3.6, 1.35, -3.4));
    for (const x of [2.55, 4.65]) group.add(box(0.14, 1.3, 0.9, mat(0x5c3b1e), x, 0.65, -3.4));
    group.add(box(1.4, 0.9, 0.1, mat(0x14161c), 3.6, 2.1, -3.55, 0.04));
    group.add(box(1.24, 0.74, 0.02, mat(0x66d9ff, { emissive: 0x2aa9ff, emissiveIntensity: 0.9 }), 3.6, 2.1, -3.48));
    group.add(placed(sign('NEVER STOP', 1.8, 1.2, { background: '#e03131', font: 0.28 }), -1.7, 3.7, -5.42));
    group.add(cylinder(2.1, 2.1, 0.03, mat(0xd6455d), 0, 0.02, 0.2, 40));
    group.add(pointLight(0xffd8a8, 18, 20, -1, 4.6, 1.5));
    return group;
  },

  school() {
    const group = room(ground(0xb8976f, 40), 0xe3cc9e, 0xd4bb8b, 8);
    group.add(box(7, 3.2, 0.15, mat(0x8a5a35), 0, 3.9, -5.4));
    group.add(placed(sign('TOWN SCHOOL', 6.6, 2.8, { background: '#1f5c43', font: 0.25 }), 0, 3.9, -5.28));
    for (const x of [-2.6, 2.6]) {
      for (const z of [-2.7, -0.7]) {
        group.add(box(1.5, 0.12, 0.8, mat(0xc98d55), x, 1.05, z));
        for (const dx of [-0.65, 0.65]) group.add(box(0.1, 1.0, 0.6, mat(0x555b66), x + dx, 0.5, z));
      }
    }
    group.add(pointLight(0xffffff, 8, 24, 0, 6, 1));
    return group;
  },

  gym() {
    const group = room(ground(0x343a46, 40), 0x495267, 0x3d4558, 8);
    group.add(box(8, 3.4, 0.08, mat(0x9fc7ff, { metalness: 0.9, roughness: 0.15 }), 0, 2.3, -5.4));
    group.add(placed(sign('NO DAYS OFF', 6, 1.1, { color: '#ffe066', font: 0.62 }), 0, 5.1, -5.42));
    for (const x of [-3.4, 3.4]) {
      group.add(box(2.2, 0.12, 0.6, mat(0x1d1f26), x, 1.0, -3.6), box(2.2, 0.12, 0.6, mat(0x1d1f26), x, 1.8, -3.6));
      for (let i = -0.75; i <= 0.75; i += 0.5) {
        const plate = cylinder(0.26, 0.26, 0.2, mat(0x14161c), x + i, 2.1, -3.6);
        plate.rotation.z = Math.PI / 2;
        group.add(plate);
      }
      group.add(box(0.12, 2, 0.12, mat(0x9aa3ad), x - 1.1, 1, -3.6), box(0.12, 2, 0.12, mat(0x9aa3ad), x + 1.1, 1, -3.6));
    }
    group.add(box(0.9, 0.25, 2.4, mat(0xd6455d), -2.9, 0.75, -0.8, 0.08), box(0.5, 0.65, 1.8, mat(0x22252b), -2.9, 0.33, -0.8));
    group.add(pointLight(0xfff0d8, 26, 26, 1.5, 5.5, 2));
    return group;
  },

  park() {
    const group = new THREE.Group();
    const rand = random(31);
    group.add(ground(0x5fbf5a), ground(0xe0c9a0, 3.6, 60, 0, 0.012));
    group.add(cylinder(2.8, 2.8, 0.04, mat(0x4dabf7, { roughness: 0.15 }), -6, 0.03, -5, 36));
    for (let i = 0; i < 46; i++) group.add(tree((rand() - 0.5) * 36, -7 - rand() * 18, 0.8 + rand() * 0.8));
    group.add(tree(-4.4, -2.5, 1.1), tree(4.6, -3, 1.2));
    group.add(box(2.6, 0.16, 0.7, mat(0x8a5a35), 3.0, 0.75, -2.4), box(2.6, 0.7, 0.14, mat(0x8a5a35), 3.0, 1.25, -2.75));
    for (const x of [1.9, 4.1]) group.add(box(0.14, 0.75, 0.6, mat(0x343a46), x, 0.37, -2.4));
    group.add(lamp(-2.8, -4, false), lamp(2.8, -6, false));
    return group;
  },

  court() {
    const group = new THREE.Group();
    group.add(ground(0x3f7d52), ground(0xd9793f, 13, 16, 0, 0.012, -1));
    const white = mat(0xffffff);
    for (const [w, d, x, z] of [[13, 0.14, 0, -8.6], [13, 0.14, 0, 3], [0.14, 11.6, -6.4, -2.8], [0.14, 11.6, 6.4, -2.8], [4.4, 0.14, 0, -4.2], [0.14, 4.4, -2.2, -6.4], [0.14, 4.4, 2.2, -6.4]]) {
      group.add(box(w, 0.02, d, white, x, 0.025, z));
    }
    group.add(hoop(-7.3));
    for (let x = -12; x <= 12; x += 1.2) group.add(box(0.1, 3, 0.1, mat(0x5c6370), x, 1.5, -10.5));
    group.add(box(24, 0.12, 0.12, mat(0x5c6370), 0, 3, -10.5), box(24, 0.12, 0.12, mat(0x5c6370), 0, 1.6, -10.5));
    for (let i = -3; i <= 3; i++) group.add(house(i * 6.4, -16, WALLS[(i + 4) % 3 + 1], 0x2b2f3a, 4.2, 4.5 + (i & 1) * 1.5));
    group.add(lamp(-6.8, -6), lamp(6.8, -6));
    group.add(garland([-6.8, 5.6, -6], [6.8, 5.6, -6], { sag: 0.9, count: 16, lights: true }));
    return group;
  },

  pool() {
    const group = new THREE.Group();
    group.add(ground(0x63b35a));
    const water = mat(0x1fa9d6, { roughness: 0.08, metalness: 0.25, emissive: 0x063a55 });
    group.add(box(11, 0.04, 7.2, water, 0, 0.02, -5));
    for (const [w, d, x, z] of [[11.8, 0.4, 0, -1.2], [11.8, 0.4, 0, -8.8], [0.4, 7.6, -5.7, -5], [0.4, 7.6, 5.7, -5]]) group.add(box(w, 0.22, d, mat(0xe9ecef), x, 0.1, z, 0.05));
    group.add(ground(0xc9a67a, 14, 5, 0, 0.012, 1.6));
    group.add(fence(-10.5, 24));
    for (let i = -2; i <= 2; i++) group.add(house(i * 6, -15, WALLS[(i + 6) % WALLS.length], ROOFS[(i + 2) % ROOFS.length], 4, 4.4));
    for (const x of [-6.6, 6.6]) group.add(cylinder(0.08, 0.1, 4.6, mat(0x343a46), x, 2.3, -9.4, 8), balloons(x * 0.93, -0.8, 2.2, x > 0 ? 4 : 2));
    group.add(garland([-6.6, 4.5, -9.4], [6.6, 4.5, -9.4], { sag: 0.8, count: 20, lights: true }));
    group.add(garland([-6.6, 4.1, -9.4], [6.6, 4.1, -9.4], { sag: 1.3, count: 22 }));
    group.add(umbrella(-7.4, -3, 0xff6b6b), umbrella(7.4, -5, 0x4dabf7));
    const floats = [[-2.9, -3.4, 0xf783ac], [3.1, -4.6, 0xffd43b], [-1.2, -7.2, 0xffffff]].map(([x, z, color]) => {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.22, 12, 28), mat(color, { roughness: 0.3 }));
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, 0.18, z);
      group.add(ring);
      return ring;
    });
    const ripples = Array.from({ length: 14 }, (_, i) => {
      const ripple = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.34, 24), new THREE.MeshBasicMaterial({ color: 0xbdf0ff, transparent: true }));
      ripple.rotation.x = -Math.PI / 2;
      ripple.position.set(((i * 0.618) % 1 - 0.5) * 9, 0.05, -2 - ((i * 0.414) % 1) * 6);
      group.add(ripple);
      return ripple;
    });
    for (const [x, color] of [[-2.2, 0xffe3f1], [2.4, 0xd0f4ff]]) {
      group.add(ball(0.2, glow(color), x, 0.05, -2.6), pointLight(color, 14, 8, x, 0.7, -2.6, true));
    }
    group.add(lamp(-6.9, 0, true), lamp(6.9, 0, true));
    group.userData.animate = (t) => {
      floats.forEach((ring, i) => {
        ring.position.y = 0.18 + Math.sin(t * 2 + i * 2) * 0.05;
        ring.rotation.z = t * 0.2 + i;
      });
      ripples.forEach((ripple, i) => {
        const k = (t * 0.55 + i * 0.37) % 1;
        ripple.scale.setScalar(0.3 + k * 2);
        ripple.material.opacity = 0.7 * (1 - k);
      });
    };
    return group;
  },

  party() {
    const group = new THREE.Group();
    group.add(ground(0x63b35a), ground(0xc9a67a, 12, 9, 0, 0.012, -1));
    group.add(house(0, -11, 0xffa8a8, 0x862e2e, 8, 5.2), house(-9, -12, 0x74c0fc, 0x2b2f3a, 4.5, 4), house(9, -12, 0xffd43b, 0x5c3b1e, 4.5, 4));
    group.add(fence(-7.6, 26));
    for (const x of [-5.6, 5.6]) group.add(cylinder(0.08, 0.1, 5.4, mat(0x343a46), x, 2.7, -5.5, 8));
    group.add(garland([-5.6, 5.3, -5.5], [5.6, 5.3, -5.5], { sag: 0.9, count: 20 }));
    group.add(garland([-5.6, 4.6, -5.5], [5.6, 4.6, -5.5], { sag: 1.0, count: 18, lights: true }));
    group.add(balloons(-4.2, -4.2, 2.6, 1), balloons(4.2, -4.6, 3.0, 5), balloons(-5.2, 0, 2.2, 2), balloons(5.2, -1, 2.4, 6));
    group.add(table(-3.7, -2.6, 0xffffff, 2.6), placed(cake(), -3.7, 1.12, -2.6));
    for (let i = 0; i < 5; i++) group.add(cylinder(0.11, 0.08, 0.26, mat(PARTY_COLORS[i]), -4.85 + i * 0.28 + (i > 2 ? 0.9 : 0), 1.24, -2.3, 10));
    for (const x of [-5, 4.8]) {
      group.add(box(1.1, 1.9, 0.8, mat(0x17181f), x, 0.95, -4.6, 0.08));
      for (const [y, r] of [[1.35, 0.22], [0.65, 0.36]]) {
        const cone = cylinder(r, r, 0.08, mat(0x5c6370), x, y, -4.17, 20);
        cone.rotation.x = Math.PI / 2;
        group.add(cone);
      }
    }
    const disco = ball(0.55, mat(0xdee2e6, { metalness: 0.9, roughness: 0.2, flatShading: true }), 0, 4.1, -5.5);
    group.add(disco, placed(sign('PARTY!', 3.4, 0.9, { color: '#ffe066', font: 0.8 }), 0, 3.1, -7.4));
    group.add(pointLight(0xffc9a0, 24, 18, 0, 3.6, -3, true), lamp(-6.4, -2), lamp(6.4, -2));
    group.userData.animate = (t) => { disco.rotation.y = t * 1.2; };
    return group;
  },

  stadium() {
    const group = new THREE.Group();
    group.add(ground(0x49a35c), ground(0x2f7fd8, 14, 15, 0, 0.012, -1.5));
    group.add(cylinder(2.2, 2.2, 0.02, mat(0xffd43b), 0, 0.02, 0.4, 48), cylinder(1.95, 1.95, 0.02, mat(0x2f7fd8), 0, 0.028, 0.4, 48));
    for (const [w, d, x, z] of [[14, 0.14, 0, -8.9], [0.14, 12, -6.9, -3], [0.14, 12, 6.9, -3]]) group.add(box(w, 0.02, d, mat(0xffffff), x, 0.025, z));
    group.add(hoop(-7.3));
    const spots = [];
    for (let row = 0; row < 3; row++) {
      group.add(box(20, 0.5 + row * 0.75, 1.3, mat(row % 2 ? 0xadb5bd : 0x868e96), 0, (0.5 + row * 0.75) / 2, -10.4 - row * 1.3));
      for (let i = -4; i <= 4; i++) spots.push([i * 1.9 + (row % 2) * 0.9, 0.3 + row * 0.75, -10.4 - row * 1.3]);
    }
    for (const x of [-6.6, 6.6]) group.add(cylinder(0.12, 0.12, 6.4, mat(0x495057), x, 3.2, -9.4, 8));
    group.add(placed(sign('THE BIG GAME', 9, 1.2, { background: '#f59f00', color: '#1b1b24', font: 0.62 }), 0, 6.2, -9.4));
    group.add(garland([-6.6, 5.4, -9.3], [6.6, 5.4, -9.3], { sag: 0.6, count: 24 }));
    group.add(lamp(-7.8, -5), lamp(7.8, -5));
    group.userData.animate = audience(group, spots);
    return group;
  },

  pizza() {
    const group = room(tiledFloor('#f8f0dc', '#c0392b'), 0xf4d9a6, 0xe8c68a, 7);
    group.add(box(14, 2.2, 0.1, mat(0xb03a2e), 0, 1.1, -5.4));
    group.add(placed(sign('TOWN PIZZA', 6, 1.3, { background: '#c92a2a', color: '#ffe066', font: 0.6 }), 0, 5.4, -5.4));
    for (const [x, label] of [[-3.6, 'CHEESE $2'], [3.6, 'PEPPERONI $3']]) group.add(placed(sign(label, 2.6, 1.4, { background: '#212529', font: 0.24 }), x, 3.6, -5.4));
    group.add(box(8, 1.5, 1.1, mat(0x8a5a35), 0, 0.75, -3.9, 0.06), box(8.3, 0.14, 1.35, mat(0xf1f3f5), 0, 1.55, -3.9, 0.04));
    for (const x of [-2.6, 0, 2.6]) {
      group.add(cylinder(0.6, 0.6, 0.08, mat(0xc7822f), x, 1.66, -3.8, 28), cylinder(0.52, 0.52, 0.1, mat(0xffc94d), x, 1.67, -3.8, 28));
      for (let i = 0; i < 6; i++) group.add(cylinder(0.08, 0.08, 0.04, mat(0xc92a2a), x + Math.cos(i) * 0.32, 1.73, -3.8 + Math.sin(i) * 0.32, 10));
    }
    for (const x of [-4.2, 4.2]) {
      group.add(table(x, -0.9, 0xc92a2a, 1.6, 1.2), cylinder(0.45, 0.45, 0.08, mat(0xffc94d), x, 1.16, -0.9, 24));
    }
    for (const x of [-2.4, 2.4]) {
      group.add(cylinder(0.02, 0.02, 2, mat(0x343a46), x, 6, -2, 4), cylinder(0.15, 0.55, 0.45, mat(0x2b8a3e), x, 4.9, -2, 18));
      group.add(ball(0.18, glow(0xfff3bf), x, 4.68, -2));
    }
    group.add(pointLight(0xffd8a8, 18, 22, 0, 4.6, 1));
    return group;
  },

  shop() {
    const group = room(tiledFloor('#e9ecef', '#dee2e6'), 0xd3f9d8, 0xb2f2bb, 7);
    const rand = random(17);
    for (const x of [-4.2, 0, 4.2]) {
      for (let level = 0; level < 4; level++) {
        const y = 0.5 + level * 0.95;
        group.add(box(3.7, 0.1, 0.9, mat(0xadb5bd), x, y, -4.8));
        for (let dx = -1.6; dx <= 1.6; dx += 0.45) {
          const h = 0.35 + rand() * 0.4;
          group.add(box(0.34, h, 0.4, mat(PARTY_COLORS[Math.floor(rand() * PARTY_COLORS.length)]), x + dx, y + 0.05 + h / 2, -4.7, 0.04));
        }
      }
    }
    group.add(placed(sign('TOWN MART', 6.4, 1.2, { background: '#2b8a3e', font: 0.66 }), 0, 5.3, -5.4));
    group.add(box(2.4, 1.3, 1, mat(0x1c7ed6), -4.2, 0.65, -0.8, 0.08), box(0.8, 0.55, 0.5, mat(0x343a40), -4.2, 1.58, -0.8, 0.08));
    const cart = new THREE.Group();
    cart.add(box(1.2, 0.7, 0.8, mat(0xced4da, { metalness: 0.6, roughness: 0.3, wireframe: true }), 0, 0.85, 0));
    for (const dx of [-0.45, 0.45]) for (const dz of [-0.3, 0.3]) cart.add(ball(0.12, mat(0x212529), dx, 0.14, dz));
    group.add(placed(cart, 3.6, 0, -1));
    group.add(pointLight(0xffffff, 14, 24, 0, 5, 1));
    return group;
  },

  beach() {
    const group = new THREE.Group();
    group.add(ground(0xf2d59a));
    group.add(ground(0x1c96c5, 160, 70, 0, 0.015, -42));
    const foam = box(160, 0.05, 0.45, mat(0xffffff), 0, 0.04, -7);
    group.add(foam, palm(-6, -3.5, 0.2), palm(6.4, -4.5, -0.22), palm(-9, -6, 0.15), umbrella(-4.2, -2.4, 0xff6b6b), umbrella(4.6, -1.8, 0x7950f2));
    for (const [x, z, color] of [[-4.2, -1, 0x4dabf7], [4.4, -0.2, 0xffa94d]]) group.add(box(1.2, 0.04, 2.2, mat(color), x, 0.03, z));
    group.add(ball(0.42, mat(0xff6b6b), 2.6, 0.42, -1.4));
    for (const [x, y, s] of [[0, 0.25, 1], [-0.45, 0.5, 0.45], [0.45, 0.5, 0.45]]) group.add(box(1.1 * s, 0.5, 1.1 * s, mat(0xd9b475), -2.6 + x, y, -3.6));
    group.add(cylinder(6, 9, 2.4, mat(0x2f9e44), -16, 0, -45, 16), pine(-16, -45, 1.6), pine(-13, -44, 1.2));
    group.userData.animate = (t) => { foam.position.z = -7 + Math.sin(t * 1.6) * 0.45; };
    return group;
  },

  stage() {
    const group = new THREE.Group();
    group.add(ground(0xb4a58c));
    group.add(box(10, FLOOR.stage, 6.4, mat(0x8a5a35), 0, FLOOR.stage / 2, -1.2, 0.05), box(10.2, 0.1, 0.2, mat(0xffd43b), 0, FLOOR.stage - 0.04, 2));
    for (let x = -5.4; x <= 5.4; x += 0.6) group.add(cylinder(0.34, 0.34, 6, mat(Math.round(x / 0.6) % 2 ? 0xc92a2a : 0xa51111), x, 3.6, -4.6, 10));
    group.add(box(11.8, 0.8, 0.8, mat(0x862e2e), 0, 6.8, -4.4, 0.2));
    group.add(placed(sign('TOWN CONTEST', 6.8, 1.1, { background: '#ffd43b', color: '#862e2e', font: 0.6 }), 0, 5.4, -4.1));
    group.add(cylinder(0.04, 0.04, 2, mat(0x495057), 1.8, FLOOR.stage + 1, 1.2, 8), ball(0.16, mat(0x212529), 1.8, FLOOR.stage + 2.1, 1.2));
    for (const x of [-5.6, 5.6]) {
      group.add(cylinder(0.1, 0.1, 6, mat(0x343a46), x, 3, 1, 8), box(0.6, 0.5, 0.6, shared.lampGlass, x, 6.1, 1, 0.1), pointLight(0xfff0d8, 24, 16, x * 0.7, 5, 2));
    }
    for (let i = -3; i <= 3; i++) group.add(house(i * 6.6, -13, WALLS[(i + 3) % WALLS.length], ROOFS[(i + 3) % ROOFS.length], 4.4, 4.6));
    group.add(garland([-7, 6, -2], [-12, 5, -8], { count: 10 }), garland([7, 6, -2], [12, 5, -8], { count: 10 }));
    group.userData.animate = audience(group, [[-7.2, 0, -0.5, 1.2], [-7.6, 0, -2.6, 1.0], [-8.6, 0, 1.2, 1.3], [7.2, 0, -0.5, -1.2], [7.6, 0, -2.6, -1.0], [8.6, 0, 1.2, -1.3]]);
    return group;
  },

  library() {
    const group = room(ground(0x8f6140, 40), 0x8a6a4a, 0x76593e, 7);
    const rand = random(23);
    for (const x of [-4.8, -1.6, 1.6, 4.8]) {
      group.add(box(3, 4.6, 0.5, mat(0x5c3b1e), x, 2.3, -5.3));
      for (let level = 0; level < 4; level++) {
        for (let dx = -1.3; dx < 1.3;) {
          const w = 0.14 + rand() * 0.14, h = 0.6 + rand() * 0.35;
          group.add(box(w, h, 0.3, mat(PARTY_COLORS[Math.floor(rand() * PARTY_COLORS.length)]), x + dx + w / 2, 0.35 + level * 1.08 + h / 2, -5.02));
          dx += w + 0.02;
        }
      }
    }
    group.add(placed(sign('QUIET PLEASE', 4.6, 0.8, { background: '#f8f0dc', color: '#5c3b1e', font: 0.56 }), 0, 5.4, -5.4));
    for (const x of [-3.9, 3.9]) {
      group.add(table(x, -1.4, 0x8a5a35, 2.2), box(0.5, 0.1, 0.36, mat(0x1864ab), x - 0.5, 1.17, -1.3), box(0.5, 0.1, 0.36, mat(0xc92a2a), x - 0.47, 1.27, -1.32));
      group.add(cylinder(0.04, 0.04, 0.6, mat(0xc9a227), x + 0.4, 1.4, -1.5, 8), box(0.6, 0.22, 0.34, mat(0x2b8a3e, { emissive: 0x0b3d17 }), x + 0.4, 1.75, -1.5, 0.08));
    }
    group.add(box(5, 0.03, 4, mat(0x862e2e), 0, 0.02, 0.2), pointLight(0xffd8a8, 16, 22, 0, 4.8, 1));
    return group;
  },

  jail() {
    const bricks = canvasTexture(128, 64, (g) => {
      g.fillStyle = '#4b4f58'; g.fillRect(0, 0, 128, 64);
      g.fillStyle = '#767b86';
      for (const [x, y] of [[2, 2], [66, 2], [-30, 34], [34, 34], [98, 34]]) g.fillRect(x, y, 60, 28);
    }, [8, 6]);
    const group = room(ground(0x5c6068, 40), 0x767b86, 0x5f646e, 6.5);
    group.add(placed(new THREE.Mesh(new THREE.PlaneGeometry(13, 10), new THREE.MeshStandardMaterial({ map: bricks, roughness: 0.95 })), 0, 5, -5.44));
    group.add(placed(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), shared.roomWindow), 3, 4.2, -5.4));
    const iron = mat(0x2b2f36, { metalness: 0.7, roughness: 0.4 });
    for (let x = 2.4; x <= 3.7; x += 0.32) group.add(cylinder(0.04, 0.04, 1.3, iron, x, 4.2, -5.3, 8));
    for (let x = -6.2; x <= 6.2; x += 0.62) group.add(cylinder(0.06, 0.06, 5.2, iron, x, 2.6, -2.9, 8));
    group.add(box(12.6, 0.18, 0.18, iron, 0, 5.2, -2.9), box(12.6, 0.14, 0.14, iron, 0, 2.6, -2.9));
    group.add(box(2.6, 0.25, 1, mat(0x8a5a35), -3.6, 0.8, -4.6), box(0.2, 0.8, 0.9, iron, -4.7, 0.4, -4.6), box(0.2, 0.8, 0.9, iron, -2.5, 0.4, -4.6));
    group.add(placed(sign('TOWN JAIL', 4, 0.9, { background: '#212529', color: '#ffe066', font: 0.6 }), 0, 6, -2.85));
    const bulb = pointLight(0xdbe4ff, 16, 22, 0, 5, 1);
    group.add(bulb);
    group.userData.animate = (t) => { bulb.intensity = 16 - (Math.sin(t * 23) > 0.96 ? 9 : 0); };
    return group;
  },

  forest() {
    const group = new THREE.Group();
    group.add(ground(0x2f6b3a), cylinder(3.6, 3.6, 0.03, mat(0x8a6a45), 0, 0.015, 0, 32));
    const rand = random(41);
    for (let i = 0; i < 80; i++) {
      const x = (rand() - 0.5) * 44, z = -7 - rand() * 22;
      group.add(pine(x, z, 0.8 + rand() * 0.9));
    }
    group.add(pine(-5.2, -3, 1.2), pine(5.4, -2.4, 1.3), pine(-7.5, 1, 1.1), pine(7.8, -0.5, 1.2));
    for (const turn of [0.4, 2.5, 4.6]) {
      const log = cylinder(0.13, 0.13, 1.2, mat(0x5c3b1e), -2.3, 0.14, -1.2, 8);
      log.rotation.set(0, turn, Math.PI / 2);
      group.add(log);
    }
    const flames = [[0xff922b, 0.36, 1], [0xffd43b, 0.22, 0.7]].map(([color, r, h]) => {
      const flame = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), glow(color));
      flame.position.set(-2.3, 0.2 + h / 2, -1.2);
      group.add(flame);
      return flame;
    });
    const fire = pointLight(0xff922b, 22, 14, -2.3, 1.4, -0.8);
    const tent = new THREE.Mesh(new THREE.ConeGeometry(1.7, 2, 4), mat(0xe8590c));
    tent.position.set(3.6, 1, -4.2);
    tent.rotation.y = Math.PI / 4;
    tent.castShadow = true;
    group.add(fire, tent, ball(0.5, mat(0x868e96), 2.6, 0.2, -1.6), ball(0.3, mat(0x868e96), -3.8, 0.15, -2.6));
    group.userData.animate = (t) => {
      flames.forEach((flame, i) => flame.scale.set(1, 1 + Math.sin(t * 13 + i * 2) * 0.22, 1));
      fire.intensity = 22 + Math.sin(t * 17) * 4;
    };
    return group;
  },

  rooftop() {
    const group = new THREE.Group();
    group.add(box(16, 8, 11, mat(0x7b6a63), 0, -4.02, -0.5), ground(0x6b7078, 15.6, 10.6, 0, 0.012, -0.5));
    for (const [w, d, x, z] of [[16, 0.4, 0, -5.8], [0.4, 11, -7.8, -0.5], [0.4, 11, 7.8, -0.5]]) group.add(box(w, 0.9, d, mat(0x9a8880), x, 0.45, z, 0.05));
    for (const x of [-0.8, 0.8]) for (const z of [-4.9, -3.9]) group.add(box(0.14, 1.8, 0.14, mat(0x495057), -5 + x, 0.9, z));
    group.add(cylinder(1.3, 1.3, 2, mat(0xa9713c), -5, 2.8, -4.4, 18), cylinder(0.1, 1.4, 0.8, mat(0x5c3b1e), -5, 4.2, -4.4, 18));
    for (const x of [3.2, 5.6]) group.add(box(1.6, 0.9, 1.1, mat(0xced4da), x, 0.45, -4.6, 0.08), cylinder(0.38, 0.38, 0.06, mat(0x495057), x, 0.93, -4.6, 18));
    group.add(cylinder(0.05, 0.05, 3.4, mat(0x343a46), 6.6, 1.7, -2, 6), box(1.2, 0.06, 0.06, mat(0x343a46), 6.6, 3.1, -2), ball(0.1, glow(0xff4444), 6.6, 3.45, -2));
    skyline(group, -16, -8, 5, 11, 44);
    group.add(garland([-7.6, 3.4, -5.6], [7.6, 3.4, -5.6], { sag: 0.8, count: 22, lights: true }));
    group.add(pointLight(0xffd8a8, 12, 16, 0, 4, 2, true));
    return group;
  },

  hospital() {
    const group = room(tiledFloor('#f1f3f5', '#d8f0ea'), 0xd8f3ec, 0xc3e9df, 6.5);
    for (const x of [-3.3, 3.3]) {
      group.add(box(2.4, 0.55, 3.8, mat(0xadb5bd), x, 0.3, -2.0, 0.08), box(2.2, 0.3, 3.6, mat(0xffffff), x, 0.68, -2.0, 0.1));
      group.add(box(1.6, 0.22, 0.75, mat(0xa5d8ff), x, 0.92, -3.35, 0.1), box(2.4, 1.4, 0.16, mat(0x868e96), x, 0.9, -3.95, 0.05));
    }
    group.add(box(1.5, 0.45, 0.1, mat(0x2f9e44), 0, 5, -5.4), box(0.45, 1.5, 0.11, mat(0x2f9e44), 0, 5, -5.4));
    group.add(placed(sign('TOWN HOSPITAL', 5, 0.8, { color: '#1b5e4a', font: 0.6 }), 0, 3.7, -5.4));
    group.add(cylinder(0.05, 0.05, 3, mat(0xced4da), -1.6, 1.5, -3.4, 8), box(0.4, 0.55, 0.16, mat(0xa5d8ff, { transparent: true, opacity: 0.75 }), -1.6, 2.85, -3.4, 0.08));
    group.add(box(1.2, 0.9, 0.2, mat(0x343a40), 1.7, 2.6, -4.9, 0.06), box(1, 0.06, 0.02, glow(0x51cf66), 1.7, 2.6, -4.78));
    group.add(box(0.12, 3.6, 2.6, mat(0x74c0fc), -5.6, 2.2, -2.6, 0.04), pointLight(0xffffff, 12, 22, 0, 5, 1));
    return group;
  },
};
