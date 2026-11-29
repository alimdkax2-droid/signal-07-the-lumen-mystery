// Station props, doors and interactive objects. Each texture is authored at
// native pixel size and uses the shared palette + 1px ink outline.
import { Raster, mix } from '../png.mjs';
import { P, drawText, textWidth } from './common.mjs';

const INK = P.ink;
const SD = P.steel0;
const S = P.steel1;
const SL = P.steel2;
const SX = P.steel3;
const CY = P.cyan2;
const CY2 = P.cyan3;
const CY3 = P.cyan4;
const CD = P.cyan0;
const AM = P.amber2;
const AM2 = P.amber1;
const GR = P.green2;
const GR2 = P.green3;
const VI = P.violet3;

function blank(w, h) {
  return new Raster(w, h);
}

function ground(r, cx, cy, rx, ry, a = 0.4) {
  r.shadow(cx, cy, rx, ry, a);
}

function finish(r) {
  r.outline(INK);
  return r;
}

function screenPanel(r, x, y, w, h, tone, opts = {}) {
  r.rect(x, y, w, h, '#061018');
  r.rect(x + 1, y + 1, w - 2, h - 2, mix('#071722', tone, 0.18));
  // scanlines
  for (let yy = y + 2; yy < y + h - 1; yy += 2) {
    r.hline(x + 1, x + w - 2, yy, '#000000', 0.18);
  }
  if (opts.wave !== false) {
    const c = opts.tone || tone;
    const mid = y + Math.floor(h / 2);
    const amp = Math.floor(h / 4);
    for (let i = 2; i < w - 2; i++) {
      const phase = (i / (w - 4)) * Math.PI * (opts.cycles ?? 2.2) + (opts.offset ?? 0);
      const wobble = Math.sin(phase) * 0.7 + Math.sin(phase * 2.7 + 1.3) * 0.3;
      const py = Math.round(mid + wobble * amp);
      r.set(x + i, py, c, 0.95);
      if (opts.glow !== false) r.set(x + i, py + 1, c, 0.28);
    }
  }
  // bezel inner highlight
  r.hline(x + 1, x + w - 2, y + 1, '#c4fffa', 0.13);
  r.stroke(x, y, w, h, '#0b1a24');
}

function steelBody(r, x, y, w, h, tone = S) {
  r.rect(x, y, w, h, tone);
  r.hline(x, x + w - 1, y, mix(tone, '#ffffff', 0.18));
  r.vline(x, y, y + h - 1, mix(tone, '#ffffff', 0.12));
  r.hline(x, x + w - 1, y + h - 1, mix(tone, '#000000', 0.5));
  r.vline(x + w - 1, y, y + h - 1, mix(tone, '#000000', 0.45));
}

function terminalFrame(mode = 0) {
  const r = blank(32, 48);
  ground(r, 16, 45, 13, 3, 0.42);
  steelBody(r, 11, 36, 10, 9, SD);
  r.rect(9, 43, 14, 3, P.steel0);
  r.hline(9, 22, 43, SL, 0.8);
  r.rect(13, 38, 6, 2, CD, 0.5);
  steelBody(r, 4, 14, 24, 24, S);
  r.rect(6, 16, 20, 20, '#162838');
  r.stroke(6, 16, 20, 20, SL, 0.9);
  screenPanel(r, 7, 17, 18, 12, CY, { cycles: mode === 1 ? 3.4 : 2.2, offset: mode * 1.7 });
  r.stroke(7, 17, 18, 14, '#0a1820');
  for (let i = 0; i < 3; i++) r.hline(2, 4, 22 + i * 3, SL, 0.7);
  r.rect(27, 20, 2, 8, SX);
  r.rect(6, 33, 20, 5, '#101d29');
  r.stroke(6, 33, 20, 5, SL);
  for (let kx = 0; kx < 8; kx++) {
    for (let ky = 0; ky < 2; ky++) r.set(8 + kx * 2, 34 + ky * 2, mix(CY, '#142130', 0.55), 0.9);
  }
  const blink = [1, 0, 1][mode % 3];
  r.rect(7, 30, 2, 2, mode === 2 ? P.red2 : blink ? GR : P.green0);
  r.rect(11, 30, 2, 2, AM, blink ? 0.95 : 0.4);
  r.rect(15, 30, 2, 2, CY, 0.9);
  r.line(24, 39, 27, 46, '#0a1119');
  r.line(25, 39, 28, 45, SL, 0.3);
  return finish(r);
}

