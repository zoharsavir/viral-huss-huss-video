// Stages each shot (who stands where, doing what, seen from where) and renders any moment t.
import * as THREE from 'three';
import { createCharacter, box, mat } from './character.js';
import { createWorld } from './world.js';
import { INDOOR, FLOOR } from './places.js';
import { table, cake, fishBowl } from './props.js';
import { shotAt, hussHit } from './story.js';

const HERO = { shirt: 0xe03131, pants: 0x2b3a67, hairStyle: 'spiky', hairColor: 0x2b1a10, badge: 0xffe066 };
const RIVAL = { shirt: 0x212529, pants: 0x495057, hairStyle: 'cap', hairColor: 0xe8590c, badge: 0x22d3ee, skin: 0xe0ac69 };
const BOSS = { shirt: 0x364a63, pants: 0x1f2a3a, hairStyle: 'flat', hairColor: 0xadb5bd, tie: 0xc92a2a, hat: 'top' };

const GIRL = { shirt: 0xf06595, pants: 0x343a40, hairStyle: 'long', hairColor: 0x3b1f14, badge: 0x8ce99a };
const ALIEN = { alien: true, skin: 0x7bea6a, hairStyle: 'none', shirt: 0xadb5bd, pants: 0x5f3dc4, badge: 0x39ff88 };
// Where the three aliens stand: in front when they are on their own, otherwise around the others.
const ALIENS_ALONE = [[0, 0.9], [-1.55, -0.2], [1.6, -0.3]];
const ALIENS_AMONG = [[-2.05, -0.5], [2.05, -0.6], [0, -1.9]];

const EXTRAS = [
  { shirt: 0x1c7ed6, pants: 0x343a40, hairStyle: 'cap', hairColor: 0x0b4f8a },
  { shirt: 0xf06595, pants: 0x5f3dc4, hairStyle: 'long', hairColor: 0xf2c14e, skin: 0xf1c27d },
  { shirt: 0x2f9e44, pants: 0x495057, hairStyle: 'flat', hairColor: 0x111111, skin: 0x8d5524 },
  { shirt: 0xf59f00, pants: 0x1864ab, hairStyle: 'bun', hairColor: 0x6b2d1a },
  { shirt: 0x7048e8, pants: 0x212529, hairStyle: 'spiky', hairColor: 0xd9480f, skin: 0xe0ac69 },
  { shirt: 0x0ca678, pants: 0x364fc7, hairStyle: 'long', hairColor: 0x1b1b1b, skin: 0xc68642 },
  { shirt: 0xf8f9fa, pants: 0x862e9c, hairStyle: 'flat', hairColor: 0x8a5a2b },
  { shirt: 0x343a40, pants: 0x5c940d, hairStyle: 'cap', hairColor: 0xc92a2a, skin: 0xf1c27d },
  { shirt: 0x15aabf, pants: 0x495057, hairStyle: 'bun', hairColor: 0x2b1a10, skin: 0x8d5524 },
];

// [x, z] spots around the hero, kept narrow because the frame is 9:16.
const SPOTS = [[-1.95, -0.7], [1.95, -0.9], [-1.0, -2.5], [1.1, -2.7], [-2.9, -2.9], [2.9, -2.6], [0.1, -4.0], [-2.1, -4.8], [2.2, -4.6]];

// Narrow places get the crowd squeezed between the walls.
const SPREAD = { house: 0.85, school: 0.9, gym: 0.85, library: 0.9, jail: 0.85, pizza: 0.9, shop: 0.9, hospital: 0.85 };

const HOLDS = { dribble: 'ball', shoot: 'ball', eat: 'pizza', read: 'book', phone: 'phone', smoke: 'joint', chill: 'joint' };
const WATER = -1.3;   // how deep swimmers sit

