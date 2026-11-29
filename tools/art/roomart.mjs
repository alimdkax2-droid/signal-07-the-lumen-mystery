// Room background renderer: thick walls, 32px floor plates, window light spill,
// baked ambient pools and wall dressing. All output is native-resolution pixel art.
import { Raster, mix, mulberry32 } from '../png.mjs';
import { PALETTE as P } from '../../src/core/palette.js';
import { ROOM_DECOR, LIGHTS } from '../../src/data/world.js';
import { T, THEMES, drawText, hash2 } from './common.mjs';

const SOLID = new Set(['#', '~', '=', 'x', ' ']);

function drawFloorTile(r, tx, ty, ch, theme, seed) {
  const x = tx * T;
  const y = ty * T;
  if (ch === ':') {
    r.rect(x, y, T, T, '#0a121b');
    r.rect(x + 1, y + 1, T - 2, T - 2, '#0d1822');
    for (let i = 0; i < 4; i++) {
      const sy = y + 2 + i * 4;
      r.rect(x + 2, sy, T - 4, 2, '#1b2a37');
      r.hline(x + 2, x + T - 3, sy, '#2a4152');
      r.hline(x + 2, x + T - 3, sy + 2, '#070d14');
    }
    r.stroke(x, y, T, T, '#060b11');
    return;
  }
  if (ch === 'h') {
    r.rect(x, y, T, T, '#0d1118');
    for (let yy = 0; yy < T; yy++) {
      for (let xx = 0; xx < T; xx++) {
        if ((xx + yy) % 12 < 5) r.set(x + xx, y + yy, '#b07a37', 0.62);
        else if ((xx + yy) % 12 < 7) r.set(x + xx, y + yy, '#33240f', 0.8);
      }
    }
    r.rect(x, y, T, 1, '#080b10');
    r.rect(x, y + T - 1, T, 1, '#080b10');
    for (let i = 0; i < 8; i++) {
      const hx = Math.floor(hash2(tx, ty, i + seed) * T);
      const hy = Math.floor(hash2(ty, tx, i + 21) * T);
      r.set(x + hx, y + hy, '#1a1a1a', 0.65);
    }
    return;
  }

  const plateX = Math.floor(tx / 2);
  const plateY = Math.floor(ty / 2);
  const tone = hash2(plateX, plateY, seed);
  let base = mix(theme.floorA, theme.floorB, tone * 0.75);
  if (ch === ',') base = mix(base, theme.tileHi, 0.16);
  r.rect(x, y, T, T, base);

  const plateEdgeX = tx % 2 === 0;
  const plateEdgeY = ty % 2 === 0;
  r.vline(x, y, y + T - 1, plateEdgeX ? theme.seam : mix(base, theme.seam, 0.5), plateEdgeX ? 0.95 : 0.25);
  r.hline(x, x + T - 1, y, plateEdgeY ? theme.seam : mix(base, theme.seam, 0.5), plateEdgeY ? 0.95 : 0.22);
  r.hline(x + 1, x + T - 1, y + 1, mix(base, theme.tileHi, 0.55), 0.35);
  r.vline(x + 1, y + 1, y + T - 1, mix(base, theme.tileHi, 0.4), 0.3);
  r.hline(x, x + T - 1, y + T - 1, mix(base, theme.seam, 0.4), 0.35);

  if (plateEdgeX && plateEdgeY) {
    const bolt = mix(base, theme.tileHi, 0.8);
    r.set(x + 2, y + 2, bolt, 0.8);
    r.set(x + 2, y + 3, theme.seam, 0.6);
    r.set(x + 3, y + 2, theme.seam, 0.5);
  }

  if (ch === ',') {
    r.rect(x + 3, y + 3, 10, 10, mix(base, theme.tileHi, 0.22), 0.6);
    r.stroke(x + 3, y + 3, 10, 10, mix(theme.trim, '#000000', 0.3), 0.5);
    r.set(x + 8, y + 8, theme.trim, 0.55);
    r.set(x + 4, y + 4, theme.trim, 0.35);
    r.set(x + 12, y + 12, theme.trim, 0.25);
  }

  if (hash2(plateX, plateY, seed + 3) > 0.84) {
    r.dither(x + 2, y + 2, T - 4, T - 4, theme.wallLo, 0.16, 3, tx);
  }
  const n = 1 + Math.floor(hash2(tx, ty, seed + 11) * 4);
  for (let i = 0; i < n; i++) {
    const gx = Math.floor(hash2(tx + i * 3, ty, seed + 5) * (T - 4)) + 2;
    const gy = Math.floor(hash2(tx, ty + i * 3, seed + 9) * (T - 4)) + 2;
    r.set(x + gx, y + gy, theme.seam, 0.28);
    if (hash2(gx, gy, seed) > 0.7) r.set(x + gx, y + gy + 1, theme.tileHi, 0.18);
  }
  if (hash2(tx, ty, seed + 31) > 0.9) {
    r.hline(x + 3, x + 12, y + 12, theme.seam, 0.4);
    r.hline(x + 5, x + 9, y + 13, theme.seam, 0.25);
  }
}

