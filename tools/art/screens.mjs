// Title art, ending art, UI icons and effects.
import { Raster, mix, mulberry32 } from '../png.mjs';
import { P, drawText, textWidth } from './common.mjs';

const INK = P.ink;

export function stars(r, count, seed, w, h, palette = ['#e6f3f7', '#7fe3e0', '#b394e8', '#ffe7b0']) {
  const rand = mulberry32(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rand() * w);
    const y = Math.floor(rand() * h);
    const c = palette[Math.floor(rand() * palette.length)];
    const a = 0.18 + rand() * 0.7;
    r.set(x, y, c, a);
    if (rand() > 0.94) {
      r.set(x + 1, y, c, a * 0.4);
      r.set(x - 1, y, c, a * 0.4);
      r.set(x, y + 1, c, a * 0.4);
      r.set(x, y - 1, c, a * 0.4);
    }
  }
}

export function nebula(r, cx, cy, rad, color, seed, alpha = 0.1) {
  const rand = mulberry32(seed);
  for (let i = 0; i < 900; i++) {
    const a = rand() * Math.PI * 2;
    const d = Math.pow(rand(), 1.6) * rad;
    const x = Math.round(cx + Math.cos(a) * d * 1.6);
    const y = Math.round(cy + Math.sin(a) * d * 0.7);
    r.set(x, y, color, alpha * (0.4 + rand() * 0.6));
  }
}

export function planet(r, cx, cy, radius, seed) {
  const rand = mulberry32(seed);
  // ring behind
  for (let i = 0; i < 2600; i++) {
    const a = rand() * Math.PI * 2;
    const rr = radius * (1.22 + rand() * 0.32);
    const x = Math.round(cx + Math.cos(a) * rr);
    const y = Math.round(cy + Math.sin(a) * rr * 0.32);
    if (y < cy) r.set(x, y, rand() > 0.5 ? '#3f7fa0' : '#245a6e', 0.22 + rand() * 0.3);
  }
  // body
  for (let y = -radius; y <= radius; y++) {
    for (let x = -radius; x <= radius; x++) {
      if (x * x + y * y > radius * radius) continue;
      const nx = x / radius;
      const ny = y / radius;
      const light = Math.max(0, 0.35 - nx * 0.6 - ny * 0.35);
      let c = mix('#0c2334', '#2f6f78', light + 0.12);
      const band = Math.sin(y * 0.21 + Math.sin(x * 0.05) * 1.2);
      c = mix(c, band > 0.55 ? '#3f8a86' : '#123243', 0.35);
      if (nx > 0.55) c = mix(c, '#050c16', 0.55);
      r.set(cx + x, cy + y, c, 1);
    }
  }
  // atmosphere rim
  for (let a = 0; a < Math.PI * 2; a += 0.004) {
    const x = Math.round(cx + Math.cos(a) * (radius + 1));
    const y = Math.round(cy + Math.sin(a) * (radius + 1));
    if (x < cx + radius * 0.4) r.set(x, y, '#7fe3e0', 0.35);
  }
  // ring in front
  for (let i = 0; i < 2200; i++) {
    const a = rand() * Math.PI * 2;
    const rr = radius * (1.22 + rand() * 0.32);
    const x = Math.round(cx + Math.cos(a) * rr);
    const y = Math.round(cy + Math.sin(a) * rr * 0.32);
    if (y >= cy) r.set(x, y, rand() > 0.55 ? '#4fb4c6' : '#c4fffa', 0.12 + rand() * 0.3);
  }
}

