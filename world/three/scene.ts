import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import * as T from './textures';
import type { CutOut } from '../sprite';
import { revEngine } from '../music';

// Warm isometric den. Floor y=0, room x,z ∈ [-6, 6]. Walls: x=-6 (left) and z=-6 (right/back).
// Orthographic camera looks from +x,+y,+z.

type V3 = [number, number, number];
export type Box2 = { x0: number; x1: number; z0: number; z1: number };

export const ISO_DIR = new THREE.Vector3(1, 0.9, 1).normalize();
const ELEV_COS = Math.sqrt(ISO_DIR.x ** 2 + ISO_DIR.z ** 2);

export type Pick = 'computer' | 'football' | 'bike' | 'us' | `friend:${number}` | null;

export type Room = {
  scene: THREE.Scene;
  camera: THREE.OrthographicCamera;
  renderer: THREE.WebGLRenderer;
  obstacles: Box2[];
  laptop: THREE.Vector3;
  laptopNormal: THREE.Vector3;
  baseHalf: () => number;
  pick: (x: number, y: number) => Pick;
  pickFloor: (x: number, y: number) => THREE.Vector3 | null;
  kick: () => void;
  rev: () => void;
  setChar: (x: number, z: number, facing: 1 | -1, walkPhase: number, walking: boolean, t: number) => void;
  charHead: () => THREE.Vector3;
  setDeskLive: (v: boolean) => void;
  tick: (t: number, dt: number) => void;
  resize: (w: number, h: number) => void;
  dispose: () => void;
};

