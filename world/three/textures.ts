import * as THREE from 'three';

// Hand-drawn (canvas 2D) textures in the same ink-outline style as the character.

export const INK = '#1B1513';
export const RED = '#FF4655';
export const CREAM = '#F4E9D8';
export const YELLOW = '#F5B935';
export const BLUE = '#1FA4DE';
export const PINK = '#F7D5DB';

const DISPLAY = '"Anton", Impact, sans-serif';
const UI = '"Chakra Petch", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

export function makeTex(w: number, h: number, draw: (c: CanvasRenderingContext2D, w: number, h: number) => void) {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const c = cv.getContext('2d')!;
  draw(c, w, h);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
function inkStroke(c: CanvasRenderingContext2D, lw = 6) {
  c.lineWidth = lw;
  c.strokeStyle = INK;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  c.stroke();
}
function sketch(c: CanvasRenderingContext2D, lines: number[][], lw = 3, color = INK) {
  c.strokeStyle = color;
  c.lineWidth = lw;
  c.lineCap = 'round';
  for (const [x1, y1, x2, y2] of lines) {
    c.beginPath();
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
    c.stroke();
  }
}
function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

// ---------------------------------------------------------------- floor
export function floorTex() {
  const t = makeTex(1024, 1024, (c, w, h) => {
    c.fillStyle = '#D29E6C';
    c.fillRect(0, 0, w, h);
    const r = rng(3);
    const rowH = 128;
    for (let y = 0; y < h; y += rowH) {
      let x = -r() * 300;
      while (x < w) {
        const len = 260 + r() * 260;
        c.fillStyle = ['#D6A372', '#CB9564', '#D9A976', '#C99062'][Math.floor(r() * 4)];
        c.fillRect(x, y, len, rowH);
        c.strokeStyle = 'rgba(27,21,19,0.75)';
        c.lineWidth = 4;
        c.strokeRect(x, y, len, rowH);
        sketch(c, [[x + 30, y + 40, x + 90, y + 42], [x + len * 0.5, y + 86, x + len * 0.5 + 70, y + 88]], 2, 'rgba(27,21,19,0.25)');
        x += len;
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 2.6);
  return t;
}

// ---------------------------------------------------------------- walls (subtle sketch texture)
export function wallTex(base: string, accent: string) {
  const t = makeTex(512, 512, (c, w, h) => {
    c.fillStyle = base;
    c.fillRect(0, 0, w, h);
    const r = rng(9);
    for (let i = 0; i < 22; i++) {
      const x = r() * w;
      const y = r() * h;
      sketch(c, [[x, y, x + 14 + r() * 18, y + 4]], 2, accent);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(4, 1.2);
  return t;
}

// ---------------------------------------------------------------- window view: Chennai at golden hour
export function skylineTex() {
  return makeTex(1024, 820, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#7EC8EE');
    g.addColorStop(0.55, '#F9C88A');
    g.addColorStop(1, '#F58E6E');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    // sun
    c.fillStyle = '#FFE9A8';
    c.beginPath();
    c.arc(720, 470, 90, 0, Math.PI * 2);
    c.fill();
    // clouds
    c.fillStyle = '#FFF6E6';
    for (const [x, y, s] of [[180, 160, 1], [620, 120, 0.8], [880, 230, 0.6]]) {
      c.beginPath();
      c.ellipse(x, y, 90 * s, 30 * s, 0, 0, Math.PI * 2);
      c.ellipse(x + 60 * s, y - 20 * s, 60 * s, 34 * s, 0, 0, Math.PI * 2);
      c.fill();
      inkStroke(c, 4);
    }
    // sea line
    c.fillStyle = '#5BB4D8';
    c.fillRect(0, 610, w, 40);
    // buildings
    const r = rng(42);
    let x = 0;
    while (x < w) {
      const bw = 60 + r() * 90;
      const bh = 120 + r() * 260;
      const top = 700 - bh;
      c.fillStyle = ['#F2DCC2', '#E9B98F', '#C9D9E3', '#F3E3D3'][Math.floor(r() * 4)];
      rr(c, x, top, bw, bh + 200, 4);
      c.fill();
      inkStroke(c, 5);
      c.fillStyle = INK;
      for (let wy = top + 18; wy < 690; wy += 34) {
        for (let wx = x + 12; wx < x + bw - 16; wx += 24) {
          if (r() > 0.45) c.fillRect(wx, wy, 10, 14);
        }
      }
      x += bw + 6;
    }
    // gopuram silhouette
    c.fillStyle = '#E7A86A';
    c.beginPath();
    const gx = 360;
    const tiers = [[0, 140], [10, 120], [20, 100], [30, 80], [40, 60]];
    c.moveTo(gx, 700);
    tiers.forEach(([inset], i) => {
      const y = 700 - i * 60;
      c.lineTo(gx + inset, y);
      c.lineTo(gx + inset + 6, y - 60);
    });
    c.lineTo(gx + 70, 380);
    tiers
      .slice()
      .reverse()
      .forEach(([inset], i) => {
        const y = 700 - (4 - i) * 60;
        c.lineTo(gx + 140 - inset - 6, y - 60);
        c.lineTo(gx + 140 - inset, y);
      });
    c.lineTo(gx + 140, 700);
    c.closePath();
    c.fill();
    inkStroke(c, 5);
    c.fillStyle = INK;
    c.fillRect(0, 700, w, 120);
  });
}

// ---------------------------------------------------------------- posters & signs
export function jerseyTex() {
  return makeTex(512, 560, (c, w, h) => {
    c.fillStyle = '#1FA4DE';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#FFFFFF';
    for (let i = 0; i < 12; i++) c.fillRect(i * 48, 0, 20, h);
    c.globalAlpha = 0.2;
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;
    c.beginPath();
    c.moveTo(140, 110);
    c.lineTo(205, 80);
    c.quadraticCurveTo(256, 120, 307, 80);
    c.lineTo(372, 110);
    c.lineTo(420, 200);
    c.lineTo(370, 222);
    c.lineTo(366, 470);
    c.lineTo(146, 470);
    c.lineTo(142, 222);
    c.lineTo(92, 200);
    c.closePath();
    c.fillStyle = RED;
    c.fill();
    inkStroke(c, 8);
    c.fillStyle = '#FFFFFF';
    c.font = `150px ${DISPLAY}`;
    c.textAlign = 'center';
    c.fillText('07', 256, 380);
    c.strokeStyle = INK;
    c.lineWidth = 5;
    c.strokeText('07', 256, 380);
    c.font = `600 36px ${UI}`;
    c.fillStyle = '#FFFFFF';
    c.fillText('KALYAN', 256, 200);
  });
}

export function posterTex(lines: [string, string], bg: string, fg: string, accent: string) {
  return makeTex(600, 400, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.fillStyle = accent;
    c.fillRect(0, 0, w, 40);
    c.fillStyle = fg;
    c.textAlign = 'center';
    c.font = `130px ${DISPLAY}`;
    c.fillText(lines[0], w / 2, 210);
    c.font = `90px ${DISPLAY}`;
    c.fillStyle = accent;
    c.fillText(lines[1], w / 2, 330);
    sketch(c, [[40, 360, 120, 362], [480, 70, 560, 72]], 4, fg);
    c.strokeStyle = INK;
    c.lineWidth = 12;
    c.strokeRect(6, 6, w - 12, h - 12);
  });
}

export function neonTex(text: string, size: number, w: number, h: number, color = RED) {
  return makeTex(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    c.fillStyle = '#1B1F2A';
    rr(c, 8, 8, w - 16, h - 16, 26);
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = INK;
    c.stroke();
    c.font = `${size}px ${DISPLAY}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.shadowColor = color;
    c.shadowBlur = 40;
    c.strokeStyle = color;
    c.lineWidth = 10;
    c.strokeText(text, w / 2, h / 2);
    c.shadowBlur = 12;
    c.strokeStyle = '#FFD6DA';
    c.lineWidth = 4;
    c.strokeText(text, w / 2, h / 2);
  });
}

export function labelTex(text: string, w: number, h: number, size: number, color = INK, font = DISPLAY) {
  return makeTex(w, h, (c) => {
    c.clearRect(0, 0, w, h);
    c.font = `${size}px ${font}`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    c.fillText(text, w / 2, h / 2);
  });
}

// ---------------------------------------------------------------- family portraits
export type Who = 'dad' | 'mum' | 'sister' | 'grandma' | 'grandpa';
const PORTRAIT_BG: Record<Who, string> = { dad: '#9FD3EE', mum: '#F7C6CF', sister: '#BFE6C8', grandma: '#E3D3F4', grandpa: '#F9D79A' };
const NAME: Record<Who, string> = { dad: 'DAD', mum: 'MUM', sister: 'SISTER', grandma: 'GRANDMA', grandpa: 'GRANDPA' };

export function portraitTex(who: Who) {
  return makeTex(400, 470, (c, w) => {
    c.fillStyle = PORTRAIT_BG[who];
    c.fillRect(0, 0, w, 400);
    // doodle sparkles
    sketch(c, [[40, 50, 40, 80], [25, 65, 55, 65], [350, 90, 370, 90], [360, 80, 360, 100]], 4);
    const cx = 200;
    const skin = '#D9A27C';
    const old = who === 'grandma' || who === 'grandpa';
    const female = who === 'mum' || who === 'sister' || who === 'grandma';
    const hair = old ? '#EDEDED' : '#1E1714';
    // long hair behind
    if (female) {
      c.fillStyle = hair;
      c.beginPath();
      if (who === 'sister') {
        c.ellipse(cx, 220, 110, 150, 0, 0, Math.PI * 2);
      } else {
        c.ellipse(cx, 190, 92, 100, 0, 0, Math.PI * 2);
      }
      c.fill();
      inkStroke(c, 6);
    }
    // shoulders
    const shirt: Record<Who, string> = { dad: '#FFFFFF', mum: '#F5B935', sister: '#1FA4DE', grandma: '#C9A7E8', grandpa: '#FFF6E6' };
    c.fillStyle = shirt[who];
    c.beginPath();
    c.moveTo(60, 400);
    c.quadraticCurveTo(70, 300, cx, 292);
    c.quadraticCurveTo(330, 300, 340, 400);
    c.closePath();
    c.fill();
    inkStroke(c, 6);
    if (who === 'mum' || who === 'grandma') {
      // saree drape
      c.fillStyle = who === 'mum' ? RED : '#8E5CC4';
      c.beginPath();
      c.moveTo(250, 300);
      c.quadraticCurveTo(300, 340, 300, 400);
      c.lineTo(250, 400);
      c.quadraticCurveTo(250, 340, 220, 306);
      c.closePath();
      c.fill();
      inkStroke(c, 5);
    }
    // neck + head
    c.fillStyle = '#C08562';
    rr(c, cx - 24, 240, 48, 60, 10);
    c.fill();
    inkStroke(c, 5);
    c.fillStyle = skin;
    c.beginPath();
    c.ellipse(cx, 190, 70, 82, 0, 0, Math.PI * 2);
    c.fill();
    inkStroke(c, 6);
    // ears
    c.fillStyle = '#C08562';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(cx + s * 70, 196, 12, 18, 0, 0, Math.PI * 2);
      c.fill();
      inkStroke(c, 4);
    }
    // hair on top
    c.fillStyle = hair;
    c.beginPath();
    if (who === 'dad') {
      c.moveTo(cx - 72, 180);
      c.quadraticCurveTo(cx - 76, 96, cx, 100);
      c.quadraticCurveTo(cx + 78, 96, cx + 72, 180);
      c.quadraticCurveTo(cx + 40, 130, cx - 72, 180);
    } else if (who === 'grandpa') {
      c.moveTo(cx - 72, 190);
      c.quadraticCurveTo(cx - 70, 140, cx - 40, 130);
      c.lineTo(cx - 30, 150);
      c.moveTo(cx + 72, 190);
      c.quadraticCurveTo(cx + 70, 140, cx + 40, 130);
      c.lineTo(cx + 30, 150);
    } else {
      c.moveTo(cx - 74, 200);
      c.quadraticCurveTo(cx - 80, 100, cx, 102);
      c.quadraticCurveTo(cx + 80, 100, cx + 74, 200);
      c.quadraticCurveTo(cx + 60, 140, cx, 140);
      c.quadraticCurveTo(cx - 60, 140, cx - 74, 200);
    }
    c.fill();
    inkStroke(c, 5);
    if (who === 'mum' || who === 'grandma') {
      c.fillStyle = hair;
      c.beginPath();
      c.arc(cx, 98, 30, 0, Math.PI * 2);
      c.fill();
      inkStroke(c, 5);
      c.fillStyle = '#FFFFFF';
      for (let i = 0; i < 5; i++) {
        c.beginPath();
        c.arc(cx - 30 + i * 15, 76, 7, 0, Math.PI * 2);
        c.fill();
        inkStroke(c, 2);
      }
    }
    if (who === 'sister') {
      c.fillStyle = YELLOW;
      rr(c, cx + 46, 120, 30, 16, 6);
      c.fill();
      inkStroke(c, 3);
    }
    // eyes
    c.fillStyle = INK;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(cx + s * 26, 192, 7, 0, Math.PI * 2);
      c.fill();
    }
    if (who === 'dad' || old) {
      c.lineWidth = 5;
      c.strokeStyle = INK;
      for (const s of [-1, 1]) {
        rr(c, cx + s * 26 - 22, 176, 44, 32, 10);
        c.stroke();
      }
      sketch(c, [[cx - 4, 190, cx + 4, 190]], 5);
    }
    // brows
    sketch(c, [[cx - 42, 166, cx - 14, 160], [cx + 14, 160, cx + 42, 166]], 6, old ? '#9A9A9A' : INK);
    // nose + smile
    sketch(c, [[cx + 4, 196, cx + 10, 222], [cx + 10, 222, cx - 2, 226]], 4);
    c.beginPath();
    c.moveTo(cx - 22, 240);
    c.quadraticCurveTo(cx, 256, cx + 22, 240);
    inkStroke(c, 5);
    if (who === 'dad' || who === 'grandpa') {
      c.fillStyle = old ? '#EDEDED' : '#1E1714';
      c.beginPath();
      c.moveTo(cx - 32, 236);
      c.quadraticCurveTo(cx, 214, cx + 32, 236);
      c.quadraticCurveTo(cx, 228, cx - 32, 236);
      c.fill();
      inkStroke(c, 4);
    }
    // blush
    c.fillStyle = 'rgba(232,144,127,0.5)';
    for (const s of [-1, 1]) {
      c.beginPath();
      c.ellipse(cx + s * 40, 222, 14, 8, 0, 0, Math.PI * 2);
      c.fill();
    }
    if (who === 'mum' || who === 'grandma') {
      c.fillStyle = RED;
      c.beginPath();
      c.arc(cx, 150, 6, 0, Math.PI * 2);
      c.fill();
    }
    // name plate
    c.fillStyle = INK;
    c.fillRect(0, 400, w, 70);
    c.fillStyle = CREAM;
    c.font = `600 40px ${UI}`;
    c.textAlign = 'center';
    c.fillText(NAME[who], cx, 450);
  });
}

export function coupleTex() {
  return makeTex(400, 400, (c, w, h) => {
    c.fillStyle = PINK;
    c.fillRect(0, 0, w, h);
    const heads: [number, string, boolean][] = [[150, '#1E1714', false], [250, '#1E1714', true]];
    for (const [x, hair, girl] of heads) {
      if (girl) {
        c.fillStyle = hair;
        c.beginPath();
        c.ellipse(x, 210, 62, 90, 0, 0, Math.PI * 2);
        c.fill();
        inkStroke(c, 5);
      }
      c.fillStyle = girl ? '#FFFFFF' : '#1FA4DE';
      c.beginPath();
      c.moveTo(x - 70, 400);
      c.quadraticCurveTo(x - 60, 300, x, 296);
      c.quadraticCurveTo(x + 60, 300, x + 70, 400);
      c.fill();
      inkStroke(c, 5);
      c.fillStyle = '#D9A27C';
      c.beginPath();
      c.ellipse(x, 220, 48, 56, 0, 0, Math.PI * 2);
      c.fill();
      inkStroke(c, 5);
      c.fillStyle = hair;
      c.beginPath();
      if (girl) {
        c.moveTo(x - 50, 220);
        c.quadraticCurveTo(x - 50, 154, x, 156);
        c.quadraticCurveTo(x + 50, 154, x + 50, 220);
        c.quadraticCurveTo(x + 30, 180, x - 50, 220);
      } else {
        c.moveTo(x - 50, 210);
        c.quadraticCurveTo(x - 56, 130, x + 10, 128);
        c.quadraticCurveTo(x + 60, 136, x + 50, 200);
        c.quadraticCurveTo(x + 20, 172, x - 50, 210);
      }
      c.fill();
      inkStroke(c, 4);
      c.fillStyle = INK;
      c.beginPath();
      c.arc(x - 16, 222, 5, 0, Math.PI * 2);
      c.arc(x + 16, 222, 5, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.moveTo(x - 14, 248);
      c.quadraticCurveTo(x, 260, x + 14, 248);
      inkStroke(c, 4);
      c.fillStyle = 'rgba(232,144,127,0.6)';
      c.beginPath();
      c.ellipse(x - 28, 240, 10, 6, 0, 0, Math.PI * 2);
      c.ellipse(x + 28, 240, 10, 6, 0, 0, Math.PI * 2);
      c.fill();
      if (!girl) {
        c.lineWidth = 4;
        c.strokeStyle = INK;
        rr(c, x - 34, 208, 28, 22, 5);
        c.stroke();
        rr(c, x + 6, 208, 28, 22, 5);
        c.stroke();
      }
    }
    // tiny hearts
    c.fillStyle = RED;
    for (const [x, y, s] of [[200, 90, 1], [90, 120, 0.6], [320, 110, 0.7]]) {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      c.beginPath();
      c.moveTo(0, 20);
      c.bezierCurveTo(-40, -10, -20, -40, 0, -18);
      c.bezierCurveTo(20, -40, 40, -10, 0, 20);
      c.fill();
      inkStroke(c, 4 / s);
      c.restore();
    }
  });
}

// ---------------------------------------------------------------- chill zone
export function movieTex() {
  return makeTex(400, 580, (c, w, h) => {
    c.fillStyle = '#2B1E4C';
    c.fillRect(0, 0, w, h);
    c.fillStyle = YELLOW;
    c.beginPath();
    c.arc(200, 220, 110, 0, Math.PI * 2);
    c.fill();
    inkStroke(c, 6);
    c.fillStyle = '#1A1230';
    c.beginPath();
    c.moveTo(0, 400);
    c.lineTo(110, 290);
    c.lineTo(190, 360);
    c.lineTo(270, 270);
    c.lineTo(400, 380);
    c.lineTo(400, 580);
    c.lineTo(0, 580);
    c.fill();
    c.fillStyle = CREAM;
    c.textAlign = 'center';
    c.font = `92px ${DISPLAY}`;
    c.fillText('MOVIE', 200, 480);
    c.fillStyle = RED;
    c.font = `56px ${DISPLAY}`;
    c.fillText('NIGHT', 200, 545);
    c.fillStyle = INK;
    for (let i = 0; i < 12; i++) c.fillRect(10 + i * 33, 10, 18, 18);
    c.strokeStyle = INK;
    c.lineWidth = 14;
    c.strokeRect(7, 7, w - 14, h - 14);
  });
}

export function nowPlayingTex() {
  return makeTex(512, 180, (c, w, h) => {
    c.fillStyle = '#0B0F14';
    c.fillRect(0, 0, w, h);
    c.fillStyle = RED;
    c.font = `600 30px ${MONO}`;
    c.fillText('▶ NOW PLAYING', 24, 52);
    c.fillStyle = CREAM;
    c.font = `700 56px ${UI}`;
    c.fillText('THE WEEKND', 24, 124);
    c.strokeStyle = INK;
    c.lineWidth = 10;
    c.strokeRect(5, 5, w - 10, h - 10);
  });
}

// ---------------------------------------------------------------- ideas corkboard
export function corkTex() {
  return makeTex(1024, 700, (c, w, h) => {
    c.fillStyle = '#C49364';
    c.fillRect(0, 0, w, h);
    const r = rng(5);
    for (let i = 0; i < 900; i++) {
      c.fillStyle = r() > 0.5 ? '#A97B4F' : '#D9AB7C';
      c.fillRect(r() * w, r() * h, 3, 3);
    }
    const notes: [number, number, string, string, string, number][] = [
      [150, 150, '#FFE07A', 'IDEA', '💡', -5],
      [430, 140, '#FF9FB2', 'PLAN', 'spec it', 3],
      [720, 160, '#8ED8F8', 'BUILD', 'v0.1', -2],
      [740, 450, '#FFFFFF', 'SHIP', '🚀', 4],
      [440, 470, '#A7F3D0', 'LEARN', 'iterate', -3],
      [160, 450, '#FFE07A', 'REPEAT', '↺', 2],
    ];
    // strings
    c.strokeStyle = RED;
    c.lineWidth = 5;
    c.beginPath();
    const pts = [0, 1, 2, 3, 4, 5, 0].map((i) => notes[i]);
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y - 70) : c.moveTo(x, y - 70)));
    c.stroke();
    for (const [x, y, col, a, b, rot] of notes) {
      c.save();
      c.translate(x, y);
      c.rotate((rot * Math.PI) / 180);
      c.fillStyle = 'rgba(0,0,0,0.18)';
      c.fillRect(-92, -82, 190, 176);
      c.fillStyle = col;
      c.fillRect(-100, -90, 190, 176);
      c.strokeStyle = INK;
      c.lineWidth = 5;
      c.strokeRect(-100, -90, 190, 176);
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.font = `64px ${DISPLAY}`;
      c.fillText(a, -5, 10);
      c.font = `600 34px ${UI}`;
      c.fillText(b, -5, 60);
      c.fillStyle = RED;
      c.beginPath();
      c.arc(-5, -70, 12, 0, Math.PI * 2);
      c.fill();
      inkStroke(c, 3);
      c.restore();
    }
    c.save();
    c.translate(420, 640);
    c.rotate(-0.02);
    c.fillStyle = CREAM;
    c.fillRect(-180, -30, 400, 56);
    c.fillStyle = INK;
    c.font = `500 28px ${MONO}`;
    c.textAlign = 'left';
    c.fillText('next: bharat-voice v2??', -160, 6);
    c.restore();
    c.strokeStyle = INK;
    c.lineWidth = 16;
    c.strokeRect(8, 8, w - 16, h - 16);
  });
}

export function certTex() {
  return makeTex(300, 260, (c, w, h) => {
    c.fillStyle = CREAM;
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#1E2D40';
    c.fillRect(20, 20, w - 40, h - 40);
    c.textAlign = 'center';
    c.fillStyle = RED;
    c.font = `72px ${DISPLAY}`;
    c.fillText('CTF', w / 2, 120);
    c.fillStyle = CREAM;
    c.font = `700 32px ${UI}`;
    c.fillText('FINALIST', w / 2, 170);
    c.font = `500 22px ${MONO}`;
    c.fillText('2025', w / 2, 210);
    c.strokeStyle = INK;
    c.lineWidth = 10;
    c.strokeRect(5, 5, w - 10, h - 10);
  });
}

export function footballTex() {
  return makeTex(512, 256, (c, w, h) => {
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, w, h);
    c.fillStyle = INK;
    const spots = [[64, 64], [192, 64], [320, 64], [448, 64], [0, 180], [128, 180], [256, 180], [384, 180], [512, 180]];
    for (const [x, y] of spots) {
      c.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * 34, y + Math.sin(a) * 28);
      }
      c.closePath();
      c.fill();
    }
    c.fillRect(0, 0, w, 10);
    c.fillRect(0, h - 10, w, 10);
  });
}

export function rugTex() {
  return makeTex(512, 512, (c, w, h) => {
    c.fillStyle = YELLOW;
    c.beginPath();
    c.arc(w / 2, h / 2, 250, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#FBE7B5';
    c.beginPath();
    c.arc(w / 2, h / 2, 200, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = RED;
    c.lineWidth = 10;
    c.setLineDash([30, 20]);
    c.beginPath();
    c.arc(w / 2, h / 2, 225, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = INK;
    c.lineWidth = 8;
    c.beginPath();
    c.arc(w / 2, h / 2, 250, 0, Math.PI * 2);
    c.stroke();
    sketch(c, [[200, 220, 260, 224], [280, 300, 330, 296], [220, 330, 250, 334]], 4, 'rgba(27,21,19,0.3)');
  });
}

export function shadowTex() {
  return makeTex(256, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(27,21,19,0.45)');
    g.addColorStop(1, 'rgba(27,21,19,0)');
    c.fillStyle = g;
    c.save();
    c.scale(1, 0.5);
    c.fillRect(0, 0, w, h * 2);
    c.restore();
  });
}

// ---------------------------------------------------------------- monitor screen (redrawn every frame)
const CODE = [
  [0, 'public final class', 'PolicyEngine', '{'],
  [1, 'private final', 'ExecutorService', 'pool;'],
  [1, '@Transactional', '', ''],
  [1, 'public Result', 'enforce(Device d)', '{'],
  [2, 'var policy =', 'cache.get(d.id());', ''],
  [2, 'if (policy == null)', 'return Result.skip();', ''],
  [2, 'return pool.submit(', '() -> apply(d, policy));', ''],
  [1, '}', '', ''],
  [0, '}', '', ''],
  [0, '', '', ''],
  [0, '@app.post(', '"/webhook")', ''],
  [0, 'async def', 'voice(req):', ''],
  [1, 'audio = await', 'fetch_media(req)', ''],
  [1, 'return await', 'reply(audio)', ''],
] as const;

export function drawScreen(c: CanvasRenderingContext2D, w: number, h: number, t: number, live: boolean) {
  c.fillStyle = '#0B1220';
  c.fillRect(0, 0, w, h);
  c.fillStyle = '#121B2C';
  c.fillRect(0, 0, w, 44);
  for (const [i, col] of ['#FF5F57', '#FEBC2E', '#28C840'].entries()) {
    c.fillStyle = col;
    c.beginPath();
    c.arc(26 + i * 26, 22, 8, 0, Math.PI * 2);
    c.fill();
  }
  c.fillStyle = '#8B97A5';
  c.font = `500 20px ${MONO}`;
  c.fillText('PolicyEngine.java — 0bit', 120, 29);
  const lineH = 34;
  const scroll = (t * 26) % (CODE.length * lineH);
  c.save();
  c.beginPath();
  c.rect(0, 44, w, h - 100);
  c.clip();
  for (let rep = 0; rep < 3; rep++) {
    CODE.forEach(([ind, a, b, d], i) => {
      const y = 84 + (rep * CODE.length + i) * lineH - scroll;
      if (y < 30 || y > h) return;
      c.fillStyle = '#4A5568';
      c.font = `500 20px ${MONO}`;
      c.fillText(String(i + 1).padStart(2, ' '), 18, y);
      let x = 70 + (ind as number) * 34;
      c.font = `500 24px ${MONO}`;
      c.fillStyle = '#FF7A85';
      c.fillText(a, x, y);
      x += c.measureText(a + ' ').width;
      c.fillStyle = '#7DD3FC';
      c.fillText(b, x, y);
      x += c.measureText(b + ' ').width;
      c.fillStyle = '#ECE8E1';
      c.fillText(d, x, y);
    });
  }
  c.restore();
  // prompt bar
  c.fillStyle = '#05080F';
  c.fillRect(0, h - 56, w, 56);
  c.fillStyle = RED;
  c.font = `600 24px ${MONO}`;
  c.fillText('kalyan@0bit:~$ ./login', 20, h - 20);
  if (Math.floor(t * 2) % 2 === 0) c.fillRect(352, h - 40, 14, 26);
  if (live) {
    const a = 0.65 + Math.sin(t * 5) * 0.35;
    c.globalAlpha = a;
    c.fillStyle = RED;
    rr(c, w / 2 - 190, h / 2 - 50, 380, 90, 10);
    c.fill();
    c.globalAlpha = 1;
    c.fillStyle = '#FFFFFF';
    c.font = `64px ${DISPLAY}`;
    c.textAlign = 'center';
    c.fillText('CLICK TO LOG IN', w / 2, h / 2 + 18);
    c.textAlign = 'left';
  }
}
