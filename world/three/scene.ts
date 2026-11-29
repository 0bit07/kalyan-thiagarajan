import * as THREE from 'three';
import { LineSegments2 } from 'three/examples/jsm/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/examples/jsm/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/examples/jsm/lines/LineMaterial.js';
import * as T from './textures';

// A cel-shaded diorama room with ink outlines. Walls: left x=-8, back z=-5, right x=8.

type V3 = [number, number, number];

export const SCREEN = { center: new THREE.Vector3(7.585, 1.24, 0.3), w: 0.96, h: 0.54 };

export type Room = {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  charShadow: THREE.Mesh;
  pick: (x: number, y: number) => 'monitor' | 'football' | null;
  kick: () => void;
  setDeskLive: (v: boolean) => void;
  tick: (t: number, dt: number) => void;
  resize: (w: number, h: number) => void;
  dispose: () => void;
};

export function createRoom(canvas: HTMLCanvasElement): Room {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#F4E9D8');
  const camera = new THREE.PerspectiveCamera(42, 1, 0.05, 120);

  // --- cel shading + ink lines -------------------------------------------
  const grad = new THREE.DataTexture(new Uint8Array([150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 3, 1);
  grad.minFilter = grad.magFilter = THREE.NearestFilter;
  grad.needsUpdate = true;

  const lineMat = new LineMaterial({ color: 0x1b1513, linewidth: 2.2, worldUnits: false });
  const matCache = new Map<string, THREE.Material>();
  const toon = (color: string, extra: Partial<THREE.MeshToonMaterialParameters> = {}) => {
    const key = color + JSON.stringify(Object.keys(extra));
    if (!extra.map && !extra.emissive && matCache.has(key)) return matCache.get(key)!;
    const m = new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
    if (!extra.map && !extra.emissive) matCache.set(key, m);
    return m;
  };
  const flat = (map: THREE.Texture, transparent = false) =>
    new THREE.MeshBasicMaterial({ map, transparent, toneMapped: false });

  const ink = (mesh: THREE.Mesh, angle = 25) => {
    const eg = new THREE.EdgesGeometry(mesh.geometry, angle);
    const lg = new LineSegmentsGeometry().fromEdgesGeometry(eg);
    eg.dispose();
    const l = new LineSegments2(lg, lineMat);
    l.raycast = () => {};
    mesh.add(l);
    return mesh;
  };

  type Opt = { rot?: V3; ink?: boolean; cast?: boolean; parent?: THREE.Object3D; mat?: THREE.Material };
  const place = (mesh: THREE.Mesh, pos: V3, o: Opt) => {
    mesh.position.set(...pos);
    if (o.rot) mesh.rotation.set(...o.rot);
    mesh.castShadow = o.cast ?? true;
    mesh.receiveShadow = true;
    if (o.ink !== false) ink(mesh);
    (o.parent ?? scene).add(mesh);
    return mesh;
  };
  const box = (size: V3, color: string, pos: V3, o: Opt = {}) =>
    place(new THREE.Mesh(new THREE.BoxGeometry(...size), o.mat ?? toon(color)), pos, o);
  const cyl = (rt: number, rb: number, h: number, color: string, pos: V3, o: Opt & { seg?: number } = {}) =>
    place(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, o.seg ?? 24), o.mat ?? toon(color)), pos, { ...o, ink: o.ink ?? true });
  const ball = (r: number, color: string, pos: V3, scale: V3 = [1, 1, 1], o: Opt = {}) => {
    const m = place(new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), o.mat ?? toon(color)), pos, { ...o, ink: false });
    m.scale.set(...scale);
    return m;
  };
  const plane = (w: number, h: number, mat: THREE.Material, pos: V3, rot: V3 = [0, 0, 0], parent: THREE.Object3D = scene) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(...pos);
    m.rotation.set(...rot);
    parent.add(m);
    return m;
  };
  const rod = (a: V3, b: V3, r: number, color: string, parent: THREE.Object3D = scene, inked = true) => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 10), toon(color));
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    m.castShadow = true;
    if (inked) ink(m, 60);
    parent.add(m);
    return m;
  };
  // framed picture on a wall. face: 'back' (+z normal) | 'left' (+x) | 'right' (-x)
  const frame = (w: number, h: number, mat: THREE.Material, pos: V3, face: 'back' | 'left' | 'right', tilt = 0, border = '#FFFFFF') => {
    const g = new THREE.Group();
    g.position.set(...pos);
    g.rotation.y = face === 'back' ? 0 : face === 'left' ? Math.PI / 2 : -Math.PI / 2;
    g.rotation.z = tilt;
    box([w + 0.1, h + 0.1, 0.05], border, [0, 0, 0.025], { parent: g, cast: false });
    plane(w, h, mat, [0, 0, 0.055], [0, 0, 0], g);
    scene.add(g);
    return g;
  };

  const anim: ((t: number, dt: number) => void)[] = [];

  // --- lights ---------------------------------------------------------------
  scene.add(new THREE.HemisphereLight('#FFF4E2', '#B98E6E', 1.6));
  const sun = new THREE.DirectionalLight('#FFF1DC', 2.4);
  sun.position.set(-6, 11, 9);
  sun.target.position.set(0, 0, -1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 10, bottom: -10, near: 1, far: 40 });
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun, sun.target);

  // --- shell ------------------------------------------------------------------
  const floorMat = toon('#FFFFFF', { map: T.floorTex() });
  box([16.6, 0.3, 10.6], '#D29E6C', [0, -0.15, 0], { mat: floorMat, cast: false });
  const backMat = toon('#FFFFFF', { map: T.wallTex('#F6EAD6', 'rgba(27,21,19,0.12)') });
  const leftMat = toon('#FFFFFF', { map: T.wallTex('#CFE6F2', 'rgba(27,21,19,0.12)') });
  const rightMat = toon('#FFFFFF', { map: T.wallTex('#F8DCE1', 'rgba(27,21,19,0.12)') });
  box([16.6, 4.4, 0.3], '', [0, 2.2, -5.15], { mat: backMat, cast: false });
  box([0.3, 4.4, 10.6], '', [-8.15, 2.2, 0], { mat: leftMat, cast: false });
  box([0.3, 4.4, 10.6], '', [8.15, 2.2, 0], { mat: rightMat, cast: false });
  // baseboards, top trims, accent stripe
  box([16, 0.16, 0.06], '#FFFFFF', [0, 0.08, -4.97]);
  box([0.06, 0.16, 10.3], '#FFFFFF', [-7.97, 0.08, 0]);
  box([0.06, 0.16, 10.3], '#FFFFFF', [7.97, 0.08, 0]);
  box([16.6, 0.12, 0.34], '#2A3240', [0, 4.46, -5.15]);
  box([0.34, 0.12, 10.6], '#2A3240', [-8.15, 4.46, 0]);
  box([0.34, 0.12, 10.6], '#2A3240', [8.15, 4.46, 0]);
  box([16, 0.1, 0.03], T.YELLOW, [0, 3.55, -4.985], { cast: false });
  box([0.03, 0.1, 10.3], T.YELLOW, [-7.985, 3.55, 0], { cast: false });
  box([0.03, 0.1, 10.3], T.YELLOW, [7.985, 3.55, 0], { cast: false });
  // rugs
  const rug = new THREE.Mesh(new THREE.CircleGeometry(2.6, 48), toon('#FFFFFF', { map: T.rugTex(), transparent: true }));
  rug.rotation.x = -Math.PI / 2;
  rug.position.set(0.4, 0.012, -1.3);
  rug.receiveShadow = true;
  scene.add(rug);
  const rug2 = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), toon('#2A3240'));
  rug2.rotation.x = -Math.PI / 2;
  rug2.position.set(6.6, 0.012, 0.6);
  rug2.receiveShadow = true;
  scene.add(rug2);

  // --- 1 · window (left wall) -------------------------------------------------
  {
    const z = 2.4;
    plane(2.2, 1.7, flat(T.skylineTex()), [-7.96, 2.15, z], [0, Math.PI / 2, 0]);
    box([0.12, 0.12, 2.44], '#FFFFFF', [-7.92, 3.06, z]);
    box([0.12, 0.12, 2.44], '#FFFFFF', [-7.92, 1.24, z]);
    box([0.12, 1.94, 0.12], '#FFFFFF', [-7.92, 2.15, z - 1.16]);
    box([0.12, 1.94, 0.12], '#FFFFFF', [-7.92, 2.15, z + 1.16]);
    box([0.06, 1.7, 0.06], '#FFFFFF', [-7.92, 2.15, z]);
    box([0.34, 0.07, 2.6], '#FFFFFF', [-7.8, 1.18, z]);
    // curtains + rod
    rod([-7.75, 3.3, z - 1.6], [-7.75, 3.3, z + 1.6], 0.03, '#2A3240');
    for (const s of [-1, 1]) {
      const cz = z + s * 1.4;
      for (let i = 0; i < 3; i++) {
        cyl(0.11, 0.14, 2.5, T.YELLOW, [-7.72, 2.05, cz + s * (i * 0.16 - 0.16)], { seg: 10 });
      }
    }
    // plant on the sill
    cyl(0.14, 0.11, 0.24, T.RED, [-7.78, 1.34, z + 0.7]);
    for (const [dx, dy, dz, r] of [[0, 0.32, 0, 0.13], [0.04, 0.42, 0.1, 0.1], [0, 0.4, -0.1, 0.1]] as const) {
      ball(r, '#4FAE72', [-7.78 + dx, 1.34 + dy, z + 0.7 + dz]);
    }
    // hoodie on the floor
    box([0.9, 0.08, 0.6], '#2F3546', [-5.0, 0.04, 4.2], { rot: [0, 0.4, 0] });
    box([0.35, 0.07, 0.5], '#2F3546', [-4.6, 0.05, 3.7], { rot: [0, 1.1, 0] });
    // floor plant
    cyl(0.28, 0.22, 0.55, '#FFFFFF', [7.3, 0.28, 4.4]);
    for (const [dx, dy, dz, r] of [[0, 0.8, 0, 0.32], [0.2, 1.1, 0.1, 0.24], [-0.2, 1.0, -0.1, 0.26], [0, 1.3, -0.05, 0.2]] as const) {
      ball(r, '#3E9B63', [7.3 + dx, dy, 4.4 + dz]);
    }
  }

  // --- 2 · sports (left wall) -------------------------------------------------
  {
    const bike = new THREE.Group();
    bike.position.set(-7.55, 0, -0.9);
    bike.rotation.z = -0.07;
    const wheel = (z: number) => {
      const w = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.035, 10, 36), toon('#1B1513'));
      w.position.set(0, 0.38, z);
      w.rotation.y = Math.PI / 2;
      w.castShadow = true;
      bike.add(w);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI;
        rod([0, 0.38 + Math.sin(a) * 0.34, z + Math.cos(a) * 0.34], [0, 0.38 - Math.sin(a) * 0.34, z - Math.cos(a) * 0.34], 0.006, '#9AA0A8', bike, false);
      }
      cyl(0.04, 0.04, 0.06, '#C9CED6', [0, 0.38, z], { parent: bike, rot: [0, 0, Math.PI / 2] });
    };
    wheel(-0.75);
    wheel(0.75);
    const R = T.RED;
    const rear: V3 = [0, 0.38, -0.75];
    const bb: V3 = [0, 0.34, -0.12];
    const seat: V3 = [0, 1.0, -0.3];
    const head: V3 = [0, 1.02, 0.55];
    const headLo: V3 = [0, 0.84, 0.6];
    const front: V3 = [0, 0.38, 0.75];
    for (const [a, b] of [[rear, bb], [rear, seat], [seat, bb], [seat, head], [bb, headLo], [headLo, front], [head, headLo]] as [V3, V3][]) rod(a, b, 0.035, R, bike);
    rod(seat, [0, 1.12, -0.33], 0.02, '#2A3240', bike);
    box([0.12, 0.05, 0.3], '#1B1513', [0, 1.14, -0.36], { parent: bike });
    rod(head, [0, 1.12, 0.5], 0.02, '#2A3240', bike);
    rod([-0.22, 1.12, 0.5], [0.22, 1.12, 0.5], 0.022, '#1B1513', bike);
    cyl(0.09, 0.09, 0.03, '#C9CED6', [0, 0.34, -0.12], { parent: bike, rot: [0, 0, Math.PI / 2] });
    scene.add(bike);

    frame(0.95, 1.04, flat(T.jerseyTex()), [-7.98, 2.45, -0.9], 'left', 0.03, '#2A3240');
    // racket + shuttle
    const rk = new THREE.Group();
    rk.position.set(-7.93, 2.2, -2.5);
    rk.rotation.set(0, Math.PI / 2, 0.15);
    const head2 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.022, 8, 30), toon('#1B1513'));
    head2.scale.set(0.8, 1.1, 1);
    rk.add(head2);
    rod([0, -0.24, 0], [0, -0.75, 0], 0.025, T.RED, rk);
    box([0.06, 0.18, 0.06], '#1B1513', [0, -0.68, 0], { parent: rk });
    scene.add(rk);
    const sh = cyl(0.0, 0.07, 0.12, '#FFFFFF', [-7.9, 1.65, -2.15], { rot: [0.3, 0, 0.2] });
    sh.castShadow = false;
    ball(0.035, '#F2EDE4', [-7.9, 1.58, -2.17]);
    // helmet on hook
    const hel = ball(0.2, T.YELLOW, [-7.85, 2.0, -1.95], [1, 0.7, 1.2]);
    hel.castShadow = true;
  }

  // football (interactive)
  const football = new THREE.Mesh(new THREE.SphereGeometry(0.16, 32, 20), toon('#FFFFFF', { map: T.footballTex() }));
  football.position.set(-5.2, 0.16, 0.0);
  football.castShadow = true;
  scene.add(football);
  const fbVel = new THREE.Vector3();

  // --- 3 · gym (back-left corner) --------------------------------------------
  {
    for (const x of [-7.35, -5.65]) {
      box([0.1, 2.3, 0.1], '#2A3240', [x, 1.15, -4.55]);
      box([0.1, 0.06, 0.6], '#2A3240', [x, 0.03, -4.4]);
      box([0.12, 0.08, 0.16], T.RED, [x, 1.3, -4.45]);
    }
    box([1.8, 0.08, 0.1], '#2A3240', [-6.5, 2.3, -4.55]);
    rod([-7.75, 1.4, -4.4], [-5.25, 1.4, -4.4], 0.022, '#C9CED6');
    for (const x of [-7.58, -5.42]) {
      cyl(0.32, 0.32, 0.07, T.RED, [x, 1.4, -4.4], { rot: [0, 0, Math.PI / 2] });
      cyl(0.24, 0.24, 0.06, T.BLUE, [x + (x < -6.5 ? 0.07 : -0.07), 1.4, -4.4], { rot: [0, 0, Math.PI / 2] });
    }
    box([0.36, 0.1, 1.25], '#1B1513', [-6.5, 0.48, -3.75]);
    box([0.36, 0.03, 1.25], T.RED, [-6.5, 0.54, -3.75], { ink: false });
    for (const z of [-4.25, -3.25]) box([0.06, 0.44, 0.06], '#9AA0A8', [-6.5, 0.22, z]);
    // dumbbells
    for (const [x, z, r] of [[-5.3, -4.3, 0.3], [-5.0, -3.9, -0.5]] as const) {
      const g = new THREE.Group();
      g.position.set(x, 0.09, z);
      g.rotation.y = r;
      rod([-0.18, 0, 0], [0.18, 0, 0], 0.02, '#9AA0A8', g);
      cyl(0.09, 0.09, 0.08, '#1B1513', [-0.17, 0, 0], { parent: g, rot: [0, 0, Math.PI / 2], seg: 8 });
      cyl(0.09, 0.09, 0.08, '#1B1513', [0.17, 0, 0], { parent: g, rot: [0, 0, Math.PI / 2], seg: 8 });
      scene.add(g);
    }
    ball(0.17, '#1B1513', [-7.5, 0.17, -3.3]);
    const kb = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 20, Math.PI), toon('#1B1513'));
    kb.position.set(-7.5, 0.32, -3.3);
    scene.add(kb);
    // shaker
    cyl(0.07, 0.07, 0.2, '#FFFFFF', [-5.9, 0.1, -3.2]);
    cyl(0.075, 0.075, 0.06, T.RED, [-5.9, 0.23, -3.2]);
    frame(1.3, 0.86, flat(T.posterTex(['ONE MORE', 'REP.'], '#FFFFFF', '#1B1513', T.RED)), [-6.5, 3.0, -4.98], 'back', -0.03, '#1B1513');
  }

  // --- 4 · sneaker wall ----------------------------------------------------
  const sneaker = (pos: V3, body: string, accent: string, rotY = 0, parent: THREE.Object3D = scene) => {
    const g = new THREE.Group();
    g.position.set(...pos);
    g.rotation.y = rotY;
    box([0.32, 0.045, 0.12], '#FFFFFF', [0, 0.022, 0], { parent: g, cast: true });
    box([0.2, 0.09, 0.11], body, [-0.04, 0.09, 0], { parent: g });
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), toon(body));
    toe.scale.set(1.3, 0.9, 0.82);
    toe.position.set(0.08, 0.045, 0);
    toe.castShadow = true;
    g.add(toe);
    box([0.05, 0.1, 0.115], accent, [-0.12, 0.1, 0], { parent: g });
    box([0.14, 0.02, 0.118], accent, [0.0, 0.07, 0], { parent: g, ink: false });
    parent.add(g);
    return g;
  };
  {
    const x0 = -3.3;
    for (const x of [x0 - 0.88, x0 + 0.88]) box([0.06, 2.3, 0.42], '#FFFFFF', [x, 1.15, -4.78]);
    const pal: [string, string][][] = [
      [['#FFFFFF', T.RED], ['#1B1513', '#FFFFFF'], ['#9AA0A8', T.YELLOW]],
      [['#F97316', '#1B1513'], [T.CREAM, '#17B890'], ['#1E3A8A', T.RED]],
      [['#1B1513', T.RED], ['#FFFFFF', T.BLUE], [T.PINK, '#1B1513']],
    ];
    [0.7, 1.35, 2.0].forEach((y, ri) => {
      box([1.76, 0.05, 0.42], '#FFFFFF', [x0, y, -4.78]);
      const led = box([1.7, 0.02, 0.02], T.RED, [x0, y - 0.035, -4.58], { ink: false, cast: false, mat: new THREE.MeshBasicMaterial({ color: T.RED }) });
      led.castShadow = false;
      pal[ri].forEach(([b, a], ci) => sneaker([x0 - 0.55 + ci * 0.55, y + 0.025, -4.75], b, a, ci === 1 ? Math.PI : 0));
    });
    box([1.76, 0.05, 0.42], '#FFFFFF', [x0, 2.3, -4.78]);
    plane(1.5, 0.5, flat(T.neonTex('KICKS', 150, 600, 200), true), [x0, 2.8, -4.97]);
    // shoe boxes + tipped sneaker
    box([0.6, 0.3, 0.42], '#F07A3A', [-2.05, 0.15, -4.6]);
    box([0.55, 0.26, 0.38], '#1B1513', [-2.05, 0.43, -4.62], { rot: [0, 0.1, 0] });
    box([0.56, 0.05, 0.4], '#FFFFFF', [-2.05, 0.58, -4.62], { rot: [0, 0.1, 0] });
    const tipped = sneaker([-3.9, 0.02, -3.7], '#FFFFFF', T.RED, 0.8);
    tipped.rotation.z = 0.5;
  }

  // --- 5 · family wall ----------------------------------------------------
  {
    const P = (who: T.Who) => flat(T.portraitTex(who));
    frame(0.9, 1.06, P('dad'), [-1.05, 2.55, -4.98], 'back', 0.05);
    frame(0.9, 1.06, P('mum'), [0.25, 2.66, -4.98], 'back', -0.03);
    frame(0.9, 1.06, P('sister'), [1.55, 2.5, -4.98], 'back', 0.02);
    frame(0.8, 0.94, P('grandma'), [-0.55, 1.25, -4.98], 'back', -0.04);
    frame(0.8, 0.94, P('grandpa'), [0.75, 1.3, -4.98], 'back', 0.04);
    // girlfriend: heart frame
    const shape = new THREE.Shape();
    shape.moveTo(0, -0.42);
    shape.bezierCurveTo(-0.62, -0.02, -0.5, 0.48, -0.22, 0.44);
    shape.bezierCurveTo(-0.08, 0.42, 0, 0.3, 0, 0.22);
    shape.bezierCurveTo(0, 0.3, 0.08, 0.42, 0.22, 0.44);
    shape.bezierCurveTo(0.5, 0.48, 0.62, -0.02, 0, -0.42);
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.06, bevelEnabled: false }), toon(T.RED));
    heart.position.set(1.95, 1.3, -4.99);
    heart.castShadow = true;
    ink(heart, 40);
    scene.add(heart);
    const ct = plane(0.5, 0.5, flat(T.coupleTex()), [1.95, 1.33, -4.92]);
    anim.push((t) => {
      const s = 1 + Math.max(0, Math.sin(t * 4)) * 0.05;
      heart.scale.setScalar(s);
      ct.scale.setScalar(s);
    });
    plane(0.9, 0.22, flat(T.labelTex('MY GIRL', 400, 100, 64, '#FFFFFF'), true), [1.95, 0.72, -4.97]);
    plane(2.0, 0.33, flat(T.labelTex('MY SQUAD', 900, 150, 120, '#1B1513'), true), [0.3, 3.72, -4.97]);
    // fairy lights
    const pts: THREE.Vector3[] = [];
    const bulbs: THREE.Mesh[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24;
      const p = new THREE.Vector3(-1.9 + u * 4.4, 3.4 - Math.sin(u * Math.PI) * 0.35, -4.95);
      pts.push(p);
      if (i % 2 === 0) {
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), new THREE.MeshBasicMaterial({ color: '#FFD36E' }));
        b.position.copy(p).add(new THREE.Vector3(0, -0.05, 0.02));
        scene.add(b);
        bulbs.push(b);
      }
    }
    scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#1B1513' })));
    anim.push((t) => bulbs.forEach((b, i) => ((b.material as THREE.MeshBasicMaterial).color.setHSL(0.12, 1, 0.55 + Math.sin(t * 3 + i) * 0.2))));
    const warm = new THREE.PointLight('#FFC870', 1.6, 4, 1.6);
    warm.position.set(0.3, 3.1, -4.4);
    scene.add(warm);
  }

  // --- 6 · chill zone -----------------------------------------------------
  {
    // bookshelf
    const bx = 3.25;
    box([0.94, 2.1, 0.36], '#7A4E33', [bx, 1.05, -4.8]);
    const r = (() => {
      let s = 11;
      return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    })();
    const pal = [T.RED, T.CREAM, T.BLUE, T.YELLOW, '#17806A', '#8E5CC4', '#9AA0A8', T.PINK];
    [0.12, 0.62, 1.12, 1.62].forEach((y, si) => {
      box([0.86, 0.04, 0.32], '#5E3B26', [bx, y, -4.76], { ink: false });
      let x = bx - 0.4;
      let k = 0;
      while (x < bx + 0.36) {
        const w = 0.05 + r() * 0.05;
        const h = 0.26 + r() * 0.16;
        const lean = si === 2 && k === 3;
        const b = box([w, h, 0.24], pal[Math.floor(r() * pal.length)], [x + w / 2, y + 0.02 + h / 2, -4.74]);
        if (lean) {
          b.rotation.z = -0.35;
          x += 0.12;
        }
        x += w + 0.01;
        k++;
      }
    });
    cyl(0.1, 0.08, 0.18, T.YELLOW, [bx + 0.25, 2.19, -4.78]);
    ball(0.13, '#4FAE72', [bx + 0.25, 2.38, -4.78]);
    // posters
    frame(0.82, 1.18, flat(T.movieTex()), [4.4, 2.55, -4.98], 'back', 0.03, '#1B1513');
    const vf = frame(0.72, 0.72, new THREE.MeshBasicMaterial({ color: '#1B1513' }), [5.45, 2.65, -4.98], 'back', 0, '#FFFFFF');
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.01, 40), toon('#0B0F14'));
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 0, 0.08);
    vf.add(disc);
    const lbl = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.012, 24), toon(T.RED));
    lbl.position.y = 0.002;
    disc.add(lbl);
    // cabinet + turntable + speakers
    box([1.7, 0.66, 0.5], '#2A3240', [4.95, 0.33, -4.72]);
    box([0.6, 0.08, 0.4], '#1B1513', [4.95, 0.7, -4.72]);
    const platter = cyl(0.17, 0.17, 0.02, '#0B0F14', [4.9, 0.75, -4.72]);
    cyl(0.05, 0.05, 0.022, T.RED, [0, 0.002, 0], { parent: platter, ink: false });
    for (const x of [4.25, 5.65]) {
      box([0.3, 0.52, 0.3], '#1B1513', [x, 0.92, -4.72]);
      cyl(0.08, 0.08, 0.02, '#4A5568', [x, 0.98, -4.56], { rot: [Math.PI / 2, 0, 0] });
    }
    plane(0.95, 0.33, flat(T.nowPlayingTex()), [4.95, 1.42, -4.97]);
    const eq: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.2, 0.02), new THREE.MeshBasicMaterial({ color: i % 3 ? T.CREAM : T.RED }));
      m.position.set(4.6 + i * 0.09, 1.7, -4.96);
      scene.add(m);
      eq.push(m);
    }
    anim.push((t, dt) => {
      platter.rotation.y += dt * 3.5;
      disc.rotation.y += dt * 1.2;
      eq.forEach((m, i) => {
        const s = 0.25 + Math.abs(Math.sin(t * 5 + i * 1.3) * Math.cos(t * 2.3 + i)) * 0.9;
        m.scale.y = s;
        m.position.y = 1.62 + 0.1 * s;
      });
    });
    // bean bag, popcorn, pizza
    ball(0.55, T.RED, [3.4, 0.32, -1.9], [1.1, 0.6, 1]);
    ball(0.3, '#C9303D', [3.25, 0.62, -2.25], [1.2, 0.6, 0.8]);
    cyl(0.14, 0.1, 0.26, '#FFFFFF', [4.15, 0.13, -1.7]);
    for (const [dx, dz] of [[0, 0], [0.06, 0.04], [-0.05, 0.03], [0.02, -0.05]]) ball(0.05, '#FFF1C2', [4.15 + dx, 0.29, -1.7 + dz]);
    box([0.6, 0.06, 0.6], '#E0B57C', [5.0, 0.03, -1.5], { rot: [0, 0.3, 0] });
  }

  // --- 7 · ideas (right wall) ----------------------------------------------
  {
    frame(1.95, 1.33, flat(T.corkTex()), [7.97, 2.25, -3.0], 'right', 0, '#7A4E33');
    cyl(0.2, 0.17, 0.5, '#2A3240', [7.55, 0.25, -4.35]);
    for (const [x, y, z] of [[7.5, 0.52, -4.32], [7.62, 0.5, -4.4], [7.1, 0.07, -3.9], [6.8, 0.07, -4.3], [7.2, 0.07, -2.2]] as V3[]) ball(0.07, '#FFFFFF', [x, y, z]);
  }

  // --- 8 · desk (right wall) -----------------------------------------------
  let screenTex: THREE.CanvasTexture;
  let screenCtx: CanvasRenderingContext2D;
  const monitorGroup = new THREE.Group();
  let deskLive = false;
  {
    box([0.95, 0.07, 2.7], '#E7B887', [7.48, 0.76, 0.5]);
    for (const [x, z] of [[7.1, -0.75], [7.85, -0.75], [7.1, 1.75], [7.85, 1.75]]) box([0.06, 0.73, 0.06], '#1B1513', [x, 0.365, z]);
    box([0.6, 0.5, 0.5], '#FFFFFF', [7.55, 0.5, 1.45]);
    // monitor
    box([0.05, 0.62, 1.06], '#1B1513', [7.63, SCREEN.center.y, SCREEN.center.z], { parent: monitorGroup });
    box([0.06, 0.32, 0.08], '#1B1513', [7.7, 0.95, SCREEN.center.z], { parent: monitorGroup });
    box([0.3, 0.025, 0.36], '#1B1513', [7.66, 0.8, SCREEN.center.z], { parent: monitorGroup });
    const cv = document.createElement('canvas');
    cv.width = 1024;
    cv.height = 576;
    screenCtx = cv.getContext('2d')!;
    screenTex = new THREE.CanvasTexture(cv);
    screenTex.colorSpace = THREE.SRGBColorSpace;
    const screen = plane(SCREEN.w, SCREEN.h, flat(screenTex), [SCREEN.center.x, SCREEN.center.y, SCREEN.center.z], [0, -Math.PI / 2, 0], monitorGroup);
    screen.name = 'screen';
    scene.add(monitorGroup);
    // sticky note on the bezel
    const sticky = T.makeTex(200, 180, (c) => {
      c.fillStyle = '#FFE07A';
      c.fillRect(0, 0, 200, 180);
      c.fillStyle = T.INK;
      c.font = '700 34px "Chakra Petch"';
      c.textAlign = 'center';
      c.fillText('NO PROD', 100, 56);
      c.fillText('DEPLOYS', 100, 100);
      c.fillStyle = T.RED;
      c.fillText('ON FRI', 100, 146);
    });
    const st = plane(0.18, 0.16, flat(sticky), [7.598, 1.5, -0.2], [0, -Math.PI / 2, 0.12]);
    st.renderOrder = 2;
    // keyboard, mouse, mug, can
    box([0.2, 0.03, 0.72], '#1B1513', [7.25, 0.81, 0.3]);
    const rgb = box([0.02, 0.01, 0.7], T.RED, [7.15, 0.83, 0.3], { ink: false, mat: new THREE.MeshBasicMaterial({ color: T.RED }) });
    box([0.12, 0.03, 0.08], '#2A3240', [7.28, 0.81, 0.85]);
    cyl(0.06, 0.06, 0.13, '#FFFFFF', [7.3, 0.86, 1.15]);
    cyl(0.04, 0.04, 0.13, '#17B890', [7.45, 0.86, -0.4]);
    // PC tower with RGB fans
    box([0.5, 0.62, 0.26], '#1B1513', [7.5, 1.11, 1.5]);
    const fans: THREE.Mesh[] = [];
    for (const [y, col] of [[1.25, T.RED], [0.98, T.BLUE]] as const) {
      const f = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 24), new THREE.MeshBasicMaterial({ color: col }));
      f.position.set(7.24, y, 1.5);
      f.rotation.y = Math.PI / 2;
      scene.add(f);
      fans.push(f);
      const blade = box([0.01, 0.15, 0.03], '#4A5568', [7.245, y, 1.5], { ink: false });
      anim.push((_, dt) => (blade.rotation.x += dt * 8));
    }
    // lamp
    cyl(0.1, 0.12, 0.03, '#1B1513', [7.6, 0.81, -0.95]);
    rod([7.6, 0.82, -0.95], [7.5, 1.4, -0.9], 0.015, '#1B1513');
    rod([7.5, 1.4, -0.9], [7.25, 1.55, -0.7], 0.015, '#1B1513');
    cyl(0.04, 0.13, 0.14, T.RED, [7.22, 1.5, -0.66], { rot: [0.4, 0, 0.7] });
    const lampLight = new THREE.PointLight('#FFD08A', 2.2, 3, 1.5);
    lampLight.position.set(7.15, 1.3, -0.6);
    scene.add(lampLight);
    // chair (pushed aside)
    const chair = new THREE.Group();
    chair.position.set(6.95, 0, -0.45);
    chair.rotation.y = 0.5;
    box([0.55, 0.1, 0.55], '#1B1513', [0, 0.5, 0], { parent: chair });
    box([0.1, 0.8, 0.55], '#1B1513', [-0.26, 0.95, 0], { parent: chair });
    box([0.11, 0.5, 0.3], T.RED, [-0.26, 1.0, 0], { parent: chair, ink: false });
    cyl(0.03, 0.03, 0.4, '#4A5568', [0, 0.25, 0], { parent: chair });
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      rod([0, 0.06, 0], [Math.cos(a) * 0.3, 0.04, Math.sin(a) * 0.3], 0.02, '#4A5568', chair, false);
    }
    scene.add(chair);
    // neon sign + glow
    const neon = plane(2.2, 0.62, flat(T.neonTex('0BIT07', 190, 900, 260), true), [7.96, 2.55, 0.4], [0, -Math.PI / 2, 0]);
    const red = new THREE.PointLight('#FF4655', 2.5, 4.5, 1.4);
    red.position.set(7.4, 2.5, 0.4);
    scene.add(red);
    anim.push((t, dt) => {
      const fl = Math.sin(t * 13) > 0.97 || (t % 7 > 6.7 && t % 7 < 6.8) ? 0.35 : 1;
      (neon.material as THREE.MeshBasicMaterial).opacity = fl;
      red.intensity = 2.5 * fl;
      (rgb.material as THREE.MeshBasicMaterial).color.setHSL((t * 0.1) % 1, 0.9, 0.6);
      fans.forEach((f) => (f.rotation.z += dt * 4));
    });
    // trophy + cert
    box([0.3, 0.04, 0.7], '#FFFFFF', [7.85, 1.7, 2.3]);
    cyl(0.07, 0.05, 0.08, '#1B1513', [7.85, 1.76, 2.15]);
    cyl(0.1, 0.04, 0.18, T.YELLOW, [7.85, 1.89, 2.15]);
    frame(0.36, 0.31, flat(T.certTex()), [7.97, 2.05, 2.5], 'right', 0, '#FFFFFF');
    // cables
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(7.7, 0.76, 0.9), new THREE.Vector3(7.75, 0.3, 0.6), new THREE.Vector3(7.6, 0.02, 0.2), new THREE.Vector3(7.3, 0.02, -0.3)]);
    const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 30, 0.012, 6), toon('#1B1513'));
    scene.add(cable);
  }

  // socks + paper on the floor (the clumsy bits)
  box([0.3, 0.03, 0.1], '#FFFFFF', [-0.8, 0.015, -2.6], { rot: [0, 0.6, 0] });
  box([0.1, 0.031, 0.04], T.RED, [-0.72, 0.016, -2.66], { rot: [0, 0.6, 0], ink: false });
  box([0.28, 0.03, 0.1], '#FFFFFF', [-0.5, 0.015, -2.3], { rot: [0, -0.3, 0] });

  // --- character blob shadow ---------------------------------------------
  const charShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.0, 0.5),
    new THREE.MeshBasicMaterial({ map: T.shadowTex(), transparent: true, depthWrite: false }),
  );
  charShadow.rotation.x = -Math.PI / 2;
  charShadow.renderOrder = 3;
  scene.add(charShadow);

  // --- picking ----------------------------------------------------------------
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const pickables = [monitorGroup, football];
  const pick = (x: number, y: number) => {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, true)[0];
    if (!hit) return null;
    let o: THREE.Object3D | null = hit.object;
    while (o) {
      if (o === football) return 'football';
      if (o === monitorGroup) return 'monitor';
      o = o.parent;
    }
    return null;
  };

  const kick = () => {
    fbVel.set(1.6 + Math.random() * 1.2, 2.6, (Math.random() - 0.5) * 2.2);
  };

  let frameN = 0;
  const tick = (t: number, dt: number) => {
    anim.forEach((f) => f(t, dt));
    // football physics
    if (fbVel.lengthSq() > 1e-4 || football.position.y > 0.161) {
      fbVel.y -= 9.8 * dt;
      football.position.addScaledVector(fbVel, dt);
      if (football.position.y < 0.16) {
        football.position.y = 0.16;
        fbVel.y = Math.abs(fbVel.y) > 0.6 ? -fbVel.y * 0.55 : 0;
        fbVel.x *= 0.92;
        fbVel.z *= 0.92;
      }
      if (football.position.x > 7.6 || football.position.x < -7.6) fbVel.x *= -0.7;
      if (football.position.z < -4.6 || football.position.z > 4.8) fbVel.z *= -0.7;
      football.position.x = THREE.MathUtils.clamp(football.position.x, -7.6, 7.6);
      football.position.z = THREE.MathUtils.clamp(football.position.z, -4.6, 4.8);
      const sp = Math.hypot(fbVel.x, fbVel.z);
      if (sp > 0.01) {
        football.rotation.z -= (fbVel.x * dt) / 0.16;
        football.rotation.x += (fbVel.z * dt) / 0.16;
      }
      if (football.position.y <= 0.161 && sp < 0.05) fbVel.set(0, 0, 0);
    }
    // monitor screen
    if (frameN++ % 2 === 0) {
      T.drawScreen(screenCtx, 1024, 576, t, deskLive);
      screenTex.needsUpdate = true;
    }
  };

  const resize = (w: number, h: number) => {
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const pr = renderer.getPixelRatio();
    lineMat.resolution.set(w * pr, h * pr);
    lineMat.linewidth = Math.max(1.4, Math.min(2.6, h / 380)) * pr;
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

  return { scene, camera, renderer, charShadow, pick, kick, setDeskLive: (v) => (deskLive = v), tick, resize, dispose };
}