export function station(r, cx, cy) {
  // solar truss
  r.rect(cx - 92, cy + 6, 184, 3, '#16283a');
  for (let i = 0; i < 4; i++) {
    const x = cx - 88 + i * 46;
    r.rect(x, cy - 8, 34, 12, '#0f2438');
    r.stroke(x, cy - 8, 34, 12, '#2b4d68', 0.9);
    for (let k = 0; k < 3; k++) r.vline(x + 6 + k * 8, cy - 6, cy + 2, '#1e3d55', 0.9);
    r.hline(x, x + 33, cy - 2, '#0a1a28');
  }
  // outer ring
  for (let a = 0; a < Math.PI * 2; a += 0.0035) {
    const x = Math.round(cx + Math.cos(a) * 78);
    const y = Math.round(cy - 14 + Math.sin(a) * 34);
    r.set(x, y, '#2b4d68', 1);
    r.set(x, y + 1, '#16283a', 0.9);
    if (Math.sin(a * 9) > 0.93) r.set(x, y, '#7fe3e0', 0.8);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    r.line(cx, cy - 14, cx + Math.cos(a) * 78, cy - 14 + Math.sin(a) * 34, '#223c50', 0.9);
  }
  // central tower
  r.rect(cx - 13, cy - 46, 26, 84, '#1b3247');
  r.rect(cx - 10, cy - 44, 20, 78, '#24405a');
  r.rect(cx - 13, cy - 46, 26, 4, '#3a5f7d');
  r.rect(cx - 8, cy - 54, 16, 10, '#1b3247');
  r.rect(cx - 5, cy - 58, 10, 5, '#2d4964');
  // windows
  const rand = mulberry32(99);
  for (let y = cy - 40; y < cy + 26; y += 5) {
    for (let x = cx - 8; x < cx + 8; x += 4) {
      if (rand() > 0.55) r.set(x, y, rand() > 0.7 ? P.amber2 : P.cyan3, 0.5 + rand() * 0.5);
    }
  }
  // antenna
  r.vline(cx, cy - 76, cy - 58, '#2d4964');
  r.set(cx, cy - 77, P.red2);
  r.ring(cx, cy - 77, 3, P.red2, 0.25);
  // docking arms
  r.rect(cx + 20, cy + 2, 18, 6, '#1b3247');
  r.rect(cx - 38, cy + 2, 18, 6, '#1b3247');
  r.set(cx + 38, cy + 4, P.amber2);
  r.set(cx - 38, cy + 4, P.cyan3);
  // bottom module
  r.rect(cx - 8, cy + 36, 16, 12, '#1b3247');
  r.rect(cx - 6, cy + 38, 12, 3, '#2d4964');
  // signal beam
  for (let y = cy - 77; y > 10; y--) {
    const spread = Math.max(1, Math.round((cy - 77 - y) * 0.22));
    for (let x = -spread; x <= spread; x++) {
      if ((y + x) % 3 === 0) r.set(cx + x, y, P.cyan2, 0.05 + 0.04 * Math.sin(y * 0.3));
    }
  }
}

export function makeTitleBackground() {
  const W = 512;
  const H = 288;
  const r = new Raster(W, H);
  for (let y = 0; y < H; y++) {
    r.rect(0, y, W, 1, mix('#04060b', '#0b1826', Math.pow(y / H, 1.3)));
  }
  nebula(r, 120, 70, 90, '#4a3a72', 12, 0.07);
  nebula(r, 400, 40, 110, '#245a6e', 31, 0.08);
  nebula(r, 470, 240, 90, '#2c5a44', 44, 0.05);
  stars(r, 260, 7, W, H);
  planet(r, 470, 236, 86, 21);
  station(r, 350, 196);
  // distant traffic lines
  for (let i = 0; i < 3; i++) {
    const y = 44 + i * 9;
    for (let x = 30 + i * 60; x < 200 + i * 40; x += 2) r.set(x, y, P.cyan2, 0.12);
    r.set(200 + i * 40, y, P.amber2, 0.5);
  }
  // foreground gantry
  r.rect(0, 258, W, 30, '#050a11');
  r.rect(0, 254, W, 4, '#0d1a26');
  for (let x = 0; x < W; x += 34) {
    r.rect(x, 262, 26, 3, '#0a141e');
    r.vline(x + 3, 262, 288, '#070f17');
  }
  for (let x = 8; x < W; x += 74) r.set(x, 255, P.amber1, 0.35);
  // faint deck light glow
  for (let i = 0; i < 3; i++) {
    const gx = 70 + i * 170;
    for (let y = 240; y < 258; y++) {
      r.hline(gx - 18 + (y - 240), gx + 18 - (y - 240), y, P.cyan1, 0.05);
    }
  }
  // vignette
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - W / 2) / (W / 2);
      const dy = Math.abs(y - H / 2) / (H / 2);
      const d = Math.max(dx, dy);
      if (d > 0.62) r.set(x, y, '#02040a', Math.min(0.75, (d - 0.62) * 1.7));
    }
  }
  return r;
}