export function makeTerminal() {
  return [terminalFrame(0), terminalFrame(1), terminalFrame(2)];
}

function consoleFrame(mode) {
  const r = blank(48, 32);
  ground(r, 24, 30, 20, 3, 0.4);
  steelBody(r, 2, 12, 44, 17, S);
  r.rect(4, 14, 40, 8, '#101d2a');
  screenPanel(r, 6, 15, 17, 7, CY, { cycles: 2.6, offset: mode * 0.8 });
  screenPanel(r, 25, 15, 17, 7, AM2, { cycles: 4.1, offset: mode * 1.3, tone: AM });
  r.rect(5, 24, 38, 4, '#0c1722');
  for (let kx = 0; kx < 18; kx++) r.set(7 + kx * 2, 25, mix(CY, '#0c1722', 0.6), 0.8);
  r.rect(5, 29, 3, 3, SD);
  r.rect(40, 29, 3, 3, SD);
  return finish(r);
}

export function makeConsole() {
  return [consoleFrame(0), consoleFrame(1)];
}

function widescreenFrame(offset) {
  const r = blank(128, 48);
  r.rect(0, 0, 128, 44, SD);
  r.rect(2, 2, 124, 36, '#0a1620');
  r.stroke(2, 2, 124, 36, SL);
  for (let x = 10; x < 122; x += 12) r.vline(x, 5, 33, CY, 0.12);
  for (let y = 8; y < 34; y += 8) r.hline(6, 121, y, CY, 0.1);
  const traces = [
    { y: 15, amp: 6, tone: CY, off: 0 },
    { y: 24, amp: 4, tone: VI, off: 2.1 },
    { y: 30, amp: 3, tone: AM, off: 4.2 },
  ];
  for (const t of traces) {
    for (let x = 6; x < 122; x++) {
      const ph = (x - 6) / 14 + t.off + offset * 0.7;
      const yy = Math.round(t.y + Math.sin(ph) * t.amp + Math.sin(ph * 2.3) * 1.2);
      r.set(x, yy, t.tone, 0.9);
      r.set(x, yy + 1, t.tone, 0.22);
    }
  }
  r.rect(4, 37, 120, 6, '#0d1a24');
  drawText(r, 'SIGNAL 07 / LIVE', 7, 38, CY2, { spacing: 1 });
  drawText(r, 'ENV', 104, 38, AM, { spacing: 1 });
  r.rect(118, 38, 2, 2, P.red2);
  r.set(1, 1, SX);
  r.set(126, 1, SX);
  r.set(1, 42, SD);
  r.set(126, 42, SD);
  return finish(r);
}

export function makeWidescreen() {
  return [widescreenFrame(0), widescreenFrame(1), widescreenFrame(2)];
}

function deskFrame() {
  const r = blank(64, 28);
  ground(r, 32, 26, 27, 3, 0.42);
  steelBody(r, 1, 6, 62, 19, S);
  // top surface with perspective
  r.rect(0, 2, 64, 7, SL);
  r.hline(0, 63, 2, SX);
  r.hline(0, 63, 8, '#101c28');
  // front panel detail
  r.rect(5, 11, 54, 11, '#1b2f42');
  r.stroke(5, 11, 54, 11, '#132131');
  r.rect(20, 13, 24, 7, '#0e1a26');
  // luminous lumen mark
  r.ring(32, 16, 3, AM, 0.9);
  r.set(32, 16, AM, 1);
  for (let i = 0; i < 3; i++) r.set(30 + i * 2, 15, AM, i === 1 ? 1 : 0.5);
  // side drawers
  r.rect(54, 12, 4, 9, SD);
  r.hline(55, 56, 14, SL);
  r.hline(55, 56, 17, SL);
  // small terminal on top
  r.rect(44, 0, 12, 7, '#0d1a26');
  r.stroke(44, 0, 12, 7, SL);
  r.rect(45, 1, 10, 4, mix(CY, '#0d1a26', 0.7), 0.7);
  r.hline(46, 53, 3, CY2, 0.8);
  // cable
  r.line(10, 24, 6, 26, '#0a1119');
  return finish(r);
}

export function makeDesk() {
  return [deskFrame()];
}

