// Shared art helpers + station room renderer.
import { Raster, rgb, mix, mulberry32 } from '../png.mjs';
import { PALETTE } from '../../src/core/palette.js';
import { ROOM_DECOR } from '../../src/data/world.js';

export const P = PALETTE;
export const T = 16;

export const THEMES = {
  atrium: {
    floorA: '#1d3146',
    floorB: '#182a3d',
    seam: '#0c1723',
    tileHi: '#2b4761',
    wall: '#1d3147',
    wallHi: '#2b4862',
    wallLo: '#0f1b2a',
    rib: '#14243a',
    trim: '#f2c069',
    trimDim: '#7a5a2b',
    glass: '#0a1728',
    light: '#c4fffa',
  },
  signal: {
    floorA: '#172c41',
    floorB: '#142638',
    seam: '#08131f',
    tileHi: '#24465f',
    wall: '#183046',
    wallHi: '#274a62',
    wallLo: '#0a1725',
    rib: '#102639',
    trim: '#4fb4c6',
    trimDim: '#245a6e',
    glass: '#071624',
    light: '#7fe3e0',
  },
  corridor: {
    floorA: '#192530',
    floorB: '#15202b',
    seam: '#090f17',
    tileHi: '#283846',
    wall: '#192534',
    wallHi: '#27384c',
    wallLo: '#0b131d',
    rib: '#111c28',
    trim: '#c98b3f',
    trimDim: '#5d3f1e',
    glass: '#070f19',
    light: '#c4fffa',
  },
  bio: {
    floorA: '#183031',
    floorB: '#152a2b',
    seam: '#081718',
    tileHi: '#264a45',
    wall: '#1a3335',
    wallHi: '#2a4c47',
    wallLo: '#0b1a1b',
    rib: '#11282a',
    trim: '#6fb96f',
    trimDim: '#2c5a44',
    glass: '#07161a',
    light: '#d8ffc8',
  },
  archive: {
    floorA: '#2a2420',
    floorB: '#251f1b',
    seam: '#120f0d',
    tileHi: '#443830',
    wall: '#2a2420',
    wallHi: '#40372f',
    wallLo: '#171310',
    rib: '#221c18',
    trim: '#f2c069',
    trimDim: '#6d5330',
    glass: '#100e14',
    light: '#ffe7b0',
  },
  core: {
    floorA: '#1e2034',
    floorB: '#1a1b2c',
    seam: '#0b0c16',
    tileHi: '#33344f',
    wall: '#1c1d33',
    wallHi: '#2f3052',
    wallLo: '#0c0d18',
    rib: '#161729',
    trim: '#b394e8',
    trimDim: '#4a3a72',
    glass: '#0a0714',
    light: '#e2d2ff',
  },
};