export function makeEndingBackground() {
  const W = 512;
  const H = 288;
  const r = new Raster(W, H);
  for (let y = 0; y < H; y++) {
    r.rect(0, y, W, 1, mix('#06101a', '#123044', Math.pow(y / H, 1.5)));
  }
  nebula(r, 256, 60, 130, '#4a3a72', 17, 0.08);
  nebula(r, 170, 120, 90, '#245a6e', 23, 0.08);
  stars(r, 180, 4, W, H);
  planet(r, 256, 330, 150, 9);
  // dawn rim
  for (let x = 60; x < 460; x++) {
    const y = Math.round(300 - Math.sqrt(Math.max(0, 22500 - Math.pow(x - 256, 2))) * 0.9);
    if (y < 288) {
      r.set(x, y, P.cyan3, 0.4);
      r.set(x, y + 1, P.cyan2, 0.22);
    }
  }
  station(r, 256, 176);
  // expanding signal rings from station core
  for (let ring = 0; ring < 5; ring++) {
    const rad = 40 + ring * 24;
    for (let a = 0; a < Math.PI * 2; a += 0.012) {
      const x = Math.round(256 + Math.cos(a) * rad);
      const y = Math.round(150 + Math.sin(a) * rad * 0.55);
      if ((ring + Math.floor(a * 8)) % 3 === 0) r.set(x, y, ring % 2 ? P.violet3 : P.cyan2, 0.28 - ring * 0.03);
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    r.set(Math.round(256 + Math.cos(a) * 170), Math.round(150 + Math.sin(a) * 100), P.amber2, 0.18);
  }
  // vignette
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = Math.abs(x - W / 2) / (W / 2);
      const dy = Math.abs(y - H / 2) / (H / 2);
      const d = Math.max(dx, dy);
      if (d > 0.55) r.set(x, y, '#02040a', Math.min(0.7, (d - 0.55) * 1.5));
    }
  }
  return r;
}


// --- EFFECTS -----------------------------------------------------------------
export function makeGlow(size = 128) {
  const r = new Raster(size, size);
  const c = size / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c + 0.5, y - c + 0.5) / c;
      if (d >= 1) continue;
      r.set(x, y, '#ffffff', Math.pow(1 - d, 2.4) * 0.85);
    }
  }
  return r;
}

export function makeVignette() {
  const W = 512;
  const H = 288;
  const r = new Raster(W, H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const nx = Math.abs(x - W / 2) / (W / 2);
      const ny = Math.abs(y - H / 2) / (H / 2);
      const d = Math.max(0, Math.max(nx * 0.92, ny * 1.02) - 0.42);
      if (d > 0) r.set(x, y, '#02040a', Math.min(0.66, d * 1.25));
    }
  }
  return r;
}

export function makeScanlines() {
  const r = new Raster(4, 4);
  r.hline(0, 3, 0, '#000000', 0.16);
  r.hline(0, 3, 2, '#7fe3e0', 0.03);
  return r;
}

export function makeDust(size = 5) {
  const r = new Raster(size, size);
  const c = Math.floor(size / 2);
  r.set(c, c, '#c4fffa', 0.9);
  r.set(c + 1, c, '#7fe3e0', 0.35);
  r.set(c - 1, c, '#7fe3e0', 0.2);
  r.set(c, c + 1, '#4fb4c6', 0.25);
  return r;
}

export function makeSpark() {
  const r = new Raster(5, 5);
  r.set(2, 2, '#ffffff');
  r.set(2, 1, '#c4fffa', 0.9);
  r.set(2, 3, '#c4fffa', 0.9);
  r.set(1, 2, '#c4fffa', 0.9);
  r.set(3, 2, '#c4fffa', 0.9);
  r.set(0, 2, '#4fb4c6', 0.4);
  r.set(4, 2, '#4fb4c6', 0.4);
  r.set(2, 0, '#4fb4c6', 0.4);
  r.set(2, 4, '#4fb4c6', 0.4);
  return r;
}


export function makeShaft() {
  const r = new Raster(28, 104);
  for (let y = 0; y < 104; y++) {
    const t = y / 103;
    const half = 5 + Math.floor(t * 9);
    const a = Math.pow(1 - t, 1.7) * 0.55;
    for (let x = -half; x <= half; x++) {
      const edge = 1 - Math.abs(x) / (half + 1);
      if ((x + y) % 2 === 0 || edge > 0.5) r.set(14 + x, y, '#ffffff', a * (0.35 + edge * 0.65));
    }
  }
  return r;
}

export function makeStatic() {
  const r = new Raster(64, 64);
  const rand = mulberry32(777);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      if (rand() > 0.72) r.set(x, y, rand() > 0.8 ? P.cyan1 : P.grey1, 0.12 + rand() * 0.3);
    }
  }
  return r;
}