function benchFrame() {
  const r = blank(48, 18);
  ground(r, 24, 16, 21, 2, 0.38);
  r.rect(2, 3, 44, 5, SL);
  r.hline(2, 45, 3, SX);
  r.rect(2, 8, 44, 3, S);
  r.rect(4, 11, 3, 5, SD);
  r.rect(41, 11, 3, 5, SD);
  r.hline(6, 41, 9, '#0f1b27');
  r.rect(6, 4, 8, 2, '#223a4e');
  r.rect(34, 4, 8, 2, '#223a4e');
  return finish(r);
}

export function makeBench() {
  return [benchFrame()];
}

function chairFrame() {
  const r = blank(16, 24);
  ground(r, 8, 22, 6, 2, 0.38);
  // backrest
  r.rect(3, 1, 10, 9, SL);
  r.rect(4, 2, 8, 7, '#193044');
  r.hline(5, 10, 4, SX, 0.7);
  // seat
  r.rect(2, 10, 12, 5, S);
  r.hline(2, 13, 10, SL);
  // post + base
  r.rect(7, 15, 2, 5, SD);
  r.rect(3, 19, 10, 2, SD);
  r.set(2, 21, '#0a1119');
  r.set(13, 21, '#0a1119');
  return finish(r);
}

export function makeChair() {
  return [chairFrame()];
}

function rackFrame(mode) {
  const r = blank(32, 48);
  ground(r, 16, 45, 13, 3, 0.42);
  steelBody(r, 2, 2, 28, 43, SD);
  r.rect(4, 4, 24, 39, '#101d29');
  // server blades
  for (let i = 0; i < 7; i++) {
    const y = 6 + i * 5;
    r.rect(5, y, 22, 4, i % 2 ? '#152a3c' : '#122434');
    r.hline(5, 26, y, SL, 0.25);
    r.rect(7, y + 1, 10, 2, '#0b1620');
    const on = (i + mode) % 3 !== 0;
    r.set(23, y + 1, on ? GR : P.green0, 0.95);
    r.set(25, y + 1, (i + mode) % 2 ? AM : AM2, 0.85);
  }
  // vents + label
  r.rect(5, 42, 22, 2, '#0a141d');
  r.rect(12, 0, 8, 2, SL);
  drawText(r, '07', 14, 4, CY2, { spacing: 0 });
  return finish(r);
}

export function makeRack() {
  return [rackFrame(0), rackFrame(1), rackFrame(2)];
}

function tankFrame(frame) {
  const r = blank(32, 64);
  ground(r, 16, 61, 13, 3, 0.42);
  // base
  steelBody(r, 4, 50, 24, 11, S);
  r.rect(6, 53, 20, 3, '#0f1c26');
  r.rect(9, 56, 14, 2, '#081219');
  r.rect(12, 47, 8, 4, SL);
  // glass cylinder
  r.rect(5, 6, 22, 43, '#0a1a1c');
  r.rect(7, 8, 18, 39, mix('#0d2a25', '#1d4a38', 0.5), 0.88);
  // fluid gradient
  for (let y = 8; y < 47; y++) {
    const t = (y - 8) / 39;
    r.rect(7, y, 18, 1, mix('#123a30', '#0c2422', t), 0.5);
  }
  // specimen silhouette
  const sway = Math.sin(frame * 1.6 + 0.4) * 1.2;
  r.vline(16 + Math.round(sway), 20, 44, '#2f6a4d', 0.9);
  r.vline(16 + Math.round(sway) - 1, 22, 42, '#4b8f61', 0.5);
  for (let i = 0; i < 6; i++) {
    const yy = 24 + i * 3;
    const dir = i % 2 ? 1 : -1;
    const len = 4 + ((i * 3) % 5);
    for (let x = 0; x < len; x++) {
      r.set(16 + Math.round(sway) + dir * x, yy - Math.floor(x * 0.4), '#3f8055', 0.8);
      if (x % 2 === 0) r.set(16 + Math.round(sway) + dir * x, yy - Math.floor(x * 0.4) - 1, '#6fb96f', 0.55);
    }
  }
  // bubbles
  const bubbles = [
    { x: 11, phase: 0 },
    { x: 20, phase: 2.2 },
    { x: 14, phase: 4.1 },
    { x: 23, phase: 5.3 },
  ];
  for (const b of bubbles) {
    const t = ((frame * 0.22 + b.phase) % 1);
    const y = Math.round(45 - t * 34);
    r.set(b.x, y, GR2, 0.7);
    r.set(b.x + 1, y, GR, 0.4);
    if (t > 0.6) r.set(b.x, y + 1, GR, 0.35);
  }
  // glass highlights + rim
  r.vline(8, 10, 45, CY3, 0.22);
  r.vline(9, 12, 40, '#c4fffa', 0.1);
  r.rect(5, 4, 22, 3, SL);
  r.rect(5, 46, 22, 2, SL);
  r.hline(6, 25, 4, SX);
  // tech collars
  r.rect(4, 20, 2, 5, SX, 0.8);
  r.rect(26, 20, 2, 5, SX, 0.8);
  r.rect(4, 35, 2, 5, SX, 0.8);
  r.rect(26, 35, 2, 5, SX, 0.8);
  // label
  r.rect(8, 52, 16, 5, '#0a151d');
  drawText(r, 'C-07', 11, 53, GR2, { spacing: 1 });
  return finish(r);
}