export function createRoom(canvas: HTMLCanvasElement, sprite: CutOut, charHeight: number): Room {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-10, 10, 7, -7, 0.1, 300);

  const laptopParts: THREE.Object3D[] = [];
  const usParts: THREE.Object3D[] = [];
  const laptop = new THREE.Vector3(-5.5, 1.06, 3.5);
  const laptopNormal = new THREE.Vector3(1, 0, 0);
  let screenCtx: CanvasRenderingContext2D | null = null;
  let screenTex: THREE.CanvasTexture | null = null;
  let revFn = () => {};
  let deskLive = false;
  let liveSince = 0;

  // ---------------------------------------------------------------- materials + ink
  const grad = new THREE.DataTexture(new Uint8Array([165, 165, 165, 255, 222, 222, 222, 255, 255, 255, 255, 255]), 3, 1);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;
  const lineMat = new LineMaterial({ color: 0x2a1a12, linewidth: 2, worldUnits: false });
  const cache = new Map<string, THREE.Material>();
  const toon = (color: string) => {
    if (!cache.has(color)) cache.set(color, new THREE.MeshToonMaterial({ color, gradientMap: grad }));
    return cache.get(color)!;
  };
  const toonMap = (map: THREE.Texture, color = '#FFFFFF') => new THREE.MeshToonMaterial({ color, map, gradientMap: grad });
  const flat = (map: THREE.Texture, transparent = false, tint = '#B9B4AC') => new THREE.MeshBasicMaterial({ map, transparent, color: tint, toneMapped: false });
  const glossy = (color: string, shininess = 140) => new THREE.MeshPhongMaterial({ color, shininess, specular: '#9aa3b5' });
  const glow = (color: string) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

  const ink = (mesh: THREE.Mesh, angle = 28) => {
    const eg = new THREE.EdgesGeometry(mesh.geometry, angle);
    const l = new LineSegments2(new LineSegmentsGeometry().fromEdgesGeometry(eg), lineMat);
    eg.dispose();
    l.raycast = () => {};
    mesh.add(l);
    return mesh;
  };
  type Opt = { rot?: V3; ink?: boolean; cast?: boolean; parent?: THREE.Object3D; mat?: THREE.Material | THREE.Material[]; seg?: number };
  const place = (m: THREE.Mesh, pos: V3, o: Opt) => {
    m.position.set(...pos);
    if (o.rot) m.rotation.set(...o.rot);
    m.castShadow = o.cast ?? true;
    m.receiveShadow = true;
    if (o.ink !== false) ink(m);
    (o.parent ?? scene).add(m);
    return m;
  };
  const box = (s: V3, color: string, pos: V3, o: Opt = {}) => place(new THREE.Mesh(new THREE.BoxGeometry(...s), o.mat ?? toon(color)), pos, o);
  const cyl = (rt: number, rb: number, h: number, color: string, pos: V3, o: Opt = {}) =>
    place(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 22), o.mat ?? toon(color)), pos, o);
  const ball = (r: number, color: string, pos: V3, scale: V3 = [1, 1, 1], o: Opt = {}) => {
    const m = place(new THREE.Mesh(new THREE.SphereGeometry(r, 22, 14), o.mat ?? toon(color)), pos, { ...o, ink: false });
    m.scale.set(...scale);
    return m;
  };
  const torus = (r: number, tube: number, color: string, pos: V3, o: Opt & { arc?: number } = {}) =>
    place(new THREE.Mesh(new THREE.TorusGeometry(r, tube, 10, 32, o.arc ?? Math.PI * 2), o.mat ?? toon(color)), pos, { ...o, ink: false });
  const plane = (w: number, h: number, mat: THREE.Material, pos: V3, rot: V3 = [0, 0, 0], parent: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const rod = (a: V3, b: V3, r: number, color: string, parent: THREE.Object3D = scene, inked = true, mat?: THREE.Material) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 10), mat ?? toon(color));
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    m.castShadow = true;
    if (inked) ink(m, 60);
    parent.add(m);
    return m;
  };
  // picture on a wall: 'left' wall faces +x, 'right' wall faces +z; u = position along the wall
  const frame = (w: number, h: number, mat: THREE.Material, wall: 'left' | 'right', u: number, y: number, tilt = 0, border = '#3B2416') => {
    const g = new THREE.Group();
    if (wall === 'left') {
      g.position.set(-5.97, y, u);
      g.rotation.y = Math.PI / 2;
    } else g.position.set(u, y, -5.97);
    g.rotation.z = tilt;
    box([w + 0.1, h + 0.1, 0.05], border, [0, 0, 0.025], { parent: g, cast: false });
    plane(w, h, mat, [0, 0, 0.054], [0, 0, 0], g);
    scene.add(g);
    return g;
  };

  const obstacles: Box2[] = [];
  const block = (x0: number, x1: number, z0: number, z1: number) => obstacles.push({ x0, x1, z0, z1 });
  const anim: ((t: number, dt: number) => void)[] = [];
  const rand = (seed: number) => {
    let s = seed;
    return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
  };

  // ---------------------------------------------------------------- lights
  scene.add(new THREE.HemisphereLight('#AEB8CC', '#2A221C', 0.75));
  const sun = new THREE.DirectionalLight('#FFE2C4', 0.85);
  sun.position.set(7, 12, 9);
  sun.target.position.set(-1, 0, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);
  const warm = (x: number, y: number, z: number, i: number, d: number, color = '#FFB774') => {
    const l = new THREE.PointLight(color, i, d, 1.4);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  };
  // cove LEDs along the top of both walls wash the concrete
  warm(-5.4, 3.7, 0, 2.2, 7);
  warm(0, 3.7, -5.4, 2.2, 7);
  warm(1.5, 3.2, 2.5, 0.9, 8, '#FFD8AA');

  // ---------------------------------------------------------------- shell
  const baseSide = toon('#1E1712');
  const floorMap = T.floorTex(['#4A3426', '#3F2C20', '#523A2A', '#38271D']);
  box([12.6, 0.45, 12.6], '', [0, -0.225, 0], { mat: [baseSide, baseSide, toonMap(floorMap), baseSide, baseSide, baseSide], cast: false });
  box([0.3, 4.2, 12.6], '', [-6.15, 2.1, 0], { mat: toonMap(T.concreteTex('#6E7176')), cast: false });
  box([12.3, 4.2, 0.3], '', [0.15, 2.1, -6.15], { mat: toonMap(T.concreteTex('#666A6F')), cast: false });
  box([0.36, 0.14, 12.66], '#17181B', [-6.15, 4.25, 0]);
  box([12.36, 0.14, 0.36], '#17181B', [0.15, 4.25, -6.15]);
  box([0.05, 0.14, 12], '#1E1F23', [-5.98, 0.07, 0]);
  box([12, 0.14, 0.05], '#1E1F23', [0, 0.07, -5.98]);
  // warm LED cove strips
  box([0.04, 0.03, 12], '', [-5.96, 4.12, 0], { mat: glow('#FFC88A'), ink: false, cast: false });
  box([12, 0.03, 0.04], '', [0, 4.12, -5.96], { mat: glow('#FFC88A'), ink: false, cast: false });

  // rugs
  plane(4.0, 3.0, toonMap(T.comicRugTex()), [0.2, 0.012, -1.4], [-Math.PI / 2, 0, 0]);
  plane(2.6, 2.2, toon('#25272B'), [-4.4, 0.012, 3.6], [-Math.PI / 2, 0, 0]);
  plane(1.4, 2.4, toon('#34363A'), [3.9, 0.014, 0.6], [-Math.PI / 2, 0, 0]);

  // ---------------------------------------------------------------- LEFT WALL: desk, idea board, portrait, window, poster
  {
    box([1.25, 0.08, 2.5], '#7A4A2E', [-5.35, 0.78, 3.5]);
    box([1.15, 0.7, 0.6], '#3A2A20', [-5.4, 0.39, 4.4]);
    for (const y of [0.25, 0.5]) box([0.02, 0.18, 0.5], '#2A1E17', [-4.81, y, 4.4], { ink: false });
    for (const z of [2.35, 4.65]) box([0.08, 0.74, 0.08], '#2A1E17', [-4.85, 0.37, z]);
    box([0.08, 0.74, 0.08], '#2A1E17', [-5.9, 0.37, 2.35]);
    block(-6, -4.6, 2.2, 4.8);
    // laptop (screen faces +x)
    const base = box([0.5, 0.03, 0.66], '#C9CED6', [-5.07, 0.835, 3.05]);
    box([0.3, 0.005, 0.5], '#2A2F38', [-5.03, 0.852, 3.05], { ink: false });
    const lid = new THREE.Group();
    lid.position.set(-5.31, 0.85, 3.05);
    lid.rotation.z = 0.22;
    box([0.03, 0.44, 0.66], '#C9CED6', [0, 0.22, 0], { parent: lid });
    scene.add(lid);
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 640;
    screenCtx = cv.getContext('2d');
    screenTex = new THREE.CanvasTexture(cv);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    const screen = plane(0.6, 0.38, flat(screenTex, false, '#FFFFFF'), [0.018, 0.22, 0], [0, Math.PI / 2, 0], lid);
    lid.updateMatrixWorld(true);
    screen.getWorldPosition(laptop);
    screen.getWorldDirection(laptopNormal);
    laptopParts.push(lid, base);
    // second tier: a riser shelf along the wall holding the monitor and speakers
    const RY = 0.98; // riser top
    box([0.42, 0.04, 2.3], '#3A2A20', [-5.76, RY - 0.02, 3.5]);
    for (const z of [2.4, 3.5, 4.6]) box([0.38, 0.12, 0.04], '#2A1E17', [-5.76, 0.88, z]);
    for (let i = 0; i < 6; i++) box([0.22, 0.09, 0.05], ['#C8322E', '#E9E1D3', '#2F5D7C', '#E9B44C', '#4F8F5C', '#8A8F98'][i], [-5.78, 0.872, 2.55 + i * 0.07], { ink: false });
    box([0.02, 0.01, 2.26], '', [-5.55, 0.83, 3.5], { mat: glow('#FFC88A'), ink: false, cast: false });
    // monitor on an arm-style stand
    box([0.18, 0.015, 0.26], '#1B1C20', [-5.8, RY + 0.008, 3.98]);
    rod([-5.82, RY, 3.98], [-5.82, RY + 0.3, 3.98], 0.025, '#1B1C20');
    box([0.04, 0.58, 1.0], '#141519', [-5.78, RY + 0.52, 3.98]);
    plane(0.95, 0.53, flat(T.monitorTex(), false, '#FFFFFF'), [-5.755, RY + 0.52, 3.98], [0, Math.PI / 2, 0]);
    box([0.012, 0.012, 0.9], '', [-5.8, RY + 0.83, 3.98], { mat: glow('#9CC8FF'), ink: false, cast: false });
    // bookshelf speakers either side
    for (const z of [3.25, 4.66]) {
      box([0.22, 0.32, 0.18], '#1B1C20', [-5.78, RY + 0.16, z]);
      cyl(0.055, 0.055, 0.01, '#3A3C42', [-5.665, RY + 0.11, z], { rot: [0, 0, Math.PI / 2], ink: false });
      cyl(0.025, 0.025, 0.01, '#3A3C42', [-5.665, RY + 0.24, z], { rot: [0, 0, Math.PI / 2], ink: false });
    }
    // keyboard + mouse in front of the monitor
    box([0.16, 0.02, 0.5], '#1F2126', [-5.02, 0.83, 4.0]);
    box([0.13, 0.006, 0.46], '#3A3D44', [-5.02, 0.843, 4.0], { ink: false });
    ball(0.035, '#1F2126', [-5.0, 0.84, 4.35], [1, 0.5, 0.75]);
    // subwoofer under the desk
    box([0.42, 0.42, 0.42], '#141519', [-5.65, 0.21, 2.75]);
    cyl(0.14, 0.14, 0.012, '#2A2C31', [-5.435, 0.21, 2.75], { rot: [0, 0, Math.PI / 2] });
    cyl(0.05, 0.05, 0.014, '#0B0C0E', [-5.43, 0.21, 2.75], { rot: [0, 0, Math.PI / 2], ink: false });
    // headphone stand with the grey over-ears
    cyl(0.07, 0.08, 0.02, '#1B1C20', [-5.35, 0.83, 4.6]);
    rod([-5.35, 0.83, 4.6], [-5.35, 1.2, 4.6], 0.012, '#1B1C20');
    torus(0.12, 0.02, '#8E949C', [-5.35, 1.12, 4.6], { arc: Math.PI, rot: [0, Math.PI / 2, 0] });
    for (const dz of [-0.12, 0.12]) ball(0.065, '#A9AFB6', [-5.35, 1.08, 4.6 + dz], [0.7, 1, 0.55]);
    // lamp on the riser
    const LY = RY - 0.84;
    cyl(0.1, 0.12, 0.04, '#2A2F38', [-5.75, 0.84 + LY, 2.55]);
    rod([-5.75, 0.86 + LY, 2.55], [-5.62, 1.42 + LY, 2.6], 0.02, '#2A2F38');
    rod([-5.62, 1.42 + LY, 2.6], [-5.35, 1.5 + LY, 2.7], 0.02, '#2A2F38');
    cyl(0.05, 0.16, 0.18, '#2A2F38', [-5.3, 1.43 + LY, 2.72], { rot: [0, 0, -0.7] });
    ball(0.05, '#FFE2A6', [-5.25, 1.35 + LY, 2.74], [1, 1, 1], { mat: glow('#FFE2A6'), cast: false });
    const lamp = new THREE.PointLight('#FFC97A', 1.8, 3.4, 1.6);
    lamp.position.set(-5.1, 1.3 + LY, 2.8);
    scene.add(lamp);
    // notebook, pen, mug, plant
    box([0.26, 0.02, 0.34], '#F2E6D2', [-4.98, 0.83, 2.5], { rot: [0, 0.3, 0] });
    rod([-4.93, 0.85, 2.38], [-5.05, 0.85, 2.62], 0.008, '#C8322E');
    cyl(0.06, 0.06, 0.13, '#E9E1D3', [-5.1, 0.885, 3.55]);
    cyl(0.07, 0.06, 0.12, '#2A2B2F', [-5.75, RY + 0.06, 3.0]);
    ball(0.1, '#4F8F5C', [-5.75, RY + 0.2, 3.0]);
    // office chair with a hoodie on it
    const chair = new THREE.Group();
    chair.position.set(-4.35, 0, 3.4);
    chair.rotation.y = -0.25;
    box([0.55, 0.1, 0.55], '#26282C', [0, 0.52, 0], { parent: chair });
    box([0.1, 0.75, 0.52], '#26282C', [0.27, 1.0, 0], { parent: chair });
    cyl(0.03, 0.03, 0.42, '#5A5F69', [0, 0.27, 0], { parent: chair });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      rod([0, 0.06, 0], [Math.cos(a) * 0.3, 0.04, Math.sin(a) * 0.3], 0.02, '#5A5F69', chair, false);
      ball(0.04, '#1B1B1E', [Math.cos(a) * 0.3, 0.04, Math.sin(a) * 0.3], [1, 1, 1], { parent: chair });
    }
    box([0.14, 0.5, 0.56], '#4A4F58', [0.36, 1.05, 0], { parent: chair, rot: [0, 0, 0.12] });
    scene.add(chair);
    block(-4.75, -3.95, 3.0, 3.8);

    frame(1.7, 1.15, flat(T.corkTex()), 'left', 2.8, 2.35, 0, '#5A3825');
    frame(0.62, 0.78, flat(T.sketchPortraitTex(sprite.canvas)), 'left', 4.55, 2.25, 0.03, '#2A1A12');
    frame(0.36, 0.3, flat(T.certTex()), 'left', 4.62, 1.72, -0.02, '#F2E6D2');

    // window onto the city at night
    const wz = 0.6;
    const WW = 1.8;
    plane(WW, 1.7, flat(T.nightSkylineTex(), false, '#FFFFFF'), [-5.985, 2.25, wz], [0, Math.PI / 2, 0]);
    box([0.14, 0.12, WW + 0.24], '#1E1F23', [-5.93, 3.16, wz]);
    box([0.28, 0.08, WW + 0.4], '#1E1F23', [-5.86, 1.36, wz]);
    box([0.14, 1.92, 0.12], '#1E1F23', [-5.93, 2.25, wz - WW / 2 - 0.06]);
    box([0.14, 1.92, 0.12], '#1E1F23', [-5.93, 2.25, wz + WW / 2 + 0.06]);
    box([0.14, 1.7, 0.05], '#1E1F23', [-5.93, 2.25, wz], { ink: false });
    const pool = plane(1.8, 1.4, new THREE.MeshBasicMaterial({ color: '#8FA6E0', transparent: true, opacity: 0.08, depthWrite: false }), [-4.9, 0.02, wz], [-Math.PI / 2, 0, 0]);
    pool.renderOrder = 1;
    cyl(0.1, 0.08, 0.16, '#2A2B2F', [-5.82, 1.48, wz + 0.55]);
    ball(0.11, '#4E7A5A', [-5.82, 1.62, wz + 0.55], [1, 0.8, 1]);

    frame(0.85, 1.2, flat(T.movieTex()), 'left', -3.9, 2.5, 0.02, '#1B1513');
    cyl(0.32, 0.26, 0.62, '#E9DCC4', [-5.35, 0.31, -5.3]);
    for (const [dx, dy, dz, r] of [[0, 1.0, 0, 0.42], [0.25, 1.4, 0.1, 0.32], [-0.2, 1.3, -0.15, 0.34], [0, 1.75, 0, 0.26]] as const) {
      ball(r, '#3E8452', [-5.35 + dx, dy, -5.3 + dz], [1, 0.85, 1]);
    }
    block(-5.75, -4.9, -5.75, -4.85);

    // platform bed, head against the wall, with an under-glow
    {
      const bz = -2.3;
      const oak = '#C7B08A';
      box([2.2, 0.06, 1.8], '#141416', [-4.8, 0.03, bz], { ink: false, cast: false });
      box([0.03, 0.03, 1.84], '', [-3.68, 0.05, bz], { mat: glow('#FFB866'), ink: false, cast: false });
      box([2.2, 0.03, 0.03], '', [-4.8, 0.05, bz + 0.92], { mat: glow('#FFB866'), ink: false, cast: false });
      warm(-3.5, 0.15, bz, 1.4, 2.2, '#FFA850');
      box([2.36, 0.24, 2.0], oak, [-4.78, 0.2, bz]);
      for (const z of [-0.5, 0.5]) box([0.02, 0.16, 0.3], '#8F7752', [-3.59, 0.2, bz + z], { ink: false });
      box([2.24, 0.24, 1.9], '#E3E1DC', [-4.8, 0.44, bz]);
      box([1.45, 0.1, 1.96], '#858A92', [-4.18, 0.6, bz]);
      box([0.42, 0.11, 1.98], '#2B2D32', [-3.84, 0.61, bz]);
      box([0.36, 0.08, 1.94], '#9AA0A8', [-4.95, 0.6, bz], { rot: [0, 0, 0.12] });
      ball(0.3, '#E9E7E2', [-5.5, 0.7, bz - 0.45], [0.55, 0.42, 1.0]);
      ball(0.3, '#E9E7E2', [-5.5, 0.7, bz + 0.45], [0.55, 0.42, 1.0]);
      ball(0.27, '#5F7262', [-5.3, 0.74, bz - 0.25], [0.45, 0.62, 0.9], { rot: [0, 0, 0.35] });
      ball(0.27, '#5F7262', [-5.3, 0.74, bz + 0.4], [0.45, 0.62, 0.9], { rot: [0, 0, 0.35] });
      box([0.12, 0.95, 2.1], oak, [-5.92, 0.68, bz]);
      for (const y of [0.42, 0.68, 0.94]) box([0.01, 0.015, 2.06], '#8F7752', [-5.855, y, bz], { ink: false });
      block(-6, -3.55, bz - 1.05, bz + 1.05);
      // nightstand, clock, books, pendant
      const nz = bz - 1.4;
      box([0.5, 0.48, 0.45], oak, [-5.65, 0.24, nz]);
      box([0.42, 0.015, 0.38], '', [-5.62, 0.2, nz], { mat: glow('#FFB866'), ink: false, cast: false });
      cyl(0.07, 0.07, 0.05, '#E9E7E2', [-5.7, 0.53, nz + 0.08], { rot: [0, 0, Math.PI / 2] });
      box([0.2, 0.05, 0.26], '#2B2D32', [-5.55, 0.505, nz - 0.08]);
      box([0.18, 0.04, 0.24], '#C8322E', [-5.55, 0.55, nz - 0.08], { rot: [0, 0.2, 0] });
      rod([-5.45, 4.18, nz], [-5.45, 1.62, nz], 0.006, '#141416', scene, false);
      cyl(0.05, 0.24, 0.22, '#C98A3E', [-5.45, 1.52, nz], { seg: 14 });
      ball(0.06, '#FFE2A6', [-5.45, 1.42, nz], [1, 1, 1], { mat: glow('#FFE2A6'), cast: false });
      warm(-5.45, 1.3, nz, 1.5, 3, '#FFB060');
      block(-6, -5.35, nz - 0.28, nz + 0.28);
      // heartbeat neon over the bed
      const neon = plane(2.0, 0.625, new THREE.MeshBasicMaterial({ map: T.heartbeatTex(), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }), [-5.95, 2.45, bz], [0, Math.PI / 2, 0]);
      neon.renderOrder = 3;
      const neonLight = warm(-5.3, 2.4, bz, 1.6, 3.4, '#9CC8FF');
      anim.push((t) => {
        const f = 0.85 + Math.max(0, Math.sin(t * 2.2)) ** 8 * 0.3;
        (neon.material as THREE.MeshBasicMaterial).opacity = f;
        neonLight.intensity = 1.4 * f;
      });
    }
  }

  // ---------------------------------------------------------------- HONDA H'NESS CB350 (glossy black)
  const bikeGroup = new THREE.Group();
  {
    const g = bikeGroup;
    g.position.set(4.0, 0.08, -2.6);
    g.rotation.y = -Math.PI / 4;
    const lean = new THREE.Group();
    lean.rotation.z = 0.09;
    g.add(lean);
    const black = glossy('#0B0C10', 160);
    const chrome = new THREE.MeshPhongMaterial({ color: '#C9CED6', shininess: 200, specular: '#FFFFFF' });
    const rubber = toon('#141416');
    const wheel = (z: number) => {
      torus(0.33, 0.085, '', [0, 0.36, z], { parent: lean, rot: [0, Math.PI / 2, 0], mat: rubber });
      cyl(0.25, 0.25, 0.05, '', [0, 0.36, z], { parent: lean, rot: [0, 0, Math.PI / 2], mat: black });
      torus(0.25, 0.012, '', [0, 0.36, z], { parent: lean, rot: [0, Math.PI / 2, 0], mat: chrome });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        rod([0, 0.36, z], [0, 0.36 + Math.sin(a) * 0.24, z + Math.cos(a) * 0.24], 0.018, '', lean, false, chrome);
      }
      cyl(0.07, 0.07, 0.12, '', [0, 0.36, z], { parent: lean, rot: [0, 0, Math.PI / 2], mat: chrome, ink: false });
    };
    wheel(0.78);
    wheel(-0.74);
    const fF = torus(0.42, 0.06, '', [0, 0.36, 0.78], { parent: lean, mat: black, arc: Math.PI * 0.75 });
    fF.rotation.set(Math.PI * 0.1, Math.PI / 2, 0, 'YXZ');
    const fR = torus(0.42, 0.065, '', [0, 0.36, -0.74], { parent: lean, mat: black, arc: Math.PI * 0.7 });
    fR.rotation.set(Math.PI * 0.45, Math.PI / 2, 0, 'YXZ');
    // engine + fins
    box([0.3, 0.34, 0.46], '#2B2E35', [0, 0.52, 0.02], { parent: lean });
    for (let i = 0; i < 5; i++) box([0.36, 0.025, 0.36], '', [0, 0.62 + i * 0.045, 0.12], { parent: lean, mat: chrome, ink: false });
    box([0.32, 0.12, 0.26], '#2B2E35', [0, 0.42, -0.3], { parent: lean });
    cyl(0.1, 0.1, 0.05, '', [0.17, 0.5, 0.0], { parent: lean, rot: [0, 0, Math.PI / 2], mat: chrome });
    // frame tubes
    rod([0, 1.0, 0.52], [0, 0.42, 0.28], 0.035, '', lean, true, black);
    rod([0, 0.92, -0.2], [0, 0.42, -0.36], 0.03, '', lean, true, black);
    rod([0, 0.42, -0.36], [0, 0.36, -0.74], 0.03, '', lean, true, black);
    // glossy black teardrop tank with chrome trim
    ball(0.27, '', [0, 0.96, 0.2], [0.8, 0.62, 1.45], { parent: lean, mat: black });
    box([0.012, 0.05, 0.14], '', [0.2, 0.98, 0.24], { parent: lean, mat: chrome, ink: false });
    box([0.012, 0.05, 0.14], '', [-0.2, 0.98, 0.24], { parent: lean, mat: chrome, ink: false });
    // seat, side panel, shocks
    box([0.28, 0.09, 0.62], '#2A1E18', [0, 0.92, -0.38], { parent: lean });
    box([0.28, 0.03, 0.62], '#4A3628', [0, 0.97, -0.38], { parent: lean, ink: false });
    box([0.26, 0.2, 0.26], '', [0, 0.72, -0.28], { parent: lean, mat: black });
    for (const x of [0.15, -0.15]) {
      rod([x, 0.86, -0.5], [x, 0.4, -0.72], 0.022, '', lean, false, chrome);
      rod([x, 0.82, -0.52], [x, 0.5, -0.66], 0.035, '#8C1D1D', lean, false);
    }
    box([0.12, 0.06, 0.06], '', [0, 0.84, -0.98], { parent: lean, mat: glow('#E0332F') });
    rod([0.14, 0.95, -0.55], [0.14, 0.95, -0.85], 0.012, '', lean, false, chrome);
    rod([-0.14, 0.95, -0.55], [-0.14, 0.95, -0.85], 0.012, '', lean, false, chrome);
    // exhaust on the camera side
    rod([0.12, 0.45, 0.25], [0.22, 0.33, 0.05], 0.035, '', lean, false, chrome);
    rod([0.22, 0.33, 0.05], [0.22, 0.4, -0.9], 0.04, '', lean, false, chrome);
    cyl(0.065, 0.055, 0.42, '', [0.22, 0.41, -0.82], { parent: lean, rot: [Math.PI / 2 + 0.08, 0, 0], mat: chrome });
    // forks, round headlight, bars, mirrors, speedo
    for (const x of [0.09, -0.09]) rod([x, 1.08, 0.6], [x, 0.36, 0.78], 0.028, '', lean, false, chrome);
    cyl(0.13, 0.13, 0.1, '', [0, 1.06, 0.72], { parent: lean, rot: [Math.PI / 2, 0, 0], mat: chrome });
    const lens = cyl(0.11, 0.11, 0.02, '', [0, 1.06, 0.78], { parent: lean, rot: [Math.PI / 2, 0, 0], mat: glow('#FFF4D0'), ink: false });
    rod([-0.36, 1.24, 0.52], [0.36, 1.24, 0.52], 0.018, '', lean, false, chrome);
    rod([0, 1.08, 0.6], [0, 1.24, 0.54], 0.03, '', lean, false, chrome);
    for (const x of [0.36, -0.36]) {
      cyl(0.025, 0.025, 0.12, '#141416', [x, 1.24, 0.52], { parent: lean, rot: [0, 0, Math.PI / 2] });
      rod([x * 0.75, 1.24, 0.52], [x * 0.85, 1.42, 0.48], 0.008, '', lean, false, chrome);
      cyl(0.05, 0.05, 0.015, '', [x * 0.85, 1.44, 0.48], { parent: lean, rot: [Math.PI / 2.4, 0, 0], mat: chrome, ink: false });
    }
    cyl(0.05, 0.05, 0.04, '#141416', [0, 1.3, 0.56], { parent: lean, rot: [-0.5, 0, 0] });
    rod([-0.1, 0.4, -0.05], [-0.28, 0.02, 0.05], 0.015, '#141416', g, false);
    scene.add(g);
    block(3.3, 4.7, -3.3, -1.9);
    cyl(1.2, 1.24, 0.08, '#18191C', [4.0, 0.04, -2.6], { seg: 48 });
    const ring = torus(1.22, 0.012, '', [4.0, 0.075, -2.6], { rot: [Math.PI / 2, 0, 0], mat: glow('#FFC88A') });
    const spot = new THREE.SpotLight('#FFE4C0', 7, 10, 0.42, 0.65, 1);
    spot.position.set(4.6, 6.2, -1.6);
    spot.target.position.set(4.0, 0.6, -2.6);
    scene.add(spot, spot.target);

    // rev: the bike rocks on its suspension, the headlight flares, exhaust puffs out the back
    const flare = new THREE.Mesh(
      new THREE.PlaneGeometry(1.4, 1.4),
      new THREE.MeshBasicMaterial({ map: T.shadowTex(), color: '#FFF1C8', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
    );
    flare.position.set(0, 1.06, 0.82);
    lean.add(flare);
    const puffMat = new THREE.MeshBasicMaterial({ color: '#B9BCC2', transparent: true, opacity: 0, depthWrite: false });
    const puffs = Array.from({ length: 7 }, () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), puffMat.clone());
      scene.add(m);
      return m;
    });
    const tip = new THREE.Vector3();
    const tail = new THREE.Vector3();
    const ringMat = ring.material as THREE.MeshBasicMaterial;
    const ringBase = new THREE.Color('#FFC88A');
    const ringHot = new THREE.Color('#FF4655');
    let revT = -10;
    revFn = () => {
      revT = performance.now() / 1000;
      revEngine();
    };
    anim.push((t) => {
      const k = t - revT;
      const on = k >= 0 && k < 1.8;
      const rpm = on ? Math.min(1, k / 0.35) * (k > 0.85 ? Math.max(0, 1 - (k - 0.85) / 0.8) : 1) : 0;
      lean.position.x = on ? Math.sin(k * 90) * 0.02 * (0.3 + rpm) : 0;
      lean.position.y = on ? Math.abs(Math.sin(k * 45)) * 0.012 * rpm : 0;
      lean.rotation.x = on ? -0.03 * rpm : 0;
      (lens.material as THREE.MeshBasicMaterial).color.set(on ? '#FFFFFF' : '#FFF4D0');
      flare.quaternion.copy(camera.quaternion);
      g.updateMatrixWorld();
      flare.quaternion.premultiply(lean.getWorldQuaternion(new THREE.Quaternion()).invert());
      (flare.material as THREE.MeshBasicMaterial).opacity = on ? 0.35 + rpm * 0.55 : 0;
      flare.scale.setScalar(0.7 + rpm * 0.6);
      spot.intensity = 7 + rpm * 5 + (on ? Math.sin(k * 60) * 0.6 : 0);
      ringMat.color.copy(ringBase).lerp(ringHot, rpm);
      // exhaust puffs drift back and up from the tail pipe
      lean.localToWorld(tip.set(0.22, 0.41, -1.05));
      lean.localToWorld(tail.set(0.22, 0.55, -1.9)).sub(tip);
      puffs.forEach((p, i) => {
        const pk = k - i * 0.16;
        const life = on && pk >= 0 ? (pk % 0.9) / 0.9 : -1;
        const mat = p.material as THREE.MeshBasicMaterial;
        if (life < 0 || k > 1.9) {
          mat.opacity = 0;
          return;
        }
        p.position.copy(tip).addScaledVector(tail, life).add(new THREE.Vector3(0, life * 0.25, 0));
        p.scale.setScalar(0.6 + life * 2.4);
        mat.opacity = (1 - life) * 0.45 * (0.4 + rpm);
      });
    });
  }

  // ---------------------------------------------------------------- RIGHT WALL: squad, music, wall bike, racket, shoes, books
  {
    // family photos
    const photo = (url: string) => {
      const tex = new THREE.TextureLoader().load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      return flat(tex, false, '#E6E2DA');
    };
    frame(0.72, 0.85, photo('/family/dad.jpg'), 'right', -5.0, 3.1, 0.04, '#111214');
    frame(0.72, 0.85, photo('/family/mum.jpg'), 'right', -4.0, 3.18, -0.03, '#111214');
    frame(0.72, 0.85, photo('/family/sister.jpg'), 'right', -3.0, 3.05, 0.02, '#111214');
    frame(0.66, 0.78, photo('/family/grandma.jpg'), 'right', -4.95, 1.95, -0.03, '#111214');
    frame(0.66, 0.78, photo('/family/grandpa.jpg'), 'right', -3.95, 1.98, 0.03, '#111214');
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.36);
    shape.bezierCurveTo(-0.52, -0.02, -0.42, 0.4, -0.18, 0.37);
    shape.bezierCurveTo(-0.07, 0.35, 0, 0.26, 0, 0.19);
    shape.bezierCurveTo(0, 0.26, 0.07, 0.35, 0.18, 0.37);
    shape.bezierCurveTo(0.42, 0.4, 0.52, -0.02, 0, -0.36);
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false }), toon('#D9443B'));
    heart.position.set(-2.95, 1.98, -5.99);
    ink(heart, 40);
    scene.add(heart);
    // the two of us, cropped to a circle inside the heart
    const usCanvas = document.createElement('canvas');
    usCanvas.width = usCanvas.height = 400;
    const usTex = new THREE.CanvasTexture(usCanvas);
    usTex.colorSpace = THREE.SRGBColorSpace;
    const usImg = new Image();
    usImg.onload = () => {
      const c = usCanvas.getContext('2d')!;
      c.beginPath();
      c.arc(200, 200, 196, 0, Math.PI * 2);
      c.clip();
      c.drawImage(usImg, 0, 0, 400, 400);
      c.lineWidth = 10;
      c.strokeStyle = '#FFF4EC';
      c.stroke();
      usTex.needsUpdate = true;
    };
    usImg.src = '/us/heart.jpg';
    const couple = plane(0.46, 0.46, new THREE.MeshBasicMaterial({ map: usTex, transparent: true, color: '#E6E2DA', toneMapped: false }), [-2.95, 1.99, -5.93]);
    usParts.push(heart, couple);
    anim.push((t) => {
      const s = 1 + Math.max(0, Math.sin(t * 4)) * 0.05;
      heart.scale.setScalar(s);
      couple.scale.setScalar(s);
    });
    plane(1.6, 0.26, flat(T.labelTex('MY SQUAD', 900, 150, 120, '#E9E1D3'), true), [-4.0, 3.82, -5.96]);
    const bulbs: THREE.Mesh[] = [];
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 20; i++) {
      const u = i / 20;
      const p = new THREE.Vector3(-5.5 + u * 3.1, 3.62 - Math.sin(u * Math.PI) * 0.22, -5.95);
      pts.push(p);
      if (i % 2 === 0) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), glow('#FFD36E'));
        b.position.copy(p).add(new THREE.Vector3(0, -0.04, 0.02));
        scene.add(b);
        bulbs.push(b);
      }
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#2A1A12' })));
    anim.push((t) => bulbs.forEach((b, i) => (b.material as THREE.MeshBasicMaterial).color.setHSL(0.12, 1, 0.55 + Math.sin(t * 3 + i) * 0.18)));

    // music cabinet: record player, speakers, records
    const r = rand(7);
    box([2.3, 0.72, 0.55], '#3A2A20', [-1.35, 0.36, -5.65]);
    for (let i = 0; i < 16; i++) box([0.03, 0.42, 0.3], ['#2A1A12', '#D9443B', '#E9B44C', '#2F5D7C', '#F2E6D2'][Math.floor(r() * 5)], [-2.35 + i * 0.045, 0.34, -5.4], { ink: false });
    block(-2.55, -0.15, -5.95, -5.3);
    box([0.62, 0.1, 0.45], '#1E1E22', [-1.35, 0.77, -5.65]);
    const platter = cyl(0.19, 0.19, 0.02, '#0B0B0D', [-1.4, 0.83, -5.65]);
    cyl(0.06, 0.06, 0.022, '#D9443B', [0, 0.002, 0], { parent: platter, ink: false });
    rod([-1.12, 0.86, -5.5], [-1.25, 0.86, -5.65], 0.008, '#C9CED6', scene, false);
    for (const x of [-2.25, -0.45]) {
      box([0.36, 0.5, 0.34], '#2A1A12', [x, 0.97, -5.65]);
      cyl(0.1, 0.1, 0.02, '#4E4E52', [x, 1.02, -5.47], { rot: [Math.PI / 2, 0, 0] });
      cyl(0.05, 0.05, 0.02, '#4E4E52', [x, 1.16, -5.47], { rot: [Math.PI / 2, 0, 0] });
    }
    // grey over-ear headphones on the cabinet
    torus(0.12, 0.018, '#8E949C', [-0.85, 0.86, -5.5], { arc: Math.PI, rot: [0, 0.4, 0] });
    for (const dx of [-0.11, 0.11]) ball(0.06, '#A9AFB6', [-0.85 + dx * Math.cos(0.4), 0.82, -5.5 - dx * Math.sin(0.4)], [1, 1, 0.6]);
    // floating notes
    const noteTex = T.labelTex('♪', 128, 128, 110, '#E9E1D3', 'serif');
    const notes: THREE.Mesh[] = [];
    for (let i = 0; i < 3; i++) {
      const n = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: noteTex, transparent: true, depthWrite: false }));
      scene.add(n);
      notes.push(n);
    }
    anim.push((t, dt) => {
      platter.rotation.y += dt * 3.5;
      notes.forEach((n, i) => {
        const k = (t * 0.35 + i / 3) % 1;
        n.position.set(-1.3 + Math.sin(k * 6 + i) * 0.25, 1.05 + k * 1.1, -5.5);
        n.quaternion.copy(camera.quaternion);
        (n.material as THREE.MeshBasicMaterial).opacity = Math.sin(k * Math.PI);
      });
    });
    // wall-mounted road bicycle (frame in the x/y plane)
    {
      const g = new THREE.Group();
      g.position.set(-1.0, 2.45, -5.78);
      const wheel = (x: number) => {
        torus(0.34, 0.03, '#141416', [x, 0, 0], { parent: g });
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI;
          rod([x + Math.cos(a) * 0.32, Math.sin(a) * 0.32, 0], [x - Math.cos(a) * 0.32, -Math.sin(a) * 0.32, 0], 0.005, '#9AA0A8', g, false);
        }
      };
      wheel(-0.62);
      wheel(0.62);
      const rr: V3 = [-0.62, 0, 0];
      const bb: V3 = [-0.05, -0.02, 0];
      const st: V3 = [-0.2, 0.55, 0];
      const ht: V3 = [0.45, 0.55, 0];
      const hb: V3 = [0.5, 0.38, 0];
      const fr: V3 = [0.62, 0, 0];
      for (const [a, b] of [[rr, bb], [rr, st], [st, bb], [st, ht], [bb, hb], [hb, fr], [ht, hb]] as [V3, V3][]) rod(a, b, 0.025, '#D9443B', g);
      box([0.24, 0.04, 0.08], '#141416', [-0.24, 0.64, 0], { parent: g });
      rod([0.45, 0.55, 0], [0.42, 0.7, 0], 0.015, '#141416', g, false);
      rod([0.42, 0.7, 0], [0.6, 0.68, 0], 0.015, '#141416', g, false);
      box([0.06, 0.1, 0.24], '#3B2416', [-0.2, 0.5, -0.12], { parent: g });
      box([0.06, 0.1, 0.24], '#3B2416', [0.45, 0.45, -0.12], { parent: g });
      scene.add(g);
    }
    // badminton racket on the wall
    {
      const g = new THREE.Group();
      g.position.set(0.55, 2.35, -5.92);
      g.rotation.z = 0.18;
      const h = torus(0.2, 0.018, '#141416', [0, 0.25, 0], { parent: g });
      h.scale.set(0.8, 1.1, 1);
      rod([0, 0.03, 0], [0, -0.45, 0], 0.02, '#D9443B', g);
      box([0.05, 0.16, 0.05], '#141416', [0, -0.4, 0], { parent: g });
      scene.add(g);
    }
    {
      const tex = new THREE.TextureLoader().load('/hness.jpg');
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      frame(1.46, 1.08, flat(tex, false, '#E6E2DA'), 'right', 2.3, 2.75, 0, '#111214');
      box([0.7, 0.04, 0.08], '#C9A86A', [2.3, 3.38, -5.85]);
      box([0.66, 0.012, 0.03], '', [2.3, 3.355, -5.82], { mat: glow('#FFE2A6'), ink: false, cast: false });
    }

    // lit shoe display: oak cabinet with a back panel, LED under each shelf, pairs side by side
    const x0 = 1.55;
    const RW = 1.55;
    const RD = 0.46;
    const rz = -5.95 + RD / 2;
    const oak = '#C7B08A';
    box([RW, 1.36, 0.03], '#2A1E17', [x0 + RW / 2, 0.68, -5.94]);
    box([0.05, 1.36, RD], oak, [x0, 0.68, rz]);
    box([0.05, 1.36, RD], oak, [x0 + RW, 0.68, rz]);
    const shelfY = [0.04, 0.47, 0.9, 1.34];
    shelfY.forEach((y, i) => {
      box([RW, 0.04, RD], oak, [x0 + RW / 2, y, rz]);
      if (i > 0) box([RW - 0.1, 0.012, 0.02], '', [x0 + RW / 2, y - 0.03, rz + RD / 2 - 0.04], { mat: glow('#FFE7BE'), ink: false, cast: false });
    });
    const pal: [string, string][] = [
      ['#F4F2EE', '#D9443B'], ['#1E3A8A', '#F4F2EE'], ['#2A2A2E', '#F4F2EE'],
      ['#F4F2EE', '#2F5D7C'], ['#C8322E', '#F4F2EE'], ['#E9DCC4', '#3B2416'],
      ['#F4F2EE', '#141416'], ['#8A8F98', '#E9B44C'], ['#F4F2EE', '#4F8F5C'],
    ];
    // one sneaker: sole, midsole, upper, toe box, collar, side stripe; toe points along local +x
    const sneaker = (parent: THREE.Object3D, z: number, body: string, accent: string) => {
      const g = new THREE.Group();
      g.position.z = z;
      box([0.3, 0.025, 0.105], '#1B1C20', [0, 0.012, 0], { parent: g, ink: false });
      box([0.3, 0.035, 0.11], '#FFFFFF', [0, 0.042, 0], { parent: g });
      box([0.2, 0.08, 0.1], body, [-0.035, 0.1, 0], { parent: g });
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(body));
      toe.scale.set(1.45, 0.95, 0.85);
      toe.position.set(0.07, 0.06, 0);
      g.add(toe);
      box([0.07, 0.04, 0.09], '#1B1C20', [-0.07, 0.15, 0], { parent: g, ink: false });
      box([0.14, 0.022, 0.104], accent, [-0.02, 0.09, 0], { parent: g, ink: false, rot: [0, 0, 0.25] });
      box([0.05, 0.1, 0.106], accent, [-0.12, 0.1, 0], { parent: g });
      parent.add(g);
    };
    for (let row = 0; row < 3; row++)
      for (let i = 0; i < 3; i++) {
        const [b, a] = pal[row * 3 + i];
        const pair = new THREE.Group();
        pair.position.set(x0 + 0.27 + i * 0.5, shelfY[row] + 0.02, rz);
        pair.rotation.y = -0.55; // angled so you see the profile and the toe
        sneaker(pair, -0.065, b, a);
        sneaker(pair, 0.065, b, a);
        scene.add(pair);
      }
    // a cap and a little plant on top
    ball(0.11, '#1E3A8A', [x0 + 0.35, 1.4, rz], [1, 0.55, 1]);
    box([0.14, 0.012, 0.1], '#1E3A8A', [x0 + 0.47, 1.37, rz + 0.04], { ink: false });
    cyl(0.07, 0.06, 0.12, '#E9E1D3', [x0 + 1.25, 1.42, rz]);
    ball(0.11, '#4E7A5A', [x0 + 1.25, 1.55, rz], [1, 0.9, 1]);
    block(x0, x0 + RW, -5.95, -5.45);

    // bookshelf
    const bx = 3.5;
    box([1.3, 2.3, 0.4], '#3A2A20', [bx + 0.65, 1.15, -5.78]);
    const pal2 = ['#D9443B', '#F2E6D2', '#2F5D7C', '#E9B44C', '#4F8F5C', '#7C4A8C', '#8A8F98', '#2A1A12'];
    [0.12, 0.62, 1.12, 1.62].forEach((y, si) => {
      box([1.22, 0.04, 0.36], '#C7B08A', [bx + 0.65, y, -5.56], { ink: false });
      box([1.16, 0.012, 0.02], '', [bx + 0.65, y + 0.48, -5.4], { mat: glow('#FFC88A'), ink: false, cast: false });
      let x = bx + 0.06;
      let k = 0;
      while (x < bx + 1.15) {
        const w = 0.05 + r() * 0.05;
        const h = 0.26 + r() * 0.16;
        const b = box([w, h, 0.26], pal2[Math.floor(r() * pal2.length)], [x + w / 2, y + 0.02 + h / 2, -5.5]);
        if (si === 1 && k === 4) {
          b.rotation.z = -0.35;
          x += 0.12;
        }
        x += w + 0.012;
        k++;
      }
    });
    cyl(0.1, 0.08, 0.16, '#C76B3D', [bx + 0.3, 2.38, -5.78]);
    ball(0.12, '#5F9E6E', [bx + 0.3, 2.52, -5.78]);
    box([0.18, 0.12, 0.12], '#2A2F38', [bx + 0.9, 2.36, -5.76]);
    block(bx, bx + 1.3, -5.98, -5.35);
  }

  // ---------------------------------------------------------------- FLOOR: gym + sports
  {
    const g = new THREE.Group();
    g.position.set(0.5, 0, 4.7);
    for (const x of [0, 1.9]) {
      rod([x, 0, -0.18], [x, 0.55, -0.1], 0.03, '#2A2F38', g);
      rod([x, 0, 0.18], [x, 0.4, 0.1], 0.03, '#2A2F38', g);
    }
    rod([0, 0.55, -0.1], [1.9, 0.55, -0.1], 0.025, '#2A2F38', g);
    rod([0, 0.4, 0.1], [1.9, 0.4, 0.1], 0.025, '#2A2F38', g);
    for (let i = 0; i < 5; i++) {
      for (const [y, z] of [[0.6, -0.1], [0.45, 0.1]] as const) {
        if (y === 0.45 && i === 3) continue;
        const x = 0.2 + i * 0.38;
        const rr = 0.07 + i * 0.008;
        rod([x, y, z - 0.14], [x, y, z + 0.14], 0.015, '#9AA0A8', g, false);
        cyl(rr, rr, 0.06, '#1E1E22', [x, y, z - 0.13], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 10 });
        cyl(rr, rr, 0.06, '#1E1E22', [x, y, z + 0.13], { parent: g, rot: [Math.PI / 2, 0, 0], seg: 10 });
      }
    }
    scene.add(g);
    block(0.4, 2.5, 4.4, 5.0);
    const d = new THREE.Group();
    d.position.set(-0.2, 0.08, 3.4);
    d.rotation.y = 0.6;
    rod([-0.16, 0, 0], [0.16, 0, 0], 0.016, '#9AA0A8', d, false);
    for (const x of [-0.15, 0.15]) cyl(0.08, 0.08, 0.07, '#1E1E22', [x, 0, 0], { parent: d, rot: [0, 0, Math.PI / 2], seg: 10 });
    scene.add(d);
    ball(0.17, '#1E1E22', [-0.6, 0.17, 4.6]);
    torus(0.1, 0.025, '#1E1E22', [-0.6, 0.33, 4.6], { arc: Math.PI });
    // bench
    box([1.4, 0.12, 0.42], '#2A2A2E', [2.9, 0.5, 2.7], { rot: [0, -0.15, 0] });
    box([0.5, 0.12, 0.42], '#2A2A2E', [3.85, 0.62, 2.55], { rot: [0, -0.15, -0.35] });
    for (const x of [2.4, 3.4]) box([0.06, 0.46, 0.34], '#5A5F69', [x, 0.23, 2.7 + (x - 2.9) * 0.15]);
    block(2.1, 4.2, 2.3, 3.1);
    // foam roller, shuttle, shaker, towel
    cyl(0.12, 0.12, 0.8, '#3B3B40', [5.2, 0.12, 1.3], { rot: [0, 0, Math.PI / 2] });
    cyl(0.0, 0.06, 0.1, '#FFFFFF', [3.9, 0.06, 1.2], { rot: [0, 0, 1.4] });
    cyl(0.07, 0.07, 0.2, '#F2E6D2', [4.6, 0.1, 1.9]);
    cyl(0.075, 0.075, 0.06, '#D9443B', [4.6, 0.23, 1.9]);
    box([0.5, 0.03, 0.3], '#7FA6C9', [2.2, 0.02, 1.6], { rot: [0, 0.4, 0] });
    // clumsy bits
    box([0.28, 0.03, 0.1], '#F2E6D2', [-1.8, 0.015, 1.8], { rot: [0, 0.6, 0] });
    box([0.26, 0.03, 0.1], '#F2E6D2', [-1.5, 0.015, 2.1], { rot: [0, -0.3, 0] });
    box([0.6, 0.06, 0.6], '#D9B07A', [5.3, 0.03, -0.6], { rot: [0, 0.3, 0] });
    for (const [x, z] of [[-3.8, 4.9], [-3.4, 5.1], [-4.2, 5.3]]) ball(0.07, '#F7F1E4', [x, 0.07, z]);
  }

  // ---------------------------------------------------------------- friends sideboard: standing photo frames
  const friendFrames: THREE.Object3D[] = [];
  {
    const cx = 0.675;
    const cz = -5.71;
    box([1.55, 0.06, 0.46], '#C7B08A', [cx, 0.58, cz]); // oak top
    box([1.5, 0.46, 0.42], '#2A1E17', [cx, 0.32, cz]);
    for (const dx of [-0.37, 0.37]) {
      box([0.72, 0.4, 0.01], '#33251C', [cx + dx, 0.33, cz + 0.212]);
      box([0.12, 0.015, 0.02], '#C9A86A', [cx + dx * 0.15, 0.36, cz + 0.225], { ink: false });
    }
    for (const dx of [-0.7, 0.7]) box([0.04, 0.1, 0.04], '#141519', [cx + dx, 0.05, cz + 0.17]);
    box([1.45, 0.012, 0.02], '', [cx, 0.545, cz + 0.22], { mat: glow('#FFC88A'), ink: false, cast: false });
    block(-0.12, 1.47, -5.95, -5.46);
    // [friend group, photo, x, width, height, tilt]
    const layout: [number, string, number, number, number, number][] = [
      [0, '/friends/srv-2.jpg', 0.04, 0.22, 0.3, 0.06],
      [0, '/friends/srv-1.jpg', 0.36, 0.36, 0.27, -0.04],
      [1, '/friends/skct.jpg', 0.83, 0.48, 0.27, 0.02],
      [2, '/friends/zoho.jpg', 1.27, 0.32, 0.24, -0.05],
    ];
    const loader = new THREE.TextureLoader();
    for (const [gi, url, x, w, h, tilt] of layout) {
      const g = new THREE.Group();
      g.position.set(x, 0.61, cz + 0.02 + (gi === 1 ? -0.06 : 0.03));
      g.rotation.set(-0.14, 0.18 + tilt, 0);
      g.userData.friend = gi;
      box([w + 0.05, h + 0.05, 0.02], '#141519', [0, h / 2 + 0.025, 0], { parent: g });
      const tex = loader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      plane(w, h, flat(tex, false, '#E6E2DA'), [0, h / 2 + 0.025, 0.011], [0, 0, 0], g);
      rod([0, h * 0.6, -0.01], [0, 0.0, -0.16], 0.008, '#141519', g, false);
      scene.add(g);
      friendFrames.push(g);
    }
  }

  // ---------------------------------------------------------------- clothes lying around
  {
    const tee = new THREE.Shape();
    tee.moveTo(-0.16, -0.3);
    tee.lineTo(0.16, -0.3);
    tee.lineTo(0.16, 0.12);
    tee.lineTo(0.3, 0.04);
    tee.lineTo(0.36, 0.16);
    tee.lineTo(0.2, 0.3);
    tee.lineTo(0.07, 0.3);
    tee.quadraticCurveTo(0, 0.24, -0.07, 0.3);
    tee.lineTo(-0.2, 0.3);
    tee.lineTo(-0.36, 0.16);
    tee.lineTo(-0.3, 0.04);
    tee.lineTo(-0.16, 0.12);
    tee.closePath();
    const teeGeo = new THREE.ExtrudeGeometry(tee, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 2 });
    const layFlat = (geo: THREE.BufferGeometry, color: string, x: number, y: number, z: number, rot: number, tilt = 0) => {
      const m = new THREE.Mesh(geo, toon(color));
      m.rotation.set(-Math.PI / 2 + tilt, 0, rot);
      m.position.set(x, y, z);
      m.castShadow = true;
      m.receiveShadow = true;
      ink(m, 40);
      scene.add(m);
      return m;
    };
    layFlat(teeGeo, '#E9E1D3', -2.95, 0.012, -0.55, 0.7); // white tee by the bed
    layFlat(teeGeo, '#1F2A44', -4.2, 0.665, -2.55, -0.4); // navy tee tossed on the bed
    layFlat(teeGeo, '#7A1F1F', 1.25, 0.012, 3.2, 2.2); // gym tee near the weights
    const jeans = new THREE.Shape();
    jeans.moveTo(-0.17, 0.42);
    jeans.lineTo(0.17, 0.42);
    jeans.lineTo(0.2, -0.42);
    jeans.lineTo(0.04, -0.42);
    jeans.lineTo(0, 0.04);
    jeans.lineTo(-0.04, -0.42);
    jeans.lineTo(-0.2, -0.42);
    jeans.closePath();
    const jeansGeo = new THREE.ExtrudeGeometry(jeans, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.01, bevelSegments: 2 });
    layFlat(jeansGeo, '#3B5277', -2.5, 0.014, 0.35, -1.1);
    layFlat(jeansGeo, '#BFA98A', -3.75, 0.655, -1.75, 1.35); // shorts-coloured chinos on the bed edge
    // socks + a balled-up hoodie on the floor
    for (const [x, z, r] of [[-2.2, -0.2, 0.3], [-2.05, -0.05, 1.6], [3.6, -4.6, 0.8]] as const) {
      const sk = box([0.2, 0.025, 0.07], '#F4F2EE', [x, 0.013, z], { rot: [0, r, 0] });
      sk.castShadow = false;
    }
    ball(0.22, '#4A4F58', [-0.9, 0.12, -4.4], [1.2, 0.55, 1]);
    ball(0.15, '#4A4F58', [-0.72, 0.17, -4.32], [1, 0.6, 0.9]);
  }

  // ---------------------------------------------------------------- decor accessories
  {
    // pampas grass in a tall vase in the back-right corner
    cyl(0.16, 0.12, 0.62, '#D8CDBB', [5.35, 0.31, -5.35], { seg: 20 });
    const r = rand(41);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2;
      const tip: V3 = [5.35 + Math.cos(a) * (0.25 + r() * 0.2), 1.35 + r() * 0.45, -5.35 + Math.sin(a) * (0.25 + r() * 0.2)];
      rod([5.35, 0.6, -5.35], tip, 0.006, '#B9A27E', scene, false);
      ball(0.08, '#E8DCC2', tip, [0.7, 1.9, 0.7], { cast: false });
    }
    block(5.15, 5.6, -5.6, -5.1);
    // wall clock on the back wall
    const clock = new THREE.Group();
    clock.position.set(0.95, 3.45, -5.93);
    cyl(0.26, 0.26, 0.04, '#E9E1D3', [0, 0, 0.02], { parent: clock, rot: [Math.PI / 2, 0, 0], seg: 32 });
    torus(0.26, 0.02, '#141519', [0, 0, 0.04], { parent: clock });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      box([0.012, i % 3 ? 0.03 : 0.06, 0.005], '#141519', [Math.sin(a) * 0.21, Math.cos(a) * 0.21, 0.045], { parent: clock, ink: false, rot: [0, 0, -a] });
    }
    const hourHand = box([0.016, 0.13, 0.006], '#141519', [0, 0.055, 0.05], { parent: clock, ink: false });
    const minHand = box([0.012, 0.19, 0.006], '#C8322E', [0, 0.085, 0.055], { parent: clock, ink: false });
    const hp = new THREE.Group();
    const mp = new THREE.Group();
    hp.position.z = 0;
    clock.add(hp, mp);
    hp.add(hourHand);
    mp.add(minHand);
    scene.add(clock);
    anim.push(() => {
      const d = new Date();
      mp.rotation.z = -((d.getMinutes() + d.getSeconds() / 60) / 60) * Math.PI * 2;
      hp.rotation.z = -(((d.getHours() % 12) + d.getMinutes() / 60) / 12) * Math.PI * 2;
    });
    // arc floor lamp by the bench
    cyl(0.16, 0.18, 0.05, '#141519', [5.3, 0.025, 3.7]);
    rod([5.3, 0.05, 3.7], [5.3, 1.7, 3.7], 0.02, '#C9A86A');
    rod([5.3, 1.7, 3.7], [4.9, 1.95, 3.45], 0.02, '#C9A86A');
    cyl(0.06, 0.2, 0.2, '#141519', [4.85, 1.85, 3.42], { seg: 16 });
    ball(0.05, '#FFE2A6', [4.85, 1.76, 3.42], [1, 1, 1], { mat: glow('#FFE2A6'), cast: false });
    warm(4.85, 1.6, 3.42, 1.3, 3.2, '#FFC27A');
    block(5.1, 5.5, 3.5, 3.9);
    // candles + a diffuser on the nightstand, a book stack on the floor
    for (const [dz, hgt] of [[0.12, 0.1], [0.18, 0.07]] as const) {
      cyl(0.03, 0.03, hgt, '#F4EEE2', [-5.78, 0.48 + hgt / 2, -3.7 + dz], { seg: 12 });
      ball(0.015, '#FFC46B', [-5.78, 0.5 + hgt, -3.7 + dz], [1, 1.8, 1], { mat: glow('#FFC46B'), cast: false });
    }
    for (let i = 0; i < 4; i++) box([0.34 - i * 0.03, 0.06, 0.24], ['#2B2D32', '#C8322E', '#E9E1D3', '#2F5D7C'][i], [-1.95, 0.03 + i * 0.06, -4.55], { rot: [0, i * 0.15, 0] });
    // framed records above the music corner gap
    for (const [x, col] of [[-3.5, '#C8322E'], [-2.95, '#E9B44C']] as const) {
      box([0.42, 0.42, 0.03], '#111214', [x, 1.12, -5.93]);
      cyl(0.17, 0.17, 0.01, '#0B0B0D', [x, 1.12, -5.91], { rot: [Math.PI / 2, 0, 0], ink: false });
      cyl(0.06, 0.06, 0.012, col, [x, 1.12, -5.905], { rot: [Math.PI / 2, 0, 0], ink: false });
    }
    // monstera by the window
    cyl(0.2, 0.16, 0.36, '#2A2B2F', [-5.5, 0.18, 1.85]);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = ball(0.17, '#3E6B4A', [-5.5 + Math.cos(a) * 0.2, 0.62 + (i % 3) * 0.16, 1.85 + Math.sin(a) * 0.2], [1, 0.3, 0.7], { rot: [0.4 * Math.sin(a), a, 0.5] });
      leaf.castShadow = true;
    }
    block(-5.75, -5.25, 1.6, 2.1);
  }

  // footballs
  const football = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 18), toonMap(T.footballTex()));
  football.position.set(3.3, 0.16, 1.0);
  football.castShadow = true;
  scene.add(football);
  const fbVel = new THREE.Vector3();
  const football2 = new THREE.Mesh(new THREE.SphereGeometry(0.16, 28, 18), toonMap(T.footballTex()));
  football2.position.set(-0.9, 0.16, 3.9);
  football2.rotation.set(0.5, 1, 0);
  football2.castShadow = true;
  scene.add(football2);

  // ---------------------------------------------------------------- the character: a paper-doll rig
  // The illustration is cut into an upper body and two legs that swing from the hips.
  const charTex = new THREE.CanvasTexture(sprite.canvas);
  charTex.colorSpace = THREE.SRGBColorSpace;
  charTex.anisotropy = 8;
  const bodyPx = sprite.feetY - sprite.headY;
  const sy = charHeight / bodyPx / ELEV_COS; // stretched so it reads at the right height from above
  const sx = charHeight / bodyPx;
  const charMat = new THREE.MeshBasicMaterial({ map: charTex, transparent: true, alphaTest: 0.1, side: THREE.DoubleSide, toneMapped: false });
  const X = (px: number) => (px - sprite.w / 2) * sx;
  const Y = (py: number) => (sprite.feetY - py) * sy;
  // a textured quad for the pixel rect [x0,x1]×[y0,y1], positioned relative to the pivot (px,py)
  const part = (x0: number, x1: number, y0: number, y1: number, px: number, py: number) => {
    const g = new THREE.PlaneGeometry((x1 - x0) * sx, (y1 - y0) * sy);
    g.translate(X((x0 + x1) / 2) - X(px), Y((y0 + y1) / 2) - Y(py), 0);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) {
      const u = uv.getX(i);
      const v = uv.getY(i);
      uv.setXY(i, (x0 + u * (x1 - x0)) / sprite.w, 1 - (y0 + (1 - v) * (y1 - y0)) / sprite.h);
    }
    uv.needsUpdate = true;
    const m = new THREE.Mesh(g, charMat);
    m.position.set(X(px), Y(py), 0);
    return m;
  };
  const OVER = 26; // legs tuck under the shirt/shorts so no seam shows when they swing
  const legL = part(0, sprite.splitX, sprite.hipY - OVER, sprite.h, sprite.hipL, sprite.hipY);
  const legR = part(sprite.splitX, sprite.w, sprite.hipY - OVER, sprite.h, sprite.hipR, sprite.hipY);
  const upper = part(0, sprite.w, 0, sprite.hipY + 2, sprite.w / 2, sprite.hipY);
  upper.position.z = 0.012;
  legR.position.z = 0.006;
  const rig = new THREE.Group();
  rig.add(legL, legR, upper);
  const charRoot = new THREE.Group();
  charRoot.add(rig);
  scene.add(charRoot);
  const charShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.55), new THREE.MeshBasicMaterial({ map: T.shadowTex(), transparent: true, depthWrite: false }));
  charShadow.rotation.x = -Math.PI / 2;
  charShadow.renderOrder = 2;
  scene.add(charShadow);
  const azimuth = Math.atan2(ISO_DIR.x, ISO_DIR.z);
  const headV = new THREE.Vector3();
  const upperY = upper.position.y;
  let swing = 0;
  const setChar = (x: number, z: number, facing: 1 | -1, walkPhase: number, walking: boolean, t: number) => {
    charRoot.position.set(x, 0, z);
    charRoot.rotation.y = azimuth;
    rig.scale.x = -facing; // the art faces slightly left, so flip it when he heads right
    // ease the stride in and out so starting/stopping looks natural
    swing += ((walking ? 1 : 0) - swing) * 0.18;
    const s = Math.sin(walkPhase);
    legL.rotation.z = s * 0.26 * swing;
    legR.rotation.z = -s * 0.26 * swing;
    // body dips very slightly at mid-stride, sways a touch, breathes when idle
    upper.position.y = upperY - Math.abs(Math.cos(walkPhase)) * 0.012 * swing + Math.sin(t * 2.2) * 0.004 * (1 - swing);
    upper.rotation.z = s * 0.012 * swing;
    charShadow.position.set(x, 0.018, z);
    charShadow.scale.set(1 + Math.abs(s) * 0.12 * swing, 1, 1);
    headV.set(x, charHeight / ELEV_COS + 0.02, z); // top of the (elevation-stretched) head
  };

  // ---------------------------------------------------------------- picking
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const setRay = (x: number, y: number) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  const pick = (x: number, y: number): Pick => {
    setRay(x, y);
    const hits = ray.intersectObjects([...laptopParts, football, football2, bikeGroup, ...friendFrames, ...usParts], true);
    for (const h of hits) {
      let o: THREE.Object3D | null = h.object;
      while (o) {
        if (o === football || o === football2) return 'football';
        if (o === bikeGroup) return 'bike';
        if (usParts.includes(o)) return 'us';
        if (typeof o.userData.friend === 'number') return `friend:${o.userData.friend as number}`;
        if (laptopParts.includes(o)) return 'computer';
        o = o.parent;
      }
    }
    return null;
  };
  const hitV = new THREE.Vector3();
  const pickFloor = (x: number, y: number) => {
    setRay(x, y);
    const p = ray.ray.intersectPlane(floorPlane, hitV);
    if (!p || Math.abs(p.x) > 6 || Math.abs(p.z) > 6) return null;
    return p.clone();
  };
  // kick the ball away from wherever he's standing, with a little randomness
  const kick = () => {
    let dx = football.position.x - headV.x;
    let dz = football.position.z - headV.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05 || d > 3) {
      const a = Math.random() * Math.PI * 2;
      dx = Math.cos(a);
      dz = Math.sin(a);
    } else {
      dx /= d;
      dz /= d;
    }
    const a = (Math.random() - 0.5) * 0.7;
    const cx = dx * Math.cos(a) - dz * Math.sin(a);
    const cz = dx * Math.sin(a) + dz * Math.cos(a);
    const sp = 3.2 + Math.random() * 1.4;
    fbVel.set(cx * sp, 1.4 + Math.random() * 1.2, cz * sp);
  };
  const BALL_R = 0.16;
  const rollAxis = new THREE.Vector3();
  const prevBall = new THREE.Vector3();

  // ---------------------------------------------------------------- tick
  let frameN = 0;
  const tick = (t: number, dt: number) => {
    anim.forEach((f) => f(t, dt));
    if (fbVel.lengthSq() > 1e-4 || football.position.y > BALL_R + 0.001) {
      prevBall.copy(football.position);
      fbVel.y -= 9.8 * dt;
      football.position.addScaledVector(fbVel, dt);
      const grounded = football.position.y <= BALL_R + 0.001;
      if (football.position.y < BALL_R) {
        football.position.y = BALL_R;
        fbVel.y = Math.abs(fbVel.y) > 0.7 ? -fbVel.y * 0.5 : 0;
        fbVel.x *= 0.88;
        fbVel.z *= 0.88;
      }
      if (grounded) {
        const f = Math.pow(0.3, dt); // rolling friction
        fbVel.x *= f;
        fbVel.z *= f;
      }
      // bounce off walls
      for (const k of ['x', 'z'] as const) {
        if (football.position[k] < -5.8 + BALL_R) {
          football.position[k] = -5.8 + BALL_R;
          fbVel[k] = Math.abs(fbVel[k]) * 0.6;
        }
        if (football.position[k] > 6 - BALL_R) {
          football.position[k] = 6 - BALL_R;
          fbVel[k] = -Math.abs(fbVel[k]) * 0.6;
        }
      }
      // bounce off furniture footprints (low enough to hit)
      if (football.position.y < 0.9) {
        for (const b of obstacles) {
          const p = football.position;
          if (p.x > b.x0 - BALL_R && p.x < b.x1 + BALL_R && p.z > b.z0 - BALL_R && p.z < b.z1 + BALL_R) {
            const wasInX = prevBall.x > b.x0 - BALL_R && prevBall.x < b.x1 + BALL_R;
            if (!wasInX) {
              p.x = prevBall.x;
              fbVel.x *= -0.55;
            } else {
              p.z = prevBall.z;
              fbVel.z *= -0.55;
            }
          }
        }
      }
      // roll about the axis perpendicular to travel
      const sp = Math.hypot(fbVel.x, fbVel.z);
      if (sp > 1e-3) {
        rollAxis.set(fbVel.z, 0, -fbVel.x).normalize();
        football.rotateOnWorldAxis(rollAxis, (sp * dt) / BALL_R);
      }
      if (grounded && sp < 0.06 && Math.abs(fbVel.y) < 0.01) fbVel.set(0, 0, 0);
    }
    if (frameN++ % 2 === 0 && screenCtx && screenTex) {
      T.drawScreen(screenCtx, 1024, 640, t, deskLive, performance.now() / 1000 - liveSince);
      screenTex.needsUpdate = true;
    }
  };

  let base = 7;
  const resize = (w: number, h: number) => {
    renderer.setSize(w, h, false);
    const aspect = w / h;
    base = Math.max(7.5, (aspect < 1 ? 7.9 : 10.2) / aspect);
    camera.left = -base * aspect;
    camera.right = base * aspect;
    camera.top = base;
    camera.bottom = -base;
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    lineMat.resolution.set(w * pr, h * pr);
    lineMat.linewidth = Math.max(1.2, Math.min(2.2, h / 420)) * pr;
  };

  const dispose = () => {
    renderer.dispose();
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as THREE.Material | THREE.Material[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose?.();
    });
  };

  return {
    scene,
    camera,
    renderer,
    obstacles,
    laptop,
    laptopNormal,
    baseHalf: () => base,
    pick,
    pickFloor,
    kick,
    rev: () => revFn(),
    setChar,
    charHead: () => headV,
    setDeskLive: (v) => {
      if (v && !deskLive) liveSince = performance.now() / 1000;
      deskLive = v;
    },
    tick,
    resize,
    dispose,
  };
}