function drawWindowTile(r, tx, ty, theme, seed) {
  const x = tx * T;
  const y = ty * T;
  for (let yy = 0; yy < T; yy++) {
    r.rect(x, y + yy, T, 1, mix('#060c16', '#10304a', yy / (T - 1)), 0.96);
  }
  for (let i = 0; i < 6; i++) {
    const sx = x + 2 + Math.floor(hash2(tx, ty, i + seed) * (T - 4));
    const sy = y + 2 + Math.floor(hash2(ty, tx, i + seed + 13) * (T - 4));
    const bright = hash2(tx + i, ty, seed + 3) > 0.72;
    r.set(sx, sy, bright ? '#e6f3f7' : '#7fe3e0', bright ? 0.95 : 0.55);
  }
  if (hash2(tx, ty, seed + 4) > 0.85) r.disc(x + 9, y + 10, 4, '#2f7f96', 0.12);
  r.line(x + 2, y + T - 4, x + T - 6, y + 2, '#c4fffa', 0.08);
  r.line(x + 6, y + T - 2, x + T - 4, y + 3, '#c4fffa', 0.05);
  r.stroke(x, y, T, T, '#24405a');
  r.hline(x, x + T - 1, y, '#3a5f7d');
  r.hline(x, x + T - 1, y + T - 1, '#0a121b');
  r.vline(x, y, y + T - 1, '#3a5f7d', 0.8);
  r.vline(x + T - 1, y, y + T - 1, '#0a121b');
  r.hline(x + 2, x + T - 3, y + T - 3, '#2f7f96', 0.45);
}