export function makeTank() {
  return [tankFrame(0), tankFrame(1), tankFrame(2), tankFrame(3)];
}

function shelfFrame() {
  const r = blank(48, 48);
  ground(r, 24, 45, 21, 3, 0.42);
  steelBody(r, 2, 2, 44, 42, SD);
  r.rect(4, 4, 40, 38, '#141d26');
  const spines = ['#4fb4c6', '#f2c069', '#6fb96f', '#b394e8', '#c2cfda'];
  for (let row = 0; row < 3; row++) {
    const y = 6 + row * 12;
    r.rect(4, y + 9, 40, 2, SL);
    let x = 6;
    let i = 0;
    while (x < 41) {
      const w = 2 + ((i * 3 + row) % 2);
      const h = 5 + ((i + row) % 4);
      const c = spines[(i + row * 2) % spines.length];
      r.rect(x, y + 9 - h, w, h, mix(c, '#0d1620', 0.55), 0.95);
      r.hline(x, x + w - 1, y + 9 - h, mix(c, '#ffffff', 0.2), 0.5);
      if ((i + row) % 5 === 0) r.set(x, y + 6, c, 0.9);
      x += w + 1;
      i++;
    }
  }
  // vertical frame
  r.rect(22, 4, 2, 38, SL);
  drawText(r, 'LUMEN', 6, 41, AM, { spacing: 1 });
  drawText(r, 'A-44', 32, 41, CY2, { spacing: 1 });
  return finish(r);
}

export function makeShelf() {
  return [shelfFrame()];
}

function plantFrame(sway) {
  const r = blank(16, 24);
  ground(r, 8, 22, 5, 2, 0.4);
  // pot
  r.rect(4, 16, 8, 6, P.brown1);
  r.rect(4, 16, 8, 1, P.brown2);
  r.rect(3, 15, 10, 2, P.steel2);
  r.hline(3, 12, 15, P.steel3);
  r.rect(5, 21, 6, 1, '#0a1119');
  // leaves
  const leaves = [
    [-3, 6, -2, 12],
    [2, 5, 2, 11],
    [0, 3, 0, 10],
    [-2, 8, -4, 13],
    [2, 9, 4, 13],
    [0, 6, -1, 8],
  ];
  leaves.forEach(([dx, h, ex, ey], i) => {
    const x = 8 + dx + Math.round(sway * (i % 2 ? 1 : -1));
    r.line(8, 16, x, 16 - h, P.green1);
    r.set(x, 16 - h, P.green2);
    r.set(x + 1, 16 - h, P.green0);
    r.set(8 + ex, ey, P.green2, 0.75);
  });
  r.vline(8, 10, 16, P.green1);
  r.set(8, 9, P.green2);
  r.set(9, 7, P.green2);
  return finish(r);
}

export function makePlant() {
  return [plantFrame(-1), plantFrame(1)];
}

function crateFrame() {
  const r = blank(16, 16);
  ground(r, 8, 14, 7, 2, 0.4);
  r.rect(2, 2, 12, 12, P.brown0);
  r.rect(3, 3, 10, 10, P.brown1);
  r.stroke(2, 2, 12, 12, '#2a1d14');
  r.hline(3, 12, 3, P.brown2, 0.8);
  r.rect(3, 7, 10, 2, P.steel1);
  r.hline(3, 12, 7, P.steel3, 0.7);
  r.set(6, 10, P.amber1, 0.9);
  r.rect(9, 10, 3, 1, P.amber1, 0.6);
  r.set(3, 12, '#2a1d14');
  r.set(12, 12, '#2a1d14');
  return finish(r);
}

