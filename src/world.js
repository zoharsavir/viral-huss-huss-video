// The town: shows the current place and sets the sky and lighting for the time of day.
import * as THREE from 'three';
import { builders, INDOOR } from './places.js';
import { shared, random } from './props.js';

export function createWorld() {
  const root = new THREE.Group();
  const places = {};

  const hemi = new THREE.HemisphereLight(0xffffff, 0x445544, 1);
  const sun = new THREE.DirectionalLight(0xffffff, 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 60 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.03;
  const fill = new THREE.DirectionalLight(0xffe4cc, 0.4);   // from the camera side, so faces read
  fill.position.set(2, 4, 12);
  root.add(hemi, sun, sun.target, fill);

  const sky = (top, bottom) => {
    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 512;
    const g = canvas.getContext('2d');
    const gradient = g.createLinearGradient(0, 0, 0, 512);
    gradient.addColorStop(0, top);
    gradient.addColorStop(0.7, bottom);
    g.fillStyle = gradient;
    g.fillRect(0, 0, 4, 512);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  };

  const rand = random(99);
  const starPositions = [];
  for (let i = 0; i < 500; i++) starPositions.push((rand() - 0.5) * 140, 6 + rand() * 50, -55 - rand() * 10);
  const starGeometry = new THREE.BufferGeometry();
  starGeometry.setAttribute('position', new THREE.Float32BufferAttribute(starPositions, 3));
  const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, fog: false }));
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1.7, 24, 16), new THREE.MeshBasicMaterial({ color: 0xfff6d5, fog: false }));
  moon.position.set(6.5, 19, -50);
  const clouds = new THREE.Group();
  for (let i = 0; i < 12; i++) {
    const cloud = new THREE.Group();
    const white = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false });
    cloud.add(new THREE.Mesh(new THREE.BoxGeometry(5, 1.2, 1), white));
    const puff = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 1), white);
    puff.position.set(0.5, 0.9, 0);
    cloud.add(puff);
    cloud.position.set((i - 6) * 8 + rand() * 4, 11 + rand() * 16, -52);
    clouds.add(cloud);
  }
  root.add(stars, moon, clouds);

  const MOODS = {
    day: { sky: sky('#3d96f2', '#d5efff'), hemi: [0xe3f0ff, 0x6a8452, 1.5], sun: [0xfff1d6, 2.1], from: [7, 13, 9], fill: 0.35, fog: 0xcfe9ff },
    sunset: { sky: sky('#3a3475', '#ff9d5c'), hemi: [0xffc4a3, 0x513a5c, 1.25], sun: [0xff8f4d, 2.2], from: [-11, 6, 7], fill: 0.55, fog: 0xd98a66 },
    night: { sky: sky('#030717', '#23356e'), hemi: [0x8496e0, 0x1a1f38, 1.15], sun: [0xa6bbff, 1.1], from: [-6, 12, 8], fill: 0.85, fog: 0x1b2a5c },
  };

  function set(scene, place, time, t) {
    if (!places[place]) {
      places[place] = builders[place]();
      root.add(places[place]);
    }
    for (const [name, group] of Object.entries(places)) group.visible = name === place;

    const mood = MOODS[time];
    const indoors = INDOOR.has(place);
    scene.background = mood.sky;
    scene.fog.color.set(mood.fog);
    hemi.color.set(mood.hemi[0]);
    hemi.groundColor.set(mood.hemi[1]);
    hemi.intensity = mood.hemi[2];
    sun.color.set(mood.sun[0]);
    sun.intensity = indoors ? mood.sun[1] * 0.7 : mood.sun[1];
    sun.position.set(...mood.from);
    fill.intensity = mood.fill;
    stars.visible = moon.visible = time === 'night' && !indoors;
    clouds.visible = time !== 'night' && !indoors;
    shared.windowGlass.emissiveIntensity = time === 'night' ? 1.3 : time === 'sunset' ? 0.55 : 0;
    shared.lampGlass.emissiveIntensity = time === 'day' ? 0.05 : 1.6;
    shared.roomWindow.color.set(time === 'night' ? 0x16224d : time === 'sunset' ? 0xff9d5c : 0x9fd4ff);
    for (const { light, intensity } of shared.nightLights) light.intensity = time === 'day' ? 0 : intensity;

    places[place].userData.animate?.(t);
  }

  return { root, set };
}