// --- ICONS -------------------------------------------------------------------
function iconRecord() {
  const r = new Raster(16, 16);
  r.rect(2, 3, 12, 10, P.cyan0);
  r.stroke(2, 3, 12, 10, P.cyan3);
  r.rect(4, 5, 8, 6, '#0a1a24');
  r.hline(5, 10, 7, P.cyan2);
  r.hline(5, 9, 9, P.cyan2, 0.6);
  for (let i = 0; i < 3; i++) {
    r.set(4 + i * 4, 2, P.cyan3);
    r.set(4 + i * 4, 13, P.cyan3);
  }
  return r;
}

function iconSignal() {
  const r = new Raster(16, 16);
  for (let x = 1; x < 15; x++) {
    const y = Math.round(8 + Math.sin(x * 0.8) * 5);
    r.set(x, y, P.cyan3);
    if (x % 3 === 0) r.set(x, y + 1, P.cyan2, 0.5);
  }
  r.hline(1, 14, 8, P.cyan1, 0.18);
  r.set(15, 8, P.amber2, 0.8);
  return r;
}

function iconKey() {
  const r = new Raster(16, 16);
  r.ring(5, 6, 3, P.amber2);
  r.rect(7, 5, 7, 2, P.amber1);
  r.rect(12, 7, 2, 2, P.amber1);
  r.rect(9, 7, 2, 2, P.amber1);
  r.set(5, 6, P.amber3);
  return r;
}

function iconPower() {
  const r = new Raster(16, 16);
  for (let i = 0; i < 5; i++) r.hline(9 - i, 10 - i, 2 + i, P.amber2);
  r.hline(5, 10, 7, P.amber2);
  for (let i = 0; i < 5; i++) r.hline(7 - i, 8 - i, 8 + i, P.amber1);
  r.set(10, 3, P.amber3);
  return r;
}

function iconWarn() {
  const r = new Raster(16, 16);
  for (let i = 0; i < 7; i++) r.hline(8 - i, 8 + i, 3 + i, P.red2);
  r.rect(7, 6, 2, 3, '#1a0a0c');
  r.rect(7, 10, 2, 1, '#1a0a0c');
  r.hline(2, 14, 13, P.red1, 0.5);
  return r;
}

function iconCheck() {
  const r = new Raster(16, 16);
  const pts = [
    [3, 8],
    [4, 9],
    [5, 10],
    [6, 11],
    [7, 10],
    [8, 9],
    [9, 8],
    [10, 7],
    [11, 6],
    [12, 5],
  ];
  for (const [x, y] of pts) {
    r.set(x, y, P.green3);
    r.set(x, y + 1, P.green1, 0.7);
  }
  return r;
}

function iconHint() {
  const r = new Raster(16, 16);
  r.disc(8, 6, 4, P.amber1);
  r.ellipse(8, 6, 3, 3, P.amber2);
  r.rect(6, 10, 4, 2, P.steel2);
  r.rect(7, 12, 2, 1, P.steel3);
  r.set(7, 5, P.amber3);
  r.set(9, 4, P.amber3, 0.7);
  for (let i = 0; i < 4; i++) r.set(3 + i, 2 + i, P.amber2, 0.5 - i * 0.1);
  return r;
}

function iconStar() {
  const r = new Raster(16, 16);
  r.vline(8, 2, 13, P.amber2);
  r.hline(2, 13, 8, P.amber2);
  r.disc(8, 8, 2, P.amber3);
  r.set(4, 4, P.amber1, 0.8);
  r.set(12, 4, P.amber1, 0.8);
  r.set(4, 12, P.amber1, 0.8);
  r.set(12, 12, P.amber1, 0.8);
  return r;
}

export function makeIcons() {
  return {
    icon_record: iconRecord(),
    icon_signal: iconSignal(),
    icon_key: iconKey(),
    icon_power: iconPower(),
    icon_warn: iconWarn(),
    icon_check: iconCheck(),
    icon_hint: iconHint(),
    icon_star: iconStar(),
  };
}

export function makeFavicon() {
  const r = new Raster(32, 32, '#071019');
  r.ring(16, 16, 12, P.amber1, 0.8);
  r.ring(16, 16, 9, P.amber2, 0.9);
  r.disc(16, 16, 2, P.amber3);
  for (let i = 0; i < 5; i++) {
    const h = Math.round(Math.sin(i * 1.3) * 4);
    r.vline(11 + i * 2, 16 - h, 16 + h, P.cyan3);
  }
  r.set(16, 4, P.cyan2);
  return r;
}


