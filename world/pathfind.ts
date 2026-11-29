import type { Box2 } from './three/scene';

// Grid A* over the room floor so click-to-walk routes around furniture.
const MIN = -5.7;
const MAX = 5.7;
const CELL = 0.2;
const N = Math.round((MAX - MIN) / CELL) + 1;
const R = 0.32; // character radius

export type Grid = Uint8Array;

export function buildGrid(obs: Box2[]): Grid {
  const g = new Uint8Array(N * N);
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const x = MIN + i * CELL;
      const z = MIN + j * CELL;
      for (const o of obs) {
        if (x > o.x0 - R && x < o.x1 + R && z > o.z0 - R && z < o.z1 + R) {
          g[i * N + j] = 1;
          break;
        }
      }
    }
  return g;
}

const toCell = (v: number) => Math.max(0, Math.min(N - 1, Math.round((v - MIN) / CELL)));
const toWorld = (c: number) => MIN + c * CELL;

export function blocked(g: Grid, x: number, z: number) {
  if (x < MIN || x > MAX || z < MIN || z > MAX) return true;
  return g[toCell(x) * N + toCell(z)] === 1;
}

function nearestFree(g: Grid, i: number, j: number): [number, number] {
  if (!g[i * N + j]) return [i, j];
  for (let r = 1; r < N; r++)
    for (let di = -r; di <= r; di++)
      for (let dj = -r; dj <= r; dj++) {
        const a = i + di;
        const b = j + dj;
        if (a >= 0 && b >= 0 && a < N && b < N && !g[a * N + b]) return [a, b];
      }
  return [i, j];
}

function los(g: Grid, ax: number, az: number, bx: number, bz: number) {
  const d = Math.hypot(bx - ax, bz - az);
  const steps = Math.ceil(d / (CELL * 0.5));
  for (let s = 1; s < steps; s++) {
    const t = s / steps;
    if (blocked(g, ax + (bx - ax) * t, az + (bz - az) * t)) return false;
  }
  return true;
}

export function findPath(g: Grid, sx: number, sz: number, tx: number, tz: number): [number, number][] {
  const [si, sj] = nearestFree(g, toCell(sx), toCell(sz));
  const [ti, tj] = nearestFree(g, toCell(tx), toCell(tz));
  const start = si * N + sj;
  const goal = ti * N + tj;
  const gs = new Float32Array(N * N).fill(Infinity);
  const from = new Int32Array(N * N).fill(-1);
  const closed = new Uint8Array(N * N);
  const open: number[] = [start];
  const f = new Float32Array(N * N).fill(Infinity);
  gs[start] = 0;
  const h = (c: number) => Math.hypot(((c / N) | 0) - ti, (c % N) - tj);
  f[start] = h(start);
  while (open.length) {
    let bi = 0;
    for (let k = 1; k < open.length; k++) if (f[open[k]] < f[open[bi]]) bi = k;
    const cur = open.splice(bi, 1)[0];
    if (cur === goal) break;
    closed[cur] = 1;
    const ci = (cur / N) | 0;
    const cj = cur % N;
    for (let di = -1; di <= 1; di++)
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue;
        const a = ci + di;
        const b = cj + dj;
        if (a < 0 || b < 0 || a >= N || b >= N) continue;
        const nb = a * N + b;
        if (g[nb] || closed[nb]) continue;
        if (di && dj && (g[ci * N + b] || g[a * N + cj])) continue;
        const cost = gs[cur] + (di && dj ? 1.414 : 1);
        if (cost < gs[nb]) {
          gs[nb] = cost;
          from[nb] = cur;
          f[nb] = cost + h(nb);
          if (!open.includes(nb)) open.push(nb);
        }
      }
  }
  if (from[goal] === -1 && goal !== start) return [];
  const cells: [number, number][] = [];
  for (let c = goal; c !== -1; c = from[c]) cells.push([toWorld((c / N) | 0), toWorld(c % N)]);
  cells.reverse();
  // string-pull with line of sight
  const out: [number, number][] = [];
  let anchor: [number, number] = [sx, sz];
  for (let k = 1; k < cells.length; k++) {
    if (!los(g, anchor[0], anchor[1], cells[k][0], cells[k][1])) {
      out.push(cells[k - 1]);
      anchor = cells[k - 1];
    }
  }
  out.push(blocked(g, tx, tz) ? cells[cells.length - 1] : [tx, tz]);
  return out;
}