export function makeCrate() {
  return [crateFrame()];
}

function saveFrame(frame) {
  const r = blank(16, 48);
  ground(r, 8, 45, 6, 3, 0.4);
  // pedestal
  steelBody(r, 4, 36, 8, 9, S);
  r.rect(3, 43, 10, 3, SD);
  r.hline(3, 12, 43, SL);
  // column
  steelBody(r, 5, 12, 6, 25, SL);
  r.rect(6, 14, 4, 21, '#142a3a');
  // rotating ring
  const cx = 8;
  const cy = 22;
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + frame * 0.8;
    const x = Math.round(cx + Math.cos(a) * 5);
    const y = Math.round(cy + Math.sin(a) * 3);
    if (y > 12) r.set(x, y, AM, 0.9);
  }
  // glowing node
  r.disc(cx, cy, 2, AM2, 0.9);
  r.set(cx, cy, P.amber3);
  r.disc(cx, cy, 4, AM, 0.16);
  // cap
  r.rect(3, 8, 10, 4, SL);
  r.hline(4, 11, 8, SX);
  r.rect(7, 5, 2, 3, SD);
  r.set(8, 4, AM, 0.9);
  // base light
  r.rect(6, 39, 4, 2, AM2, 0.7);
  return finish(r);
}

export function makeSave() {
  return [saveFrame(0), saveFrame(1), saveFrame(2), saveFrame(3)];
}

function labTableFrame() {
  const r = blank(64, 30);
  ground(r, 32, 28, 28, 3, 0.4);
  // bench body
  steelBody(r, 1, 10, 62, 17, S);
  r.rect(0, 6, 64, 6, SL);
  r.hline(0, 63, 6, SX);
  r.hline(0, 63, 12, '#0f1b27');
  r.rect(5, 14, 54, 10, '#16283a');
  r.stroke(5, 14, 54, 10, '#0e1c28');
  // drawers
  r.rect(6, 16, 18, 6, '#1d3346');
  r.hline(8, 21, 19, SL, 0.5);
  r.rect(42, 16, 14, 6, '#1d3346');
  r.hline(44, 53, 19, SL, 0.5);
  // glassware
  const flasks = [
    { x: 12, h: 10, w: 7 },
    { x: 24, h: 7, w: 6 },
    { x: 36, h: 12, w: 8 },
    { x: 50, h: 6, w: 5 },
  ];
  for (const f of flasks) {
    r.rect(f.x, 6 - f.h, f.w, f.h, '#0e2a2a', 0.85);
    r.rect(f.x + 1, 6 - f.h + 2, f.w - 2, f.h - 2, '#2f8f6a', 0.5);
    r.hline(f.x + 1, f.x + f.w - 2, 4, '#7fe3e0', 0.45);
    r.vline(f.x, 6 - f.h, 5, '#9fefff', 0.25);
    r.rect(f.x + 2, 5, f.w - 4, 2, P.steel2);
    r.set(f.x + f.w - 2, 6 - f.h + 1, P.green3, 0.8);
  }
  // sample rack
  r.rect(44, 2, 12, 4, '#0d1b26');
  for (let i = 0; i < 4; i++) r.rect(45 + i * 3, 0, 2, 3, i % 2 ? P.amber2 : P.cyan2);
  // screen
  r.rect(2, 14, 1, 1, P.cyan3);
  r.rect(58, 14, 4, 3, P.green2, 0.8);
  // cable
  r.line(31, 27, 27, 30, '#0a1119');
  return finish(r);
}

export function makeLabTable() {
  return [labTableFrame()];
}