// 3x5 uppercase pixel font used for baked labels and signage.
const GLYPHS = {
  A: ['010', '101', '111', '101', '101'],
  B: ['110', '101', '110', '101', '110'],
  C: ['011', '100', '100', '100', '011'],
  D: ['110', '101', '101', '101', '110'],
  E: ['111', '100', '110', '100', '111'],
  F: ['111', '100', '110', '100', '100'],
  G: ['011', '100', '101', '101', '011'],
  H: ['101', '101', '111', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  J: ['001', '001', '001', '101', '010'],
  K: ['101', '101', '110', '101', '101'],
  L: ['100', '100', '100', '100', '111'],
  M: ['101', '111', '111', '101', '101'],
  N: ['101', '111', '111', '111', '101'],
  O: ['010', '101', '101', '101', '010'],
  P: ['110', '101', '110', '100', '100'],
  Q: ['010', '101', '101', '111', '011'],
  R: ['110', '101', '110', '101', '101'],
  S: ['011', '100', '010', '001', '110'],
  T: ['111', '010', '010', '010', '010'],
  U: ['101', '101', '101', '101', '011'],
  V: ['101', '101', '101', '101', '010'],
  W: ['101', '101', '111', '111', '101'],
  X: ['101', '101', '010', '101', '101'],
  Y: ['101', '101', '010', '010', '010'],
  Z: ['111', '001', '010', '100', '111'],
  0: ['111', '101', '101', '101', '111'],
  1: ['010', '110', '010', '010', '111'],
  2: ['111', '001', '111', '100', '111'],
  3: ['111', '001', '011', '001', '111'],
  4: ['101', '101', '111', '001', '001'],
  5: ['111', '100', '111', '001', '111'],
  6: ['111', '100', '111', '101', '111'],
  7: ['111', '001', '010', '010', '010'],
  8: ['111', '101', '111', '101', '111'],
  9: ['111', '101', '111', '001', '111'],
  '-': ['000', '000', '111', '000', '000'],
  '.': ['000', '000', '000', '000', '010'],
  ':': ['000', '010', '000', '010', '000'],
  '/': ['001', '001', '010', '100', '100'],
  '+': ['000', '010', '111', '010', '000'],
  ' ': ['000', '000', '000', '000', '000'],
  '!': ['010', '010', '010', '000', '010'],
};

export function drawText(r, text, x, y, color, { spacing = 1, scale = 1, alpha = 1 } = {}) {
  let cx = x;
  for (const raw of String(text).toUpperCase()) {
    const g = GLYPHS[raw];
    if (!g) {
      cx += (3 + spacing) * scale;
      continue;
    }
    for (let gy = 0; gy < 5; gy++) {
      for (let gx = 0; gx < 3; gx++) {
        if (g[gy][gx] === '1') {
          r.rect(cx + gx * scale, y + gy * scale, scale, scale, color, alpha);
        }
      }
    }
    cx += (3 + spacing) * scale;
  }
  return cx - x;
}

export function textWidth(text, spacing = 1, scale = 1) {
  return String(text).length * (3 + spacing) * scale - spacing * scale;
}

export function hash2(x, y, seed = 1) {
  let h = (x * 374761393 + y * 668265263 + seed * 2246822519) >>> 0;
  h = (h ^ (h >>> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return (h >>> 0) / 4294967296;
}

function drawFloorTile(r, tx, ty, ch, theme, seed) {
  const x = tx * T;
  const y = ty * T;
  const alt = (tx * 7 + ty * 3) % 5 === 0;

  if (ch === ':') {
    r.rect(x, y, T, T, '#0a121b');
    r.rect(x + 1, y + 1, T - 2, T - 2, '#0d1822');
    for (let i = 0; i < 4; i++) {
      const sy = y + 2 + i * 4;
      r.rect(x + 2, sy, T - 4, 2, '#1b2a37');
      r.hline(x + 2, x + T - 3, sy, '#233646');
      r.hline(x + 2, x + T - 3, sy + 2, '#070d14');
    }
    r.stroke(x, y, T, T, '#060b11');
    return;
  }

  if (ch === 'h') {
    r.rect(x, y, T, T, '#0d1118');
    for (let yy = 0; yy < T; yy++) {
      for (let xx = 0; xx < T; xx++) {
        if ((xx + yy) % 12 < 5) r.set(x + xx, y + yy, '#c98b3f', 0.85);
        else if ((xx + yy) % 12 < 7) r.set(x + xx, y + yy, '#3a2a14');
      }
    }
    r.rect(x, y, T, 1, '#080b10');
    r.rect(x, y + T - 1, T, 1, '#080b10');
    // worn paint
    for (let i = 0; i < 7; i++) {
      const hx = Math.floor(hash2(tx, ty, i + seed) * T);
      const hy = Math.floor(hash2(ty, tx, i + 21) * T);
      r.set(x + hx, y + hy, '#1a1a1a', 0.7);
    }
    return;
  }

  const base = alt ? mix(theme.floorA, theme.floorB, 0.65) : theme.floorA;
  r.rect(x, y, T, T, base);
  // inner panel bevel
  r.hline(x + 1, x + T - 2, y + 1, mix(base, theme.tileHi, 0.5), 0.55);
  r.vline(x + 1, y + 1, y + T - 2, mix(base, theme.tileHi, 0.35), 0.5);
  r.hline(x + 1, x + T - 2, y + T - 2, mix(base, theme.seam, 0.6), 0.8);
  r.vline(x + T - 2, y + 1, y + T - 2, mix(base, theme.seam, 0.6), 0.8);
  r.hline(x, x + T - 1, y + T - 1, theme.seam);
  r.vline(x + T - 1, y, y + T - 1, theme.seam);

  if (ch === ',') {
    r.rect(x + 4, y + 4, T - 8, T - 8, mix(base, theme.tileHi, 0.28), 0.5);
    r.stroke(x + 4, y + 4, T - 8, T - 8, mix(base, theme.seam, 0.5), 0.8);
    r.set(x + 8, y + 8, mix(base, theme.tileHi, 0.9), 0.5);
  }

  // corner rivets
  const rivet = mix(base, theme.seam, 0.7);
  r.set(x + 2, y + 2, rivet, 0.9);
  r.set(x + T - 3, y + 2, rivet, 0.9);
  r.set(x + 2, y + T - 3, rivet, 0.9);
  r.set(x + T - 3, y + T - 3, rivet, 0.9);

  // grime speckles, deterministic per tile
  const n = Math.floor(hash2(tx, ty, seed) * 4);
  for (let i = 0; i < n; i++) {
    const gx = Math.floor(hash2(tx + i, ty, seed + 5) * (T - 4)) + 2;
    const gy = Math.floor(hash2(tx, ty + i, seed + 9) * (T - 4)) + 2;
    r.set(x + gx, y + gy, theme.seam, 0.35);
  }
}

function drawWindowTile(r, tx, ty, theme, seed) {
  const x = tx * T;
  const y = ty * T;
  r.rect(x, y, T, T, theme.glass);
  // deep space gradient
  for (let yy = 0; yy < T; yy++) {
    r.rect(x, y + yy, T, 1, mix('#050912', '#0d1e30', yy / (T - 1)), 0.9);
  }
  // stars
  for (let i = 0; i < 5; i++) {
    const sx = x + 2 + Math.floor(hash2(tx, ty, i + seed) * (T - 4));
    const sy = y + 2 + Math.floor(hash2(ty, tx, i + seed + 13) * (T - 4));
    const bright = hash2(tx + i, ty, seed + 3) > 0.72;
    r.set(sx, sy, bright ? '#e6f3f7' : '#7fe3e0', bright ? 0.95 : 0.55);
  }
  // glass reflection streaks
  r.line(x + 3, y + T - 3, x + T - 5, y + 3, '#c4fffa', 0.1);
  r.line(x + 6, y + T - 2, x + T - 3, y + 4, '#c4fffa', 0.06);
  // steel frame
  r.stroke(x, y, T, T, '#22374e');
  r.rect(x, y, T, 2, '#2d4964');
  r.rect(x, y + T - 3, T, 3, '#1a2b3d');
  r.hline(x, x + T - 1, y + T - 1, '#0a121b');
  r.hline(x + 1, x + T - 2, y + 2, '#3a5f7d', 0.8);
  r.vline(x + 1, y + 2, y + T - 4, '#3a5f7d', 0.35);
}

function drawWallTile(r, tx, ty, theme, floorBelow, seed, isTop) {
  const x = tx * T;
  const y = ty * T;
  const panel = mix(theme.wall, theme.wallLo, isTop ? 0.25 : 0.05);
  r.rect(x, y, T, T, panel);
  // vertical ribs every 8px
  r.vline(x + 7, y, y + T - 1, theme.rib, 0.9);
  r.vline(x + 8, y, y + T - 1, theme.wallHi, 0.25);
  r.hline(x, x + T - 1, y, theme.wallHi, 0.5);
  r.hline(x, x + T - 1, y + 8, theme.rib, 0.35);
  // rivets
  r.set(x + 2, y + 3, mix(theme.wallHi, '#ffffff', 0.2), 0.5);
  r.set(x + 2, y + 11, mix(theme.wallHi, '#ffffff', 0.2), 0.35);
  r.set(x + 13, y + 3, theme.wallLo, 0.8);
  r.set(x + 13, y + 11, theme.wallLo, 0.8);

  if (floorBelow) {
    // front face of the wall + baseboard
    r.rect(x, y + 10, T, 6, mix(panel, theme.wallLo, 0.55));
    r.rect(x, y + 11, T, 2, mix(panel, theme.wallHi, 0.28));
    r.hline(x, x + T - 1, y + 14, theme.trimDim, 0.85);
    r.hline(x, x + T - 1, y + 15, '#05070d');
    r.hline(x, x + T - 1, y + 10, theme.wallHi, 0.25);
  }
  const rust = hash2(tx, ty, seed + 77);
  if (rust > 0.88) {
    r.dither(x + 3, y + 4, 5, 3, theme.trimDim, 0.25, 2, tx);
  }
}

export function baseTheme(theme) {
  return THEMES[theme] || THEMES.corridor;
}

function drawDecor(r, d, theme, key) {
  const X = (v) => Math.round(v * T);
  const accent = d.color ? P[d.color] || d.color : theme.trim;
  const alpha = d.alpha ?? 0.4;
  if (d.type === 'path') {
    const x1 = X(d.x1);
    const y1 = X(d.y1);
    const x2 = X(d.x2);
    if (y1 === X(d.y2)) {
      for (let x = x1; x < x2; x += 10) {
        r.rect(x, y1 - 1, 6, 3, accent, alpha);
        r.rect(x, y1, 6, 1, mix(accent, '#ffffff', 0.5), alpha * 0.6);
      }
    } else {
      for (let y = y1; y < X(d.y2); y += 10) r.rect(x1 - 1, y, 3, 6, accent, alpha);
    }
    return;
  }
  if (d.type === 'ring') {
    const cx = X(d.x);
    const cy = X(d.y);
    const radius = d.r * T;
    for (let a = 0; a < Math.PI * 2; a += 0.03) {
      const x = Math.round(cx + Math.cos(a) * radius);
      const y = Math.round(cy + Math.sin(a) * radius);
      r.set(x, y, accent, alpha);
      if (Math.sin(a * 7) > 0.9) r.set(x + 1, y, accent, alpha * 0.5);
    }
    return;
  }
  if (d.type === 'stain') {
    const cx = X(d.x);
    const cy = X(d.y);
    const rad = d.r * T;
    const rand = mulberry32(key.length * 31 + cx + cy);
    for (let i = 0; i < 90; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * rad;
      const x = Math.round(cx + Math.cos(a) * dist);
      const y = Math.round(cy + Math.sin(a) * dist * 0.62);
      r.set(x, y, P[d.color] || d.color || theme.seam, 0.11 + rand() * 0.18);
    }
    return;
  }
  if (d.type === 'scuff') {
    const rand = mulberry32(d.seed * 97 + 13);
    for (let i = 0; i < d.n; i++) {
      const x = X(d.x) + Math.floor(rand() * 90) - 20;
      const y = X(d.y) + Math.floor(rand() * 70) - 20;
      const len = 2 + Math.floor(rand() * 6);
      const ang = rand() > 0.5;
      r.hline(x, x + (ang ? len : 2), y, theme.seam, 0.22);
      if (rand() > 0.6) r.set(x + 1, y + 1, theme.tileHi, 0.18);
    }
    return;
  }
  if (d.type === 'cable') {
    const x1 = X(d.x1);
    const x2 = X(d.x2);
    const y = X(d.y1);
    const rand = mulberry32(d.seed * 53);
    const sag = 2 + Math.floor(rand() * 4);
    for (let x = x1; x <= x2; x++) {
      const tt = (x - x1) / Math.max(1, x2 - x1);
      const yy = Math.round(y + Math.sin(tt * Math.PI) * sag);
      r.set(x, yy + 1, '#04070c', 0.5);
      r.set(x, yy, '#1d2836', 0.9);
      r.set(x, yy - 1, '#2d4964', 0.35);
      if ((x - x1) % 26 === 0) {
        r.rect(x, yy - 2, 3, 5, '#3a5f7d', 0.75);
        r.rect(x, yy - 2, 3, 1, '#4e7893', 0.8);
      }
    }
    return;
  }
  if (d.type === 'warning') {
    const x = X(d.x);
    const y = X(d.y);
    for (let i = 0; i < 9; i++) r.hline(x + i, x + 18 - i, y + i, '#f2c069', 0.55);
    r.rect(x + 8, y + 3, 2, 4, '#0d1118', 0.85);
    r.rect(x + 8, y + 8, 2, 2, '#0d1118', 0.85);
    return;
  }
  if (d.type === 'sign') {
    const x = X(d.x);
    const y = X(d.y);
    r.rect(x, y, 28, 10, '#101a26', 0.9);
    r.stroke(x, y, 28, 10, theme.trimDim, 0.9);
    drawText(r, d.text, x + 3, y + 3, theme.trim, { spacing: 1 });
    return;
  }
  if (d.type === 'drain') {
    const x = X(d.x);
    const y = X(d.y);
    r.rect(x - 10, y - 6, 20, 14, '#0a1119');
    r.stroke(x - 10, y - 6, 20, 14, '#2d4964');
    for (let i = 0; i < 5; i++) r.rect(x - 8, y - 4 + i * 2, 16, 1, '#1d2836');
    return;
  }
  if (d.type === 'rug') {
    const x1 = X(d.x1);
    const y1 = X(d.y1);
    const x2 = X(d.x2);
    const y2 = X(d.y2);
    const c = P[d.color] || d.color;
    r.rect(x1, y1, x2 - x1, y2 - y1, c, 0.45);
    r.stroke(x1 + 1, y1 + 1, x2 - x1 - 2, y2 - y1 - 2, theme.trimDim, 0.5);
    r.dither(x1 + 3, y1 + 3, x2 - x1 - 6, y2 - y1 - 6, mix(c, '#000000', 0.24), 0.4, 3);
    return;
  }
  if (d.type === 'crack') {
    const rand = mulberry32(d.seed * 31 + 7);
    let x = X(d.x);
    let y = X(d.y);
    for (let i = 0; i < 22; i++) {
      x += rand() > 0.4 ? 1 : -1;
      y += rand() > 0.5 ? 1 : 0;
      r.set(x, y, '#05070d', 0.6);
      if (rand() > 0.72) r.set(x + 1, y, theme.tileHi, 0.12);
    }
  }
}

/** Renders one complete room background at 16px per tile. */
export function renderRoom(room) {
  const theme = baseTheme(room.theme);
  const rows = room.rows;
  const r = new Raster(room.w * T, room.h * T, '#05070d');
  const seed = room.id.length * 17 + 3;
  const at = (x, y) => (y >= 0 && y < rows.length && x >= 0 && x < rows[0].length ? rows[y][x] : '#');

  for (let ty = 0; ty < room.h; ty++) {
    for (let tx = 0; tx < room.w; tx++) {
      const ch = at(tx, ty);
      if (ch === '~') drawWindowTile(r, tx, ty, theme, seed);
      else if (ch === '#') {
        const floorBelow = !['#', '~', '=', 'x', ' '].includes(at(tx, ty + 1));
        drawWallTile(r, tx, ty, theme, floorBelow, seed, ty === 0);
      } else if (ch === 'x' || ch === ' ') {
        r.rect(tx * T, ty * T, T, T, '#05070d');
        r.dither(tx * T, ty * T, T, T, theme.wallLo, 0.18, 2, tx + ty);
      } else {
        drawFloorTile(r, tx, ty, ch, theme, seed);
      }
    }
  }

  // contact shadows cast by walls onto the floor
  for (let ty = 1; ty < room.h; ty++) {
    for (let tx = 0; tx < room.w; tx++) {
      const above = at(tx, ty - 1);
      const ch = at(tx, ty);
      if (['#', '~', '='].includes(above) && !['#', '~', '=', 'x', ' '].includes(ch)) {
        const x = tx * T;
        const y = ty * T;
        for (let i = 0; i < 7; i++) r.rect(x, y + i, T, 1, '#04070c', 0.34 * (1 - i / 8));
        r.hline(x, x + T - 1, y, '#04070c', 0.5);
      }
    }
  }

  for (const d of ROOM_DECOR[room.id] || []) drawDecor(r, d, theme, room.id);

  // suggested ceiling light strips
  for (let tx = 2; tx < room.w - 2; tx += 6) {
    const x = tx * T;
    r.rect(x, 3, 28, 3, mix(theme.light, theme.wall, 0.58), 0.32);
    r.hline(x + 1, x + 26, 4, theme.light, 0.55);
  }

  return r;
}