// --- LOGO --------------------------------------------------------------------
const BIG = {
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  0: ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
};

function bigMask(text, scale = 7, spacing = 7) {
  const w = text.length * (5 * scale + spacing) - spacing;
  const h = 7 * scale;
  const m = new Raster(w, h);
  let cx = 0;
  for (const ch of text) {
    const g = BIG[ch];
    if (g) {
      for (let y = 0; y < 7; y++) {
        for (let x = 0; x < 5; x++) {
          if (g[y][x] === '1') m.rect(cx + x * scale, y * scale, scale, scale, '#ffffff');
        }
      }
    }
    cx += 5 * scale + spacing;
  }
  return m;
}

function blitMask(dst, mask, x, y, color, alpha = 1) {
  for (let yy = 0; yy < mask.h; yy++) {
    for (let xx = 0; xx < mask.w; xx++) {
      if (mask.alphaAt(xx, yy) > 120) dst.set(x + xx, y + yy, color, alpha);
    }
  }
}

function beveledMask(mask, top, main, bottom) {
  const out = new Raster(mask.w, mask.h);
  const solid = (x, y) => mask.inside(x, y) && mask.alphaAt(x, y) > 120;
  for (let y = 0; y < mask.h; y++) {
    for (let x = 0; x < mask.w; x++) {
      if (!solid(x, y)) continue;
      let c = main;
      if (!solid(x, y - 1)) c = top;
      else if (!solid(x, y + 1)) c = bottom;
      out.set(x, y, c);
    }
  }
  return out;
}

export function makeLogo() {
  const W = 384;
  const H = 106;
  const r = new Raster(W, H);
  const title = bigMask('SIGNAL', 7, 7);
  const num = bigMask('07', 7, 7);
  const titleX = 18;
  const numX = titleX + title.w + 16;
  const y = 6;

  // halo
  const halo = beveledMask(title, '#c4fffa', '#7fe3e0', '#4fb4c6');
  for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, 2], [-2, 2], [2, -2]]) {
    blitMask(r, halo, titleX + dx, y + dy, '#4fb4c6', 0.1);
  }
  // drop shadow
  blitMask(r, title, titleX + 3, y + 4, '#031018', 0.8);
  blitMask(r, num, numX + 3, y + 4, '#120c04', 0.8);
  // main
  blitMask(r, beveledMask(title, '#e8fffd', '#c4fffa', '#5fc6d8'), titleX, y, '#ffffff', 1);
  blitMask(r, beveledMask(num, '#ffe7b0', '#f2c069', '#a56c2c'), numX, y, '#ffffff', 1);
  // accent slashes
  r.rect(numX - 8, y + 4, 2, 34, '#2f7f96', 0.7);
  r.rect(numX - 8, y + 4, 1, 34, '#7fe3e0', 0.4);
  // rule
  r.hline(20, 238, 60, '#2f7f96', 0.7);
  r.hline(20, 238, 61, '#0a1720', 0.9);
  r.rect(15, 59, 4, 4, '#4fb4c6');
  r.rect(241, 59, 4, 4, '#4fb4c6');
  // subtitle
  const subY = 70;
  const s1 = 'THE';
  const s2 = 'LUMEN';
  const s3 = 'MYSTERY';
  const w1 = textWidth(s1, 2, 3);
  const w2 = textWidth(s2, 2, 3);
  const w3 = textWidth(s3, 2, 3);
  const total = w1 + w2 + w3 + 30;
  let sx = Math.round(W / 2 - total / 2);
  drawText(r, s1, sx, subY, '#7fe3e0', { spacing: 2, scale: 3 });
  sx += w1 + 15;
  drawText(r, s2, sx, subY, '#f2c069', { spacing: 2, scale: 3 });
  sx += w2 + 15;
  drawText(r, s3, sx, subY, '#7fe3e0', { spacing: 2, scale: 3 });
  // pulse line
  for (let i = 0; i < 84; i++) {
    const x = 150 + i;
    const env = Math.sin((i / 84) * Math.PI);
    const yy = Math.round(94 + Math.sin(i * 0.6) * 3 * env);
    r.set(x, yy, '#c4fffa', 0.5 * env + 0.15);
    if (i % 12 === 0 && env > 0.3) r.set(x, yy - 1, '#f2c069', 0.8);
  }
  r.set(149, 94, '#f2c069');
  r.set(234, 94, '#f2c069');
  return r;
}