function gateFrame() {
  const r = blank(64, 48);
  // frame
  steelBody(r, 0, 0, 64, 48, SD);
  r.rect(3, 3, 58, 42, '#0d1a26');
  // hazard borders
  for (let i = 0; i < 58; i++) {
    if ((i + 3) % 9 < 4) {
      r.set(3 + i, 3, P.amber1, 0.6);
      r.set(3 + i, 44, P.amber1, 0.6);
    }
  }
  // twin doors
  for (const side of [0, 1]) {
    const x = side === 0 ? 5 : 35;
    r.rect(x, 5, 24, 38, '#1d3346');
    r.rect(x + 1, 6, 22, 36, '#223b50');
    r.hline(x + 1, x + 22, 6, SX, 0.5);
    for (let i = 0; i < 4; i++) r.hline(x + 4, x + 20, 12 + i * 7, '#16283a', 0.9);
    r.rect(x + 3, 8, 3, 32, '#152538');
    r.rect(side === 0 ? 22 : 39, 5, 3, 38, '#0a141d');
  }
  // center seam lights
  r.vline(30, 8, 38, AM2, 0.5);
  r.vline(31, 8, 38, AM2, 0.25);
  // hazard chevrons bottom
  for (let i = 0; i < 6; i++) {
    const x = 12 + i * 7;
    r.line(x, 39, x + 4, 35, P.amber1, 0.8);
    r.line(x + 1, 39, x + 5, 35, '#0d1118', 0.9);
  }
  // status lamp
  r.rect(28, 1, 5, 3, P.red1);
  r.set(30, 2, P.red2);
  drawText(r, 'EXT', 27, 34, '#97a7b8', { spacing: 1 });
  return finish(r);
}

export function makeGate() {
  return [gateFrame()];
}

function coreFrame(frame) {
  const r = blank(64, 96);
  ground(r, 32, 92, 24, 4, 0.5);
  // dais
  r.rect(8, 82, 48, 8, '#101223');
  r.rect(10, 80, 44, 4, '#191c33');
  r.hline(10, 53, 80, '#2f3052');
  r.hline(8, 55, 89, '#070810');
  for (let i = 0; i < 5; i++) r.rect(12 + i * 9, 85, 5, 2, '#2a2b45', 0.8);
  // rear pylons
  for (const side of [0, 1]) {
    const x = side === 0 ? 4 : 56;
    r.rect(x, 30, 4, 52, '#15172a');
    r.vline(x, 30, 81, '#2f3052', 0.6);
    r.rect(x, 30, 4, 3, '#3a3b63');
    r.set(x + 1, 34, VI, 0.8);
    r.set(x + 1, 40, VI, 0.4);
  }
  // cables from base
  for (let i = 0; i < 3; i++) {
    const y = 86 + i;
    r.line(12, y, 2, 74 + i * 3, '#0b0c16');
    r.line(52, y, 62, 74 + i * 3, '#0b0c16');
    r.set(6, 78 + i * 3, '#2a2b45', 0.8);
    r.set(58, 78 + i * 3, '#2a2b45', 0.8);
  }
  // monolith body
  r.rect(22, 18, 20, 62, '#141629');
  r.rect(24, 20, 16, 58, '#1c1e35');
  r.stroke(22, 18, 20, 62, '#2f3052', 0.8);
  r.vline(24, 20, 77, '#3a3b63', 0.4);
  // carved channels
  for (let i = 0; i < 4; i++) {
    r.vline(27 + i * 4, 22, 34, VI, 0.18);
    r.vline(27 + i * 4, 64, 76, VI, 0.18);
  }
  // crystal
  const pulse = Math.sin((frame / 6) * Math.PI * 2);
  const cy = 48;
  const rx = 9 + Math.round(pulse);
  const ry = 17;
  for (let y = -ry; y <= ry; y++) {
    const w = Math.round(rx * (1 - Math.abs(y) / ry));
    for (let x = -w; x <= w; x++) {
      const t = Math.abs(x) / Math.max(1, w);
      const c = mix('#6a4a8f', '#c4fffa', 1 - t * 0.35);
      r.set(32 + x, cy + y, c, 0.55 + 0.25 * (1 - t));
    }
  }
  // faceted highlight
  for (let y = -ry + 2; y < ry - 2; y += 2) {
    r.set(32 + Math.round(rx * 0.35), cy + y, '#e2d2ff', 0.6);
  }
  r.rect(25, 30, 2, 36, '#7b5fb0', 0.25);
  // inner core
  r.disc(32, cy, 4 + Math.round(pulse), '#e2d2ff', 0.35);
  r.disc(32, cy, 2, '#e6f3f7', 0.95);
  // orbital rings
  for (let ring = 0; ring < 2; ring++) {
    const rot = frame * 0.36 + ring * Math.PI * 0.5;
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      const x = Math.round(32 + Math.cos(a + rot) * (18 + ring * 4));
      const y = Math.round(cy + Math.sin(a + rot) * (6 + ring * 2));
      r.set(x, y, ring ? '#7fe3e0' : VI, 0.55);
    }
  }
  // floating shards
  for (let i = 0; i < 6; i++) {
    const a = frame * 0.5 + i * 1.05;
    const x = Math.round(32 + Math.cos(a) * 22);
    const y = Math.round(cy + Math.sin(a * 0.7) * 26);
    r.set(x, y, i % 2 ? '#e2d2ff' : '#7fe3e0', 0.75);
    r.set(x, y - 1, '#4a3a72', 0.6);
  }
  // upward light shafts
  for (let i = 0; i < 10; i++) {
    const x = 26 + i;
    r.vline(x, 4 + (i % 3), 20, mix('#b394e8', '#141629', 0.7), 0.16);
  }
  // base collar
  r.rect(20, 76, 24, 6, '#191c33');
  r.hline(20, 43, 76, '#3a3b63');
  r.rect(26, 78, 12, 3, VI, 0.5);
  return finish(r);
}

