// Cuts Kalyan's character sheet into transparent cut-outs at runtime:
// removes the cream paper background (with a soft matte edge) and drops
// the doodled sparkles by keeping only the largest connected shape.

export const SHEET_URL = '/kalyan-sheet.webp';

type Rect = { x: number; y: number; w: number; h: number };
export const FULL_BODY: Rect = { x: 118, y: 36, w: 356, h: 850 };
export const BUST: Rect = { x: 540, y: 26, w: 660, h: 870 };

export type CutOut = {
  canvas: HTMLCanvasElement;
  url: string;
  w: number;
  h: number;
  feetY: number;
  headY: number;
  // rig for the walk cycle (pixels): where the legs are cut off and split
  hipY: number;
  splitX: number;
  hipL: number; // left leg pivot x
  hipR: number; // right leg pivot x
};

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

function cut(img: HTMLImageElement, r: Rect): CutOut {
  const cv = document.createElement('canvas');
  cv.width = r.w;
  cv.height = r.h;
  const c = cv.getContext('2d', { willReadFrequently: true })!;
  c.drawImage(img, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
  const id = c.getImageData(0, 0, r.w, r.h);
  const d = id.data;
  const W = r.w;
  const H = r.h;
  const n = W * H;

  // paper colour = median-ish of the corners
  const sample = (x: number, y: number) => {
    const i = (y * W + x) * 4;
    return [d[i], d[i + 1], d[i + 2]];
  };
  const cs = [sample(2, 2), sample(W - 3, 2), sample(2, H - 3), sample(W - 3, H - 3)];
  const bg = [0, 1, 2].map((k) => cs.map((s) => s[k]).sort((a, b) => a - b)[1]);

  const dist = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    const dr = d[o] - bg[0];
    const dg = d[o + 1] - bg[1];
    const db = d[o + 2] - bg[2];
    dist[i] = Math.sqrt(dr * dr + dg * dg + db * db);
  }
  const TOL = 34;
  const SOFT = 80;

  // 1) paper-coloured regions: flood from borders + any large enclosed patch
  const removed = new Uint8Array(n);
  const seen = new Uint8Array(n);
  const stack: number[] = [];
  const comp: number[] = [];
  for (let s = 0; s < n; s++) {
    if (seen[s] || dist[s] >= TOL) continue;
    comp.length = 0;
    let touchesEdge = false;
    stack.push(s);
    seen[s] = 1;
    while (stack.length) {
      const p = stack.pop()!;
      comp.push(p);
      const x = p % W;
      const y = (p / W) | 0;
      if (x === 0 || y === 0 || x === W - 1 || y === H - 1) touchesEdge = true;
      const nb = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];
      for (const q of nb) {
        if (q >= 0 && !seen[q] && dist[q] < TOL) {
          seen[q] = 1;
          stack.push(q);
        }
      }
    }
    if (touchesEdge || comp.length > 350) for (const p of comp) removed[p] = 1;
  }

  // 2) keep only the largest solid shape (drops sparkles / stars / dots)
  const label = new Int32Array(n).fill(-1);
  let bestLabel = -1;
  let bestSize = 0;
  let lab = 0;
  for (let s = 0; s < n; s++) {
    if (removed[s] || label[s] !== -1) continue;
    let size = 0;
    stack.push(s);
    label[s] = lab;
    while (stack.length) {
      const p = stack.pop()!;
      size++;
      const x = p % W;
      const y = (p / W) | 0;
      const nb = [x > 0 ? p - 1 : -1, x < W - 1 ? p + 1 : -1, y > 0 ? p - W : -1, y < H - 1 ? p + W : -1];
      for (const q of nb) {
        if (q >= 0 && !removed[q] && label[q] === -1) {
          label[q] = lab;
          stack.push(q);
        }
      }
    }
    if (size > bestSize) {
      bestSize = size;
      bestLabel = lab;
    }
    lab++;
  }

  let minY = H;
  let maxY = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 4;
    if (label[i] !== bestLabel) {
      d[o + 3] = 0;
      continue;
    }
    const y = (i / W) | 0;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
    // soft matte on pixels that border the removed paper
    const x = i % W;
    const edge =
      (x > 0 && label[i - 1] !== bestLabel) ||
      (x < W - 1 && label[i + 1] !== bestLabel) ||
      (y > 0 && label[i - W] !== bestLabel) ||
      (y < H - 1 && label[i + W] !== bestLabel);
    if (edge && dist[i] < SOFT) {
      const a = Math.max(0, Math.min(1, (dist[i] - TOL) / (SOFT - TOL)));
      d[o + 3] = Math.round(255 * a);
      // pull the colour away from the paper so the edge doesn't glow
      if (a > 0) for (let k = 0; k < 3; k++) d[o + k] = Math.max(0, Math.min(255, Math.round((d[o + k] - bg[k] * (1 - a)) / a)));
    }
  }
  c.putImageData(id, 0, 0);

  // --- leg rig: cut just below the hands, split down the gap between the legs
  const op = (x: number, y: number) => d[(y * W + x) * 4 + 3] > 40;
  const body = maxY - minY;
  const hipY = Math.round(minY + body * 0.645);
  const rowExtent = (y: number) => {
    let a = -1;
    let b = -1;
    for (let x = 0; x < W; x++)
      if (op(x, y)) {
        if (a < 0) a = x;
        b = x;
      }
    return [a, b];
  };
  // find the widest transparent run between the legs a bit above the knees/boots
  let splitX = W / 2;
  let bestRun = 0;
  for (let y = Math.round(hipY + body * 0.12); y < Math.round(hipY + body * 0.28); y += 3) {
    const [a, b] = rowExtent(y);
    if (a < 0) continue;
    let runStart = -1;
    for (let x = a; x <= b; x++) {
      if (!op(x, y)) {
        if (runStart < 0) runStart = x;
      } else if (runStart >= 0) {
        if (x - runStart > bestRun) {
          bestRun = x - runStart;
          splitX = (runStart + x) / 2;
        }
        runStart = -1;
      }
    }
  }
  const [ha, hb] = rowExtent(hipY);
  const hipL = ha >= 0 ? (ha + splitX) / 2 : splitX - 30;
  const hipR = hb >= 0 ? (splitX + hb) / 2 : splitX + 30;
  return { canvas: cv, url: cv.toDataURL('image/png'), w: W, h: H, feetY: maxY, headY: minY, hipY, splitX, hipL, hipR };
}

let cache: Promise<{ full: CutOut; bust: CutOut }> | null = null;
export function loadCharacter() {
  if (!cache) {
    cache = loadImage(SHEET_URL).then((img) => ({ full: cut(img, FULL_BODY), bust: cut(img, BUST) }));
  }
  return cache;
}
