// Reusable scenery: trees, houses, signs, lamps, party decorations and so on.
import * as THREE from 'three';
import { box, mat, cylinder, ball } from './character.js';

// Small seeded random so the town looks the same on every render.
export function random(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
}

export const PARTY_COLORS = [0xff2d55, 0xffa94d, 0xffd43b, 0x51cf66, 0x339af0, 0xb197fc, 0xf783ac];

// Materials the sky changes with the time of day.
export const shared = {
  windowGlass: new THREE.MeshStandardMaterial({ color: 0x9fd4ff, emissive: 0xffc861, emissiveIntensity: 0, roughness: 0.2 }),
  roomWindow: new THREE.MeshBasicMaterial({ color: 0x9fd4ff }),
  lampGlass: new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffd36b, emissiveIntensity: 0.1 }),
  nightLights: [],
};

export function canvasTexture(width, height, draw, repeat) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(...repeat);
  }
  return texture;
}

export function sign(text, width, height, { background = null, color = '#fff', font = 0.55 } = {}) {
  const texture = canvasTexture(Math.round(width * 110), Math.round(height * 110), (g, w, h) => {
    if (background) { g.fillStyle = background; g.fillRect(0, 0, w, h); }
    g.fillStyle = color;
    g.font = `900 ${h * font}px "Arial Black", Arial, sans-serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2, w * 0.92);
  });
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, transparent: true }));
}

export function placed(object, x, y, z) {
  object.position.set(x, y, z);
  return object;
}

export function ground(color, width = 160, depth = width, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, depth), mat(color, { roughness: 0.95 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y, z);
  mesh.receiveShadow = true;
  return mesh;
}

export function tiledFloor(a, b, size = 40, tile = 1.2) {
  const texture = canvasTexture(64, 64, (g) => {
    g.fillStyle = a; g.fillRect(0, 0, 64, 64);
    g.fillStyle = b; g.fillRect(0, 0, 32, 32); g.fillRect(32, 32, 32, 32);
  }, [size / tile / 2, size / tile / 2]);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 }));
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  return mesh;
}

export function pointLight(color, intensity, distance, x, y, z, nightOnly = false) {
  const light = new THREE.PointLight(color, intensity, distance, 1.5);
  light.position.set(x, y, z);
  if (nightOnly) shared.nightLights.push({ light, intensity });
  return light;
}

export function tree(x, z, scale = 1) {
  const group = new THREE.Group();
  group.add(cylinder(0.22, 0.3, 1.6, mat(0x7a4a28), 0, 0.8, 0, 8));
  group.add(box(1.9, 1.3, 1.9, mat(0x2f9e44), 0, 2.1, 0, 0.45));
  group.add(box(1.3, 1.0, 1.3, mat(0x40b95a), 0.1, 3.0, 0, 0.38));
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  return group;
}

export function pine(x, z, scale = 1) {
  const group = new THREE.Group();
  group.add(cylinder(0.18, 0.26, 1.2, mat(0x5c3b1e), 0, 0.6, 0, 8));
  for (let i = 0; i < 3; i++) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3 - i * 0.32, 1.5, 7), mat(i % 2 ? 0x1f6b42 : 0x185a37));
    cone.position.y = 1.7 + i * 0.85;
    cone.castShadow = true;
    group.add(cone);
  }
  group.position.set(x, 0, z);
  group.scale.setScalar(scale);
  return group;
}

export function palm(x, z, lean = 0.18) {
  const group = new THREE.Group();
  for (let i = 0; i < 6; i++) group.add(cylinder(0.17 - i * 0.012, 0.21 - i * 0.012, 0.75, mat(0xa9783f), i * i * lean * 0.09, 0.35 + i * 0.68, 0, 8));
  const top = new THREE.Group();
  for (let i = 0; i < 7; i++) {
    const leaf = new THREE.Group();
    leaf.add(box(2.1, 0.07, 0.6, mat(0x2b8a3e), 1.05, 0, 0, 0.03));
    leaf.rotation.set(0, (i / 7) * Math.PI * 2, -0.38);
    top.add(leaf);
  }
  top.add(ball(0.22, mat(0x6b4423), 0.2, -0.2, 0.2), ball(0.22, mat(0x6b4423), -0.2, -0.22, 0.1));
  top.position.set(lean * 2.3, 4.3, 0);
  group.add(top);
  group.position.set(x, 0, z);
  return group;
}

export function house(x, z, wall, roof, width, height) {
  const group = new THREE.Group();
  group.add(box(width, height, 3.4, mat(wall), 0, height / 2, 0, 0.08));
  const top = new THREE.Mesh(new THREE.ConeGeometry(width * 0.78, 1.9, 4), mat(roof));
  top.position.y = height + 0.93;
  top.rotation.y = Math.PI / 4;
  top.scale.z = 0.85;
  top.castShadow = true;
  group.add(top);
  group.add(box(0.95, 1.75, 0.12, mat(0x6b3f22), 0, 0.88, 1.72, 0.04));
  for (let row = 1.45; row < height - 0.4; row += 1.6) {
    for (const side of [-1, 1]) {
      group.add(box(0.95, 0.95, 0.1, mat(0xffffff), side * width * 0.29, row + 0.25, 1.71));
      group.add(box(0.78, 0.78, 0.14, shared.windowGlass, side * width * 0.29, row + 0.25, 1.72));
    }
  }
  group.position.set(x, 0, z);
  return group;
}

export function lamp(x, z, light = true) {
  const group = new THREE.Group();
  group.add(cylinder(0.09, 0.12, 4.2, mat(0x343a46), 0, 2.1, 0, 8));
  group.add(box(0.5, 0.45, 0.5, shared.lampGlass, 0, 4.35, 0, 0.12));
  if (light) group.add(pointLight(0xffc46b, 22, 14, 0, 4.1, 0.4, true));
  group.position.set(x, 0, z);
  return group;
}

export function car(x, z, color, turn = 0) {
  const group = new THREE.Group();
  group.add(box(2.5, 0.62, 1.3, mat(color, { roughness: 0.35 }), 0, 0.62, 0, 0.18));
  group.add(box(1.35, 0.58, 1.2, mat(color, { roughness: 0.35 }), -0.15, 1.18, 0, 0.2));
  group.add(box(1.2, 0.38, 1.22, mat(0x26384d, { roughness: 0.15, metalness: 0.4 }), -0.15, 1.2, 0, 0.1));
  for (const dx of [-0.8, 0.8]) {
    for (const dz of [-0.66, 0.66]) {
      const wheel = cylinder(0.33, 0.33, 0.22, mat(0x16171c), dx, 0.33, dz, 16);
      wheel.rotation.x = Math.PI / 2;
      group.add(wheel);
    }
  }
  group.add(box(0.08, 0.16, 0.9, shared.lampGlass, 1.27, 0.66, 0));
  group.position.set(x, 0, z);
  group.rotation.y = turn;
  return group;
}

export function balloons(x, z, height = 3.2, seed = 3) {
  const group = new THREE.Group();
  const rand = random(seed);
  for (let i = 0; i < 5; i++) {
    const dx = (rand() - 0.5) * 1.1;
    const y = height + rand() * 0.9;
    const balloon = ball(0.34, mat(PARTY_COLORS[(i + seed) % PARTY_COLORS.length], { roughness: 0.25 }), dx, y, (rand() - 0.5) * 0.6);
    balloon.scale.y = 1.2;
    const string = cylinder(0.008, 0.008, y - 0.4, mat(0xdddddd), dx / 2, (y - 0.4) / 2, 0, 4);
    string.rotation.z = -Math.atan2(dx, y);
    group.add(balloon, string);
  }
  group.position.set(x, 0, z);
  return group;
}

const flagShape = new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-0.2, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0, -0.5)]));
const flagMaterials = PARTY_COLORS.map((color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
const bulbMaterials = [0xfff3bf, 0xffd8a8, 0xffec99].map((color) => new THREE.MeshBasicMaterial({ color }));
const bulbShape = new THREE.SphereGeometry(0.09, 8, 6);

// A sagging rope from one point to another, hung with flags or light bulbs.
export function garland(from, to, { sag = 0.7, count = 18, lights = false } = {}) {
  const group = new THREE.Group();
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const at = (k) => a.clone().lerp(b, k).add(new THREE.Vector3(0, -sag * 4 * k * (1 - k), 0));
  const points = Array.from({ length: 25 }, (_, i) => at(i / 24));
  group.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0x222228 })));
  for (let i = 0; i < count; i++) {
    const item = lights
      ? new THREE.Mesh(bulbShape, bulbMaterials[i % bulbMaterials.length])
      : new THREE.Mesh(flagShape, flagMaterials[i % flagMaterials.length]);
    item.position.copy(at((i + 0.5) / count));
    if (lights) item.position.y -= 0.1;
    group.add(item);
  }
  return group;
}

export function fence(z, width, color = 0x9c6b3f, height = 2) {
  const group = new THREE.Group();
  for (let x = -width / 2; x <= width / 2; x += 0.55) group.add(box(0.46, height, 0.12, mat(color), x, height / 2, z, 0.04));
  group.add(box(width, 0.14, 0.08, mat(0x6b4423), 0, height * 0.75, z + 0.1), box(width, 0.14, 0.08, mat(0x6b4423), 0, height * 0.28, z + 0.1));
  return group;
}

export function table(x, z, top = 0xffffff, width = 1.8, depth = 1, height = 1.05) {
  const group = new THREE.Group();
  group.add(box(width, 0.12, depth, mat(top), 0, height, 0, 0.03));
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) group.add(box(0.1, height, 0.1, mat(0x555b66), dx * (width / 2 - 0.15), height / 2, dz * (depth / 2 - 0.12)));
  group.position.set(x, 0, z);
  return group;
}

export function cake() {
  const group = new THREE.Group();
  group.add(cylinder(0.5, 0.5, 0.3, mat(0xfff0f6), 0, 0.15, 0, 24), cylinder(0.34, 0.34, 0.24, mat(0xf783ac), 0, 0.42, 0, 24));
  const flame = new THREE.MeshBasicMaterial({ color: 0xffc53d });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    group.add(cylinder(0.025, 0.025, 0.22, mat(0x339af0), Math.cos(a) * 0.2, 0.65, Math.sin(a) * 0.2, 6));
    group.add(placed(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), flame), Math.cos(a) * 0.2, 0.8, Math.sin(a) * 0.2));
  }
  return group;
}

export function fishBowl() {
  const group = new THREE.Group();
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.35, roughness: 0.05, metalness: 0.1 });
  group.add(placed(new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 16), glass), 0, 0.5, 0));
  group.add(cylinder(0.3, 0.3, 0.06, mat(0x4dabf7), 0, 0.12, 0, 24));
  const fish = new THREE.Group();
  const body = ball(0.16, mat(0xff8c1a, { emissive: 0x5a2400 }), 0, 0, 0);
  body.scale.set(1.4, 0.9, 0.7);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.2, 4), mat(0xff8c1a));
  tail.rotation.z = -Math.PI / 2;
  tail.position.x = -0.28;
  fish.add(body, tail, ball(0.03, mat(0x111111), 0.17, 0.04, 0.09));
  fish.position.y = 0.48;
  group.add(fish);
  group.userData.fish = fish;
  return group;
}

export function hoop(z) {
  const group = new THREE.Group();
  const white = mat(0xffffff);
  group.add(cylinder(0.14, 0.14, 5, mat(0x9aa3ad), 0, 2.5, z - 0.9));
  group.add(box(3, 1.9, 0.12, white, 0, 5.2, z - 0.6, 0.05), box(1.0, 0.7, 0.02, mat(0xe8590c), 0, 4.95, z - 0.52), box(0.86, 0.56, 0.03, white, 0, 4.95, z - 0.52));
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.06, 8, 24), mat(0xff5a1f));
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 4.6, z);
  group.add(rim);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const cord = cylinder(0.012, 0.012, 0.55, white, Math.cos(a) * 0.38, 4.33, z + Math.sin(a) * 0.38, 4);
    cord.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
    group.add(cord);
  }
  return group;
}

export function umbrella(x, z, color) {
  const group = new THREE.Group();
  group.add(cylinder(0.06, 0.06, 2.6, mat(0xdee2e6), 0, 1.3, 0, 8));
  const top = new THREE.Mesh(new THREE.ConeGeometry(1.4, 0.6, 10), mat(color));
  top.position.y = 2.75;
  top.castShadow = true;
  group.add(top);
  group.position.set(x, 0, z);
  return group;
}