export function makeCore() {
  return [coreFrame(0), coreFrame(1), coreFrame(2), coreFrame(3), coreFrame(4), coreFrame(5)];
}

function logFrame() {
  const r = blank(12, 12);
  ground(r, 6, 10, 4, 2, 0.35);
  r.rect(2, 2, 8, 7, '#cfc3a8');
  r.rect(2, 2, 8, 1, '#e8dcc0');
  r.hline(3, 5, 4, '#7a715c');
  r.hline(3, 8, 5, '#7a715c', 0.8);
  r.hline(3, 7, 6, '#7a715c', 0.7);
  r.set(8, 2, AM, 0.9);
  r.stroke(2, 2, 8, 8, '#3d3528', 0.8);
  return finish(r);
}

export function makeLog() {
  return [logFrame()];
}

function emblemFrame() {
  const r = blank(48, 32);
  steelBody(r, 0, 0, 48, 32, SD);
  r.rect(3, 3, 42, 26, '#101d29');
  r.stroke(3, 3, 42, 26, SL, 0.8);
  r.ring(24, 15, 10, AM, 0.55);
  r.ring(24, 15, 7, AM, 0.8);
  r.set(24, 15, P.amber3, 1);
  for (let i = 0; i < 5; i++) {
    const h = Math.round(Math.sin(i * 1.2) * 4);
    r.vline(19 + i * 2, 15 - h, 15 + h, CY2, 0.85);
  }
  drawText(r, 'LUMEN', 15, 26, AM, { spacing: 1 });
  return finish(r);
}

export function makeEmblem() {
  return [emblemFrame()];
}

function panelFrame(mode) {
  const r = blank(16, 32);
  r.rect(0, 0, 16, 30, SD);
  r.rect(1, 2, 14, 26, '#0c1822');
  r.stroke(1, 2, 14, 26, SL, 0.8);
  // amber graph
  const pts = [2, 4, 3, 6, 5, 8, 5, 7, 9, 7, 6, 4];
  for (let i = 0; i < pts.length; i++) {
    const x = 3 + i;
    const y = 22 - pts[i] - (i === mode % pts.length ? 1 : 0);
    r.rect(x, y, 1, 22 - y, AM2, 0.55);
    r.set(x, y, AM, 0.95);
  }
  r.hline(3, 12, 23, '#3a2a14');
  drawText(r, 'PWR', 4, 4, AM, { spacing: 0 });
  drawText(r, '71', 4, 25, P.grey3, { spacing: 0 });
  return finish(r);
}

export function makeWallpanel() {
  return [panelFrame(0), panelFrame(1), panelFrame(2)];
}