// What everybody else does while the hero does something only one person would.
const EXTRA_ACTION = {
  huss: 'shock', fall: 'shock', angry: 'shock', shoot: 'cheer', flex: 'clap',
  sleep: 'idle', train: 'idle', pushup: 'idle', dribble: 'idle', cry: 'idle', think: 'idle', sneak: 'idle', sit: 'sit', hack: 'idle',
};

export function createDirector(width, height) {
  const canvas = document.createElement('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0x000000, 40, 90);
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 200);

  const world = createWorld();
  scene.add(world.root);

  const hero = createCharacter(HERO);
  const rival = createCharacter(RIVAL);
  const boss = createCharacter(BOSS);
  const extras = EXTRAS.map(createCharacter);
  const girl = createCharacter(GIRL);
  const aliens = [0, 1, 2].map(() => createCharacter(ALIEN));
  scene.add(hero.root, rival.root, boss.root, girl.root, ...aliens.map((c) => c.root), ...extras.map((c) => c.root));

  // The mothership.
  const ufo = new THREE.Group();
  const hull = mat(0x8f9bb3, { metalness: 0.7, roughness: 0.3 });
  const lamp = mat(0x39ff88, { emissive: 0x22ff77, emissiveIntensity: 1 });
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 2.3, 0.5, 28), hull);
  top.position.y = 0.25;
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 1.1, 0.4, 28), hull);
  belly.position.y = -0.2;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.9, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    mat(0x74f0ff, { emissive: 0x1598aa, emissiveIntensity: 0.8 }));
  dome.position.y = 0.5;
  const beam = new THREE.Mesh(new THREE.ConeGeometry(1.9, 5.5, 24, 1, true), new THREE.MeshBasicMaterial({
    color: 0x7dffb0, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false,
  }));
  beam.position.y = -3.1;
  ufo.add(top, belly, dome, beam);
  for (let i = 0; i < 10; i++) {
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lamp);
    light.position.set(Math.cos((i / 10) * Math.PI * 2) * 2.3, 0, Math.sin((i / 10) * Math.PI * 2) * 2.3);
    ufo.add(light);
  }
  scene.add(ufo);

  const chair = new THREE.Group();
  chair.add(box(1.3, 0.16, 1.0, mat(0x22252b), 0, 0.5, -0.05, 0.06));
  chair.add(box(1.2, 1.5, 0.18, mat(0xe8590c), 0, 1.25, -0.55, 0.08));
  chair.add(box(0.2, 0.5, 0.2, mat(0x9aa3ad), 0, 0.25, -0.05));
  scene.add(chair);

  // The hacker's desk: a laptop, and a big screen of green code behind the chair.
  const desk = new THREE.Group();
  desk.add(box(2.0, 0.1, 0.75, mat(0x3a3f4b), 0, 1.12, 1.15, 0.03));
  for (const x of [-0.9, 0.9]) desk.add(box(0.12, 1.1, 0.6, mat(0x22252b), x, 0.55, 1.15));
  const metal = mat(0xb8c0cc, { metalness: 0.6, roughness: 0.35 });
  const glow = mat(0x39ff88, { emissive: 0x22ff77, emissiveIntensity: 1 });
  desk.add(box(0.85, 0.05, 0.45, metal, 0, 1.2, 1.05));
  const lid = new THREE.Group();
  lid.position.set(0, 1.22, 1.3);
  lid.rotation.x = 0.2;
  lid.add(box(0.85, 0.52, 0.04, metal, 0, 0.26, 0), box(0.77, 0.44, 0.01, glow, 0, 0.26, -0.026), box(0.14, 0.14, 0.01, glow, 0, 0.26, 0.026));
  desk.add(lid);
  const code = document.createElement('canvas');
  code.width = 512;
  code.height = 288;
  const pen = code.getContext('2d');
  pen.fillStyle = '#03150b';
  pen.fillRect(0, 0, code.width, code.height);
  pen.font = 'bold 20px monospace';
  for (let row = 0; row < 12; row++) {
    const text = Array.from({ length: 40 }, (_, i) => ((i * 7 + row * 13) % 5 === 0 ? ' ' : '01<>{}/#$'[(i * 11 + row * 3) % 10])).join('');
    pen.fillStyle = row % 4 === 0 ? '#b6ffd2' : '#22e66c';
    pen.fillText(text, 14 + (row % 3) * 18, 24 + row * 23);
  }
  const codeMap = new THREE.CanvasTexture(code);
  codeMap.colorSpace = THREE.SRGBColorSpace;
  const bigScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.0), new THREE.MeshBasicMaterial({ map: codeMap }));
  bigScreen.position.set(0, 2.75, -1.15);
  // When the whole crowd hacks, everyone gets a smaller desk and a chair of their own.
  const stations = EXTRAS.map(() => {
    const table = desk.clone();
    table.scale.x = 0.7;
    const seat = chair.clone();
    scene.add(table, seat);
    return { table, seat };
  });
  desk.add(bigScreen);
  scene.add(desk);

  // A small table with a birthday cake or the town's famous goldfish.
  const cakeTable = table(-1.3, 1.5, 0xf783ac, 0.9, 0.8, 0.85);
  const birthdayCake = cake();
  birthdayCake.position.y = 0.92;
  cakeTable.add(birthdayCake);
  const fishTable = table(1.3, 1.5, 0x74c0fc, 0.9, 0.8, 0.85);
  const bowl = fishBowl();
  bowl.position.y = 0.9;
  fishTable.add(bowl);
  scene.add(cakeTable, fishTable);

  // Party extras: coloured lights and confetti.
  const discoLights = [0xff2d95, 0x22d3ee, 0xfacc15].map((color) => {
    const light = new THREE.PointLight(color, 0, 16, 1.4);
    scene.add(light);
    return light;
  });
  const confetti = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.12, 0.2),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    220,
  );
  const confettiColors = [0xff2d95, 0x22d3ee, 0xfacc15, 0x4ade80, 0xa78bfa].map((c) => new THREE.Color(c));
  for (let i = 0; i < confetti.count; i++) confetti.setColorAt(i, confettiColors[i % confettiColors.length]);
  confetti.frustumCulled = false;
  scene.add(confetti);
  const dummy = new THREE.Object3D();

  let timeline = null;

  function stand(character, x, z, turn, action, t, phase, floor) {
    character.root.visible = true;
    character.root.position.set(x, 0, z);
    character.root.rotation.set(0, turn, 0);
    character.pose(action, t, phase);
    character.root.position.y = floor + character.root.userData.lift;
  }

  function placeActors(shot, t) {
    const action = shot.action;
    const floor = FLOOR[shot.place] ?? 0;
    const spread = SPREAD[shot.place] ?? 1;
    const inPool = shot.place === 'pool';
    const hats = shot.things.includes('hats');
    const count = { crowd: extras.length, friends: 3, boss: 4 }[shot.cast] ?? 0;
    const laughing = action === 'laugh';

    // Walking and running come toward the camera and arrive near the hero mark.
    let travel = 0;
    if (action === 'walk') travel = (t - shot.duration) * 1.5;
    if (action === 'run') travel = (t - shot.duration) * 3.4;
    travel = Math.max(travel, -7);

    const chanting = shot.huss && t >= shot.hussAt - 0.05;
    const actionTime = chanting ? t - shot.hussAt : t;
    let heroAction = action;
    if (laughing && (count || shot.cast === 'duo')) heroAction = 'sad';

    // ---------- the hero ----------
    let x = 0, z = 0.6 + travel, turn = 0, height = floor;
    const couple = shot.things.includes('couple') && shot.cast !== 'duo' && shot.cast !== 'empty';
    if (shot.cast === 'duo') { x = -1.05; turn = 0.4; }
    if (couple) { x = -0.82; turn = 0.18; }
    if (heroAction === 'sneak') { x = Math.min(0, -2.6 + t * 1.1); turn = x < 0 ? 0.7 : 0; }
    if (heroAction === 'pushup') { x = -1.2; z = 0.4; turn = 1.3; }
    if (heroAction === 'shoot' && (shot.place === 'court' || shot.place === 'stadium')) turn = Math.PI;
    if (heroAction === 'swim' && inPool) { z = -2.4; height = WATER; }
    if (inPool && heroAction !== 'swim') z = 0.4 + travel;

    hero.hold(HOLDS[heroAction]
      ?? (shot.things.includes('trophy') ? 'trophy' : shot.things.includes('ball') ? 'ball' : shot.things.includes('phone') ? 'phone' : null));
    hero.setHat(false);
    stand(hero, x, z, turn, heroAction, actionTime, 0, height);
    if (heroAction === 'idle' && shot.secret) hero.setMood('smirk');
    hero.root.visible = shot.cast !== 'empty' && shot.cast !== 'boss';

    chair.visible = (heroAction === 'sit' || heroAction === 'hack') && hero.root.visible;
    chair.position.set(x, floor, z);
    desk.visible = heroAction === 'hack' && hero.root.visible;
    desk.position.set(x, floor, z);
    bigScreen.visible = shot.cast !== 'crowd';   // it would hide the people behind

    if (heroAction === 'sleep') {
      const bed = shot.place === 'house' || shot.place === 'hospital';
      hero.root.rotation.x = -Math.PI / 2;
      hero.root.position.set(bed ? -3.3 : 0, floor + (bed ? 1.1 : 0.3), bed ? -0.9 : 1.4);
    }

    girl.root.visible = couple;
    if (couple) {
      girl.hold(HOLDS[heroAction] ?? null);
      girl.setHat(false);
      stand(girl, 0.82, z, -0.18, heroAction, actionTime, 0.9, height);
    }

    // ---------- the visitors ----------
    const invaded = shot.things.includes('aliens');
    aliens.forEach((alien, i) => {
      alien.root.visible = invaded;
      if (!invaded) return;
      const [ax, az] = (shot.cast === 'empty' ? ALIENS_ALONE : ALIENS_AMONG)[i];
      // While the town panics, the aliens look ready to fight.
      const does = action === 'shock' || action === 'angry' ? 'angry' : action;
      alien.hold(HOLDS[does] ?? null);
      stand(alien, ax * spread, az + travel * 0.9, 0, does, actionTime, i * 0.8, floor);
    });
    ufo.visible = shot.things.includes('ufo') && !INDOOR.has(shot.place);
    ufo.position.set(Math.sin(t * 0.7) * 0.4, floor + 5.6 + Math.sin(t * 1.6) * 0.2, -7);
    ufo.rotation.y = t * 0.8;

    // ---------- rival, boss, everybody else ----------
    rival.root.visible = shot.cast === 'duo';
    if (rival.root.visible) {
      const does = laughing ? 'laugh' : action === 'huss' ? 'shock' : action === 'idle' ? 'flex' : EXTRA_ACTION[action] ?? action;
      rival.hold(HOLDS[does] ?? null);
      rival.setHat(hats);
      stand(rival, 1.15, 0.45, -0.4, does, t, 0.6, floor);
    }

    boss.root.visible = shot.cast === 'boss';
    if (boss.root.visible) {
      boss.hold(HOLDS[action] ?? null);
      stand(boss, 0, 0.7 + travel, 0, action === 'huss' ? 'shock' : action, t, 0, floor);
    }

    extras.forEach((extra, i) => {
      // The aliens take up three places, so fewer townspeople fit around them.
      const spot = SPOTS[invaded ? i + 3 : i];
      extra.root.visible = i < count && Boolean(spot);
      const { table: station, seat } = stations[i];
      station.visible = seat.visible = false;
      if (!extra.root.visible) return;
      let [ex, ez] = spot;
      if (shot.cast === 'boss') ez -= 1.6;
      ex *= spread;
      ez += travel * 0.9;
      // While laughing everyone turns toward the hero.
      const toward = laughing ? THREE.MathUtils.clamp(Math.atan2(-ex, 0.6 - ez), -1.2, 1.2) : 0;
      let does = EXTRA_ACTION[action] ?? action;
      if (shot.cast === 'boss') does = action === 'shock' || action === 'angry' ? 'shock' : 'idle';
      if (action === 'hack' && shot.cast === 'crowd') does = 'hack';
      let level = floor;
      if (inPool) {
        ez -= 1.6;
        level = WATER;
        if (does === 'idle' || does === 'dance') does = 'swim';
      }
      extra.hold(HOLDS[does] === 'ball' ? null : HOLDS[does] ?? null);
      extra.setHat(hats);
      const local = action === 'huss' ? Math.max(0, actionTime - 0.3) : t;
      stand(extra, ex, ez, toward, does, local, i * 0.37, level);
      station.visible = seat.visible = does === 'hack';
      station.position.set(ex, level, ez);
      seat.position.set(ex, level, ez);
    });

    cakeTable.visible = shot.things.includes('cake') && shot.place !== 'party' && !inPool;
    fishTable.visible = shot.things.includes('fish') && !inPool;
    cakeTable.position.y = fishTable.position.y = floor;
    const fish = bowl.userData.fish;
    fish.position.set(Math.cos(t * 2) * 0.16, 0.48 + Math.sin(t * 3) * 0.05, Math.sin(t * 2) * 0.16);
    fish.rotation.y = -t * 2 - Math.PI / 2;
  }

  function placeCamera(shot, t) {
    const p = Math.min(t / shot.duration, 1);
    const ease = p * p * (3 - 2 * p);
    const indoors = INDOOR.has(shot.place);
    const flip = shot.index % 2 ? -1 : 1;
    const look = new THREE.Vector3(0, 1.8, 0.4);
    const at = new THREE.Vector3();
    let fov = 45;

    switch (shot.shot) {
      case 'aerial':
        if (indoors) { at.set(flip * (3 - ease), 6.6 - ease, 12 - ease * 1.5); look.set(0, 1.4, -1); }
        else { at.set(flip * (8 - ease * 3), 10 - ease * 2.5, 18 - ease * 4); look.set(0, 1.2, -2.5); }
        break;
      case 'wide': {
        const distance = (indoors ? 11.5 : 13.6) - ease * 2;
        at.set(flip * (1.4 - ease), 4.2 - ease, distance);
        look.set(0, 1.7, -1);
        break;
      }
      case 'close':
        at.set(flip * 0.7 * (1 - ease), 2.55, 5.4 - ease * 0.9);
        look.set(0, shot.action === 'sit' ? 1.95 : 2.2, 0.6);
        break;
      case 'face':
        at.set(flip * 0.3, 2.45, 4.1 - ease * 0.5);
        look.set(0, 2.42, 0.6);
        fov = 40;
        break;
      case 'low':
        at.set(0.9 - ease * 0.5, 0.75, 8.2 - ease * 0.8);
        look.set(0, 1.9, 0.6);
        break;
      case 'side':
        at.set(flip * (5.8 - ease * 1.2), 2.8, 6.4);
        look.set(0, 1.6, 0.4);
        break;
      case 'orbit': {
        const angle = flip * (0.55 - ease * 0.8);
        at.set(Math.sin(angle) * 8.6, 3.0, Math.cos(angle) * 8.6 + 0.6);
        break;
      }
      default:
        at.set(0.35, 2.9, 9.6 - ease * 1.6);
    }

    if (shot.action === 'walk' || shot.action === 'run') {
      const z = hero.root.position.z - 0.6;
      at.z += z * 0.45;
      look.z += z * 0.7;
    }
    if (shot.action === 'sleep' && (shot.place === 'house' || shot.place === 'hospital')) {
      at.set(0.8, 5.4 - ease * 0.6, 4.6 - ease);
      look.set(-3.1, 0.8, -2.2);
    }
    if (shot.action === 'pushup' || shot.action === 'fall') look.y = 1.0;
    if (shot.action === 'chill') look.y = 1.25;
    if (shot.action === 'shoot' && shot.cast === 'hero') {
      at.set(3.4 - ease, 3.4, 9);
      look.set(0, 3.1, -2);
    }
    if (shot.shot === 'wide' || shot.shot === 'aerial') {
      if (shot.place === 'pool') { at.y += 4.5; look.z -= 2.5; look.y -= 1; }
      if (shot.place === 'beach') { at.y += 2.2; look.z -= 1; }
    }
    // Follow the hero up onto a stage or down into the pool.
    const lift = (FLOOR[shot.place] ?? 0) + (shot.place === 'pool' && shot.action === 'swim' && shot.cast === 'hero' ? WATER : 0);
    at.y += lift;
    look.y += lift;
    if (shot.place === 'pool' && shot.action === 'swim' && shot.cast === 'hero') { at.z -= 2.2; look.z -= 2.6; at.y += 1.2; }

    if (shot.huss && t >= shot.hussAt) {
      const since = t - shot.hussAt;
      const { index, age } = hussHit(since);
      const hit = Math.exp(-age * 12);
      fov = 45 - hit * 6 - index * 1.2;                       // punch in, tighter every huss
      const shake = hit * 0.12;
      at.x += Math.sin(since * 93) * shake;
      at.y += Math.cos(since * 77) * shake;
      camera.up.set(Math.sin((index % 2 ? 1 : -1) * 0.05 * hit), 1, 0).normalize();
    } else {
      camera.up.set(0, 1, 0);
      at.x += Math.sin(t * 1.3 + shot.index) * 0.04;          // hand-held drift
      at.y += Math.sin(t * 1.9) * 0.025;
    }

    // Every cut starts with a tiny push in.
    fov += Math.exp(-t * 14) * 4;
    camera.fov = fov;
    camera.position.copy(at);
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }

  function party(shot, t) {
    const on = shot.action === 'dance' || (shot.action === 'cheer' && shot.cast === 'crowd');
    confetti.visible = on;
    discoLights.forEach((light, i) => {
      const angle = t * 2.4 + (i * Math.PI * 2) / 3;
      light.intensity = on && shot.time !== 'day' ? 30 : 0;
      light.position.set(Math.cos(angle) * 3.2, 3.6, Math.sin(angle) * 2 - 0.5);
    });
    if (!on) return;
    for (let i = 0; i < confetti.count; i++) {
      const a = (i * 0.618034) % 1;
      const b = (i * 0.414214) % 1;
      const c = (i * 0.732051) % 1;
      const fall = (((c * 7 - t * (0.9 + a * 0.9)) % 7) + 7) % 7;
      dummy.position.set((a - 0.5) * 11 + Math.sin(t * 2 + i) * 0.25, fall, (b - 0.5) * 9 - 1);
      dummy.rotation.set(t * 3 + i, t * 2 + i * 0.5, i);
      dummy.updateMatrix();
      confetti.setMatrixAt(i, dummy.matrix);
    }
    confetti.instanceMatrix.needsUpdate = true;
  }

  return {
    canvas,
    setTimeline(next) { timeline = next; },
    resize(w, h) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
    },
    render(time) {
      const shot = shotAt(timeline, time);
      const t = Math.max(0, time - shot.start);
      // Until the chant starts, show the scene the line describes.
      const now = shot.lead && t < shot.hussAt - 0.05 ? { ...shot, ...shot.lead, duration: shot.hussAt, huss: false } : shot;
      world.set(scene, now.place, now.time, time);
      placeActors(now, t);
      party(now, time);
      placeCamera(now, t);
      renderer.render(scene, camera);
    },
  };
}