function drawWallTile(r, tx, ty, theme, nb, seed, isTop) {
  const x = tx * T;
  const y = ty * T;
  const panel = mix(theme.wall, theme.wallLo, isTop ? 0.3 : 0.08);
  r.rect(x, y, T, T, panel);
  r.hline(x, x + T - 1, y + 7, theme.rib, 0.7);
  r.hline(x, x + T - 1, y + 8, theme.wallHi, 0.22);
  r.hline(x, x + T - 1, y, theme.wallHi, 0.25);
  r.vline(x + 7, y, y + T - 1, theme.rib, 0.85);
  r.vline(x + 8, y, y + T - 1, theme.wallHi, 0.18);
  r.set(x + 2, y + 3, mix(theme.wallHi, '#ffffff', 0.25), 0.45);
  r.set(x + 13, y + 12, theme.wallLo, 0.9);

  if (isTop) {
    r.hline(x, x + T - 1, y, theme.wallHi, 0.9);
    r.hline(x, x + T - 1, y + 1, mix(theme.wall, '#000000', 0.2), 0.8);
    if (tx % 6 === 3) {
      r.rect(x, y + 9, 30, 4, '#0d1b28');
      r.rect(x + 1, y + 10, 28, 2, mix(theme.light, theme.wall, 0.45), 0.85);
      r.hline(x + 2, x + 27, y + 10, theme.light, 0.95);
    }
    return;
  }

  if (nb.below) {
    r.rect(x, y + 9, T, 7, mix(panel, theme.wallLo, 0.6));
    r.rect(x, y + 10, T, 2, mix(panel, theme.wallHi, 0.34));
    r.hline(x, x + T - 1, y + 10, mix(theme.trim, theme.wall, 0.35), 0.7);
    r.hline(x, x + T - 1, y + 14, theme.trimDim, 0.8);
    r.hline(x, x + T - 1, y + 15, '#05070d');
  }
  if (nb.left) {
    r.vline(x, y, y + T - 1, theme.wallHi, 0.5);
    r.vline(x + 1, y + 15, y + T - 1, mix(theme.trim, theme.wall, 0.4), 0.6);
    r.vline(x + 3, y, y + 14, theme.wallHi, 0.12);
  }
  if (nb.right) {
    r.vline(x + T - 1, y, y + T - 1, '#05070d');
    r.vline(x + T - 2, y, y + T - 1, theme.trimDim, 0.55);
    r.vline(x + T - 4, y, y + 14, theme.wallLo, 0.35);
  }
  const hsh = hash2(tx, ty, seed + 51);
  if (hsh > 0.86) {
    r.rect(x + 3, y + 2, 10, 4, '#0b141d');
    for (let i = 0; i < 3; i++) r.hline(x + 4, x + 11, y + 3 + i, '#2a4152', 0.85);
  } else if (hsh > 0.78) {
    r.rect(x + 5, y + 3, 6, 3, '#121f2b');
    r.stroke(x + 5, y + 3, 6, 3, theme.trimDim, 0.6);
  }
  if (hash2(tx, ty, seed + 77) > 0.9) r.dither(x + 3, y + 4, 5, 3, theme.trimDim, 0.22, 2, tx);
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
      for (let x = x1; x < x2; x += 12) {
        r.rect(x, y1 - 1, 7, 3, accent, alpha);
        r.rect(x, y1, 7, 1, mix(accent, '#ffffff', 0.5), alpha * 0.5);
        r.rect(x + 1, y1 + 1, 5, 1, '#05070d', alpha * 0.5);
      }
    } else {
      for (let y = y1; y < X(d.y2); y += 12) r.rect(x1 - 1, y, 3, 7, accent, alpha);
    }
    return;
  }
  if (d.type === 'ring') {
    const cx = X(d.x);
    const cy = X(d.y);
    const radius = d.r * T;
    for (let a = 0; a < Math.PI * 2; a += 0.025) {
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
    for (let i = 0; i < 110; i++) {
      const a = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * rad;
      const x = Math.round(cx + Math.cos(a) * dist);
      const y = Math.round(cy + Math.sin(a) * dist * 0.62);
      r.set(x, y, P[d.color] || d.color || theme.seam, 0.1 + rand() * 0.16);
    }
    return;
  }
  if (d.type === 'scuff') {
    const rand = mulberry32(d.seed * 97 + 13);
    for (let i = 0; i < d.n; i++) {
      const x = X(d.x) + Math.floor(rand() * 90) - 20;
      const y = X(d.y) + Math.floor(rand() * 70) - 20;
      const len = 2 + Math.floor(rand() * 6);
      r.hline(x, x + (rand() > 0.5 ? len : 2), y, theme.seam, 0.2);
      if (rand() > 0.6) r.set(x + 1, y + 1, theme.tileHi, 0.16);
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
      r.set(x, yy + 1, '#04070c', 0.45);
      r.set(x, yy, '#1d2836', 0.9);
      r.set(x, yy - 1, '#2d4964', 0.3);
      if ((x - x1) % 26 === 0) {
        r.rect(x, yy - 2, 3, 5, '#3a5f7d', 0.7);
        r.rect(x, yy - 2, 3, 1, '#4e7893', 0.8);
      }
    }
    return;
  }
  if (d.type === 'warning') {
    const x = X(d.x);
    const y = X(d.y);
    for (let i = 0; i < 9; i++) r.hline(x + i, x + 18 - i, y + i, '#f2c069', 0.5);
    r.rect(x + 8, y + 3, 2, 4, '#0d1118', 0.85);
    r.rect(x + 8, y + 8, 2, 2, '#0d1118', 0.85);
    return;
  }
  if (d.type === 'sign') {
    const x = X(d.x);
    const y = X(d.y);
    r.rect(x, y, 30, 10, '#101a26', 0.92);
    r.stroke(x, y, 30, 10, theme.trimDim, 0.9);
    drawText(r, d.text, x + 4, y + 3, theme.trim, { spacing: 1 });
    r.set(x + 1, y + 1, theme.trim, 0.3);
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
    r.rect(x1, y1, x2 - x1, y2 - y1, c, 0.4);
    r.stroke(x1 + 1, y1 + 1, x2 - x1 - 2, y2 - y1 - 2, theme.trimDim, 0.45);
    r.dither(x1 + 3, y1 + 3, x2 - x1 - 6, y2 - y1 - 6, mix(c, '#000000', 0.24), 0.35, 3);
    return;
  }
  if (d.type === 'crack') {
    const rand = mulberry32(d.seed * 31 + 7);
    let x = X(d.x);
    let y = X(d.y);
    for (let i = 0; i < 26; i++) {
      x += rand() > 0.4 ? 1 : -1;
      y += rand() > 0.5 ? 1 : 0;
      r.set(x, y, '#05070d', 0.55);
      if (rand() > 0.72) r.set(x + 1, y, theme.tileHi, 0.1);
    }
    return;
  }
  if (d.type === 'inlay') {
    const cx = X(d.x);
    const cy = X(d.y);
    const base = d.r * T;
    for (const [scale, ringAlpha] of [
      [1, alpha * 1.1],
      [0.72, alpha * 0.8],
      [0.45, alpha * 0.55],
    ]) {
      for (let ang = 0; ang < Math.PI * 2; ang += 0.02) {
        const rr = base * scale;
        r.set(Math.round(cx + Math.cos(ang) * rr), Math.round(cy + Math.sin(ang) * rr * 0.82), accent, ringAlpha);
      }
    }
    for (let i = -3; i <= 3; i++) {
      const bx = cx + i * 8;
      const hgt = Math.round(Math.sin(i * 0.9) * 9 + 3);
      r.vline(bx, cy - hgt, cy + hgt, accent, alpha * 0.8);
    }
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      const rr = base * 1.14;
      if (Math.sin(a * 5) > 0.4) {
        r.set(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr * 0.82), accent, alpha * 0.6);
      }
    }
    return;
  }
  if (d.type === 'lane') {
    const x1 = X(d.x1);
    const y1 = X(d.y1);
    const x2 = X(d.x2);
    const y2 = X(d.y2);
    const steps = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
    for (let i = 0; i < steps; i += 16) {
      const t = i / steps;
      const lx = Math.round(x1 + (x2 - x1) * t);
      const ly = Math.round(y1 + (y2 - y1) * t);
      if (y1 === y2) {
        r.hline(lx, lx + 8, ly - 3, accent, alpha * 0.7);
        r.hline(lx, lx + 8, ly + 3, accent, alpha * 0.7);
        r.line(lx + 4, ly - 2, lx + 8, ly, accent, alpha);
        r.line(lx + 4, ly + 2, lx + 8, ly, accent, alpha);
      } else {
        r.vline(lx - 3, ly, ly + 8, accent, alpha * 0.7);
        r.vline(lx + 3, ly, ly + 8, accent, alpha * 0.7);
        r.line(lx - 2, ly + 4, lx, ly + 8, accent, alpha);
        r.line(lx + 2, ly + 4, lx, ly + 8, accent, alpha);
      }
    }
    return;
  }
  if (d.type === 'emblem') {
    const cx = X(d.x);
    const cy = X(d.y);
    for (const [rad, a] of [
      [16, 0.3],
      [23, 0.18],
      [30, 0.1],
    ]) {
      for (let ang = 0; ang < Math.PI * 2; ang += 0.04) {
        r.set(Math.round(cx + Math.cos(ang) * rad), Math.round(cy + Math.sin(ang) * rad), P.amber2, a);
      }
    }
  }
}