/** Vertical sliding bulkhead used on side walls. 32x48 per frame. */
function doorVFrame(open) {
  const r = blank(32, 48);
  const gap = [0, 8, 16, 24][open];
  // frame
  r.rect(0, 0, 32, 5, SD);
  r.hline(0, 31, 0, SL);
  r.hline(0, 31, 4, '#0a121b');
  r.rect(0, 0, 4, 48, SD);
  r.rect(28, 0, 4, 48, SD);
  r.vline(3, 0, 47, SL, 0.7);
  r.vline(28, 0, 47, '#0a121b');
  r.vline(4, 4, 47, CY, 0.25);
  r.vline(27, 4, 47, CY, 0.15);
  // bottom threshold
  r.rect(0, 44, 32, 4, SD);
  r.hline(0, 31, 44, SX, 0.6);
  for (let i = 0; i < 32; i++) if (i % 6 < 3) r.set(i, 47, AM2, 0.35);
  // status lamp
  r.rect(14, 1, 4, 2, '#0d1a24');
  r.set(15, 1, AM, 0.95);
  r.set(16, 1, AM2, 0.7);
  if (gap < 24) {
    const panelW = 12 - gap / 2;
    const panels = [
      { x: 4, w: panelW, dir: 1 },
      { x: 28 - panelW, w: panelW, dir: -1 },
    ];
    for (const p of panels) {
      r.rect(p.x, 5, p.w, 39, '#1b3044');
      r.rect(p.x + 1, 6, p.w - 2, 37, '#223c53');
      // panel ribs
      for (let y = 10; y < 42; y += 6) r.hline(p.x + 2, p.x + p.w - 3, y, '#182c3e');
      r.hline(p.x + 1, p.x + p.w - 2, 6, SX, 0.4);
      r.vline(p.x, 6, 43, '#0d1925');
      // hazard slash
      for (let i = 0; i < 4; i++) {
        r.line(p.x + 3 + i, 38, p.x + 7 + i, 34, AM2, 0.5);
      }
      // edge seal
      const ex = p.dir === 1 ? p.x + p.w - 1 : p.x;
      r.vline(ex, 5, 43, '#0a121b');
      r.vline(ex + p.dir, 6, 42, '#304d66', 0.7);
      // small readout
      r.rect(p.x + 3, 8, 4, 2, CY, 0.35);
    }
  }
  // interior darkness edges when open
  if (gap > 0) {
    r.vline(4, 5, 44, '#06090f', 0.6);
    r.vline(27, 5, 44, '#06090f', 0.6);
  }
  return finish(r);
}

export function makeDoorV() {
  return [doorVFrame(0), doorVFrame(1), doorVFrame(2), doorVFrame(3)];
}

/** Horizontal sliding bulkhead used on north/south walls. 48x32 per frame. */
function doorHFrame(open) {
  const r = blank(48, 32);
  const gap = [0, 12, 24, 32][open];
  r.rect(0, 0, 48, 4, SD);
  r.rect(0, 28, 48, 4, SD);
  r.hline(0, 47, 0, SL);
  r.hline(0, 47, 28, SX, 0.5);
  r.hline(0, 47, 3, '#0a121b');
  r.rect(0, 0, 4, 32, SD);
  r.rect(44, 0, 4, 32, SD);
  r.vline(3, 0, 31, SL, 0.6);
  r.vline(44, 0, 31, '#0a121b');
  r.hline(4, 43, 4, CY, 0.2);
  r.rect(2, 26, 44, 2, '#0a121b');
  // indicator strip
  for (let i = 0; i < 6; i++) r.set(20 + i, 1, i === 2 ? AM : '#0d1a24', 0.9);
  if (gap < 32) {
    const panelW = 20 - gap / 2;
    const panels = [
      { x: 4, w: panelW, dir: 1 },
      { x: 44 - panelW, w: panelW, dir: -1 },
    ];
    for (const p of panels) {
      r.rect(p.x, 5, p.w, 21, '#1b3044');
      r.rect(p.x + 1, 5, p.w - 2, 19, '#223c53');
      r.hline(p.x + 2, p.x + p.w - 3, 8, '#182c3e');
      r.hline(p.x + 2, p.x + p.w - 3, 18, '#182c3e');
      const ex = p.dir === 1 ? p.x + p.w - 1 : p.x;
      r.vline(ex, 5, 25, '#0a121b');
      r.vline(ex + p.dir, 6, 24, '#304d66', 0.7);
      for (let i = 0; i < 3; i++) r.line(p.x + 3 + i, 23, p.x + 6 + i, 21, AM2, 0.45);
      r.rect(p.x + 3, 6, 5, 2, CY, 0.3);
    }
  }
  r.rect(0, 26, 48, 2, '#05070d', 0.4);
  return finish(r);
}

export function makeDoorH() {
  return [doorHFrame(0), doorHFrame(1), doorHFrame(2), doorHFrame(3)];
}