/** Renders one complete room background at 16px per tile. */
export function renderRoom(room) {
  const theme = THEMES[room.theme] || THEMES.corridor;
  const rows = room.rows;
  const r = new Raster(room.w * T, room.h * T, '#05070d');
  const seed = room.id.length * 17 + 3;
  const at = (x, y) => (y >= 0 && y < rows.length && x >= 0 && x < rows[0].length ? rows[y][x] : '#');
  const floorAt = (x, y) => {
    const ch = at(x, y);
    return ch !== '#' && ch !== '~' && ch !== '=' && ch !== 'x' && ch !== ' ';
  };

  for (let ty = 0; ty < room.h; ty++) {
    for (let tx = 0; tx < room.w; tx++) {
      const ch = at(tx, ty);
      if (ch === '~') {
        drawWindowTile(r, tx, ty, theme, seed);
      } else if (ch === '#') {
        drawWallTile(
          r,
          tx,
          ty,
          theme,
          {
            below: floorAt(tx, ty + 1),
            above: floorAt(tx, ty - 1),
            left: floorAt(tx - 1, ty),
            right: floorAt(tx + 1, ty),
          },
          seed,
          ty === 0,
        );
      } else if (ch === 'x' || ch === ' ') {
        const vx = tx * T;
        const vy = ty * T;
        r.rect(vx, vy, T, T, '#04060c');
        r.dither(vx, vy, T, T, theme.wallLo, 0.16, 2, tx + ty);
        r.rect(vx + 2, vy + 2, T - 4, T - 4, '#05070e', 0.9);
        r.line(vx + 3, vy + 13, vx + 12, vy + 4, theme.trim, 0.06);
        if (floorAt(tx - 1, ty)) {
          r.vline(vx, vy, vy + 15, theme.trimDim, 0.5);
          r.vline(vx + 1, vy + 2, vy + 15, theme.wallHi, 0.25);
        }
        if (floorAt(tx + 1, ty)) {
          r.vline(vx + 15, vy, vy + 15, '#020409', 0.9);
          r.vline(vx + 14, vy + 2, vy + 15, theme.trimDim, 0.28);
        }
        if (floorAt(tx, ty + 1)) {
          r.hline(vx + 2, vx + 13, vy + 15, theme.trimDim, 0.35);
          r.hline(vx + 4, vx + 11, vy + 14, theme.trim, 0.12);
        }
      } else {
        drawFloorTile(r, tx, ty, ch, theme, seed);
      }
    }
  }

  // cool light spilling from the window band onto the floor
  for (let ty = 1; ty < room.h; ty++) {
    for (let tx = 0; tx < room.w; tx++) {
      if (at(tx, ty - 1) !== '~' || !floorAt(tx, ty)) continue;
      const x = tx * T;
      for (let i = 0; i < 44; i++) {
        const a = 0.16 * Math.pow(1 - i / 44, 1.5);
        r.rect(x, ty * T + i, T, 1, theme.light, a);
      }
      r.rect(x + 3, ty * T, 10, 2, theme.light, 0.18);
    }
  }

  // wall contact shadows
  for (let ty = 1; ty < room.h; ty++) {
    for (let tx = 1; tx < room.w - 1; tx++) {
      if (!floorAt(tx, ty)) continue;
      const x = tx * T;
      const y = ty * T;
      if (!floorAt(tx, ty - 1)) {
        for (let i = 0; i < 10; i++) r.rect(x, y + i, T, 1, '#04070c', 0.4 * (1 - i / 11));
      }
      if (!floorAt(tx - 1, ty)) {
        for (let i = 0; i < 7; i++) r.rect(x + i, y, 1, T, '#04070c', 0.34 * (1 - i / 8));
      }
      if (!floorAt(tx + 1, ty)) {
        for (let i = 0; i < 5; i++) r.rect(x + T - 1 - i, y, 1, T, '#04070c', 0.28 * (1 - i / 6));
      }
    }
  }

  for (const d of ROOM_DECOR[room.id] || []) drawDecor(r, d, theme, room.id);

  // baked ambient pools from the room light rig
  for (const l of LIGHTS) {
    if (l.room !== room.id) continue;
    const cx = l.x * T;
    const cy = l.y * T;
    const rad = l.radius;
    const color = P[l.color] || l.color;
    for (let y = Math.max(0, Math.floor(cy - rad)); y < Math.min(r.h, cy + rad); y++) {
      for (let x = Math.max(0, Math.floor(cx - rad)); x < Math.min(r.w, cx + rad); x++) {
        const d = Math.hypot(x - cx, y - cy) / rad;
        if (d >= 1) continue;
        r.set(x, y, color, (1 - d) * (1 - d) * l.intensity * 0.14);
      }
    }
  }

  // gentle edge vignette to frame the room
  const edge = 30;
  for (let y = 0; y < r.h; y++) {
    for (let x = 0; x < r.w; x++) {
      const d = Math.min(x, y, r.w - 1 - x, r.h - 1 - y);
      if (d < edge) r.set(x, y, '#02040a', (1 - d / edge) * 0.32);
    }
  }

  return r;
}
