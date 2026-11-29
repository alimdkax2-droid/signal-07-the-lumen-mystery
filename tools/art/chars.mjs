// Character sprites + dialogue portraits. The player is a 16x24 junior researcher;
// PIP is a 16x16 floating research assistant. Sheets are laid out in fixed grids.
import { Raster, mix } from '../png.mjs';
import { P, drawText } from './common.mjs';

const INK = P.ink;
const SKIN = P.skin2;
const SKIN_D = P.skin1;
const SKIN_DD = '#8a5a44';
const HAIR = '#3b2b30';
const HAIR_HI = '#5c4249';
const JACKET = P.cyan1;
const JACKET_HI = P.cyan2;
const JACKET_D = P.cyan0;
const PANTS = '#1b2b3f';
const PANTS_D = '#111d2b';
const BOOT = '#0e1825';
const BOOT_HI = '#2b3b4e';
const GLOVE = P.steel2;
const AMBER = P.amber2;
const CY3 = P.cyan4;

function drawPlayerBody(r, dir, pose) {
  const bob = pose.bob || 0;
  const y = 2 + bob;
  const swing = pose.legSwing || 0;
  const armSwing = pose.armSwing || 0;

  if (dir === 'down' || dir === 'up') {
    const lFoot = swing > 0 ? 0 : 1;
    const rFoot = swing < 0 ? 0 : 1;
    r.rect(5, y + 15, 2, 6 - lFoot, PANTS);
    r.rect(9, y + 15, 2, 6 - rFoot, PANTS);
    r.rect(5, y + 15, 1, 6 - lFoot, PANTS_D);
    r.rect(9, y + 15, 1, 6 - rFoot, PANTS_D);
    r.rect(4, y + 20 - lFoot, 3, 2, BOOT);
    r.rect(9, y + 20 - rFoot, 3, 2, BOOT);
    r.hline(4, 6, y + 20 - lFoot, BOOT_HI, 0.6);
    r.hline(9, 11, y + 20 - rFoot, BOOT_HI, 0.6);

    r.rect(4, y + 8, 8, 7, JACKET);
    r.hline(4, 11, y + 8, JACKET_HI, 0.9);
    r.vline(4, y + 9, y + 14, JACKET_HI, 0.35);
    r.vline(11, y + 9, y + 14, JACKET_D);
    r.rect(7, y + 8, 2, 7, JACKET_D);
    r.hline(7, 8, y + 8, '#0f3a4a');
    r.set(6, y + 10, AMBER);
    r.set(6, y + 11, P.amber1);
    r.rect(4, y + 14, 8, 1, '#0d1a24');
    r.set(6, y + 14, '#4e7893', 0.8);

    r.rect(7, y + 7, 2, 2, SKIN_D);
    r.rect(5, y + 3, 6, 6, SKIN);
    r.hline(5, 10, y + 3, SKIN);
    r.rect(5, y + 8, 6, 1, SKIN_D);
    r.rect(4, y + 2, 8, 3, HAIR);
    r.rect(4, y + 2, 1, 4, HAIR);
    r.rect(11, y + 2, 1, 4, HAIR);
    r.hline(5, 10, y + 2, HAIR_HI, 0.6);
    r.rect(10, y + 4, 2, 1, CY3);
    r.set(10, y + 5, P.cyan2, 0.8);

    if (dir === 'down') {
      r.set(6, y + 5, '#2a1c22');
      r.set(9, y + 5, '#2a1c22');
      r.set(7, y + 6, SKIN_D, 0.7);
      r.set(8, y + 7, SKIN_DD, 0.6);
      r.set(7, y + 8, '#0f3a4a');
      r.set(8, y + 8, '#0f3a4a');
    } else {
      r.rect(4, y + 4, 8, 5, HAIR);
      r.hline(5, 10, y + 4, HAIR_HI, 0.5);
      r.rect(4, y + 8, 8, 1, SKIN_D, 0.5);
      r.rect(4, y + 9, 8, 6, P.steel1);
      r.rect(5, y + 10, 6, 4, P.steel2);
      r.rect(7, y + 10, 2, 3, P.cyan0);
      r.set(7, y + 10, P.cyan3, 0.9);
      r.set(8, y + 12, P.cyan2, 0.7);
      r.rect(4, y + 9, 1, 6, '#0f1d2a');
      r.rect(11, y + 9, 1, 6, '#0f1d2a');
      r.hline(4, 11, y + 15, AMBER, 0.35);
    }

    if (pose.armReach) {
      r.rect(3, y + 9, 2, 4, JACKET);
      r.rect(12, y + 9, 2, 5, JACKET);
      r.rect(12, y + 13, 2, 2, GLOVE);
    } else {
      const la = Math.max(0, armSwing);
      const ra = Math.max(0, -armSwing);
      r.rect(3, y + 9 + la, 2, 5, JACKET);
      r.rect(11, y + 9 + ra, 2, 5, JACKET);
      r.rect(3, y + 13 + la, 2, 2, GLOVE);
      r.rect(11, y + 13 + ra, 2, 2, GLOVE);
      r.hline(3, 4, y + 9 + la, JACKET_HI, 0.6);
      r.hline(11, 12, y + 9 + ra, JACKET_HI, 0.6);
    }
  } else {
    r.rect(10, y + 9, 3, 6, P.steel1);
    r.rect(10, y + 10, 2, 3, P.steel2);
    r.set(11, y + 10, P.cyan3, 0.9);
    r.rect(10, y + 15, 3, 1, AMBER, 0.3);
    const stride = pose.legSwing || 0;
    r.rect(5 + stride, y + 15, 2, 6, PANTS);
    r.rect(8 - stride, y + 15, 2, 6, PANTS);
    r.rect(4 + stride, y + 20, 3, 2, BOOT);
    r.rect(8 - stride, y + 20, 3, 2, BOOT);
    r.hline(4 + stride, 6 + stride, y + 20, BOOT_HI, 0.5);
    r.rect(4, y + 8, 7, 7, JACKET);
    r.hline(4, 10, y + 8, JACKET_HI, 0.9);
    r.vline(4, y + 9, y + 14, JACKET_HI, 0.3);
    r.vline(10, y + 9, y + 14, JACKET_D);
    r.set(6, y + 10, AMBER);
    r.rect(4, y + 14, 7, 1, '#0d1a24');
    if (pose.armReach) {
      r.rect(3, y + 9, 4, 2, JACKET);
      r.rect(2, y + 11, 3, 2, GLOVE);
      r.set(2, y + 11, SKIN_D);
    } else {
      const as = Math.max(0, armSwing) - Math.max(0, -armSwing);
      r.rect(4 + as, y + 10, 2, 5, JACKET);
      r.rect(4 + as, y + 14, 2, 2, GLOVE);
    }
    r.rect(4, y + 3, 6, 6, SKIN);
    r.rect(6, y + 2, 5, 3, HAIR);
    r.rect(9, y + 4, 2, 5, HAIR);
    r.hline(6, 9, y + 2, HAIR_HI, 0.55);
    r.set(4, y + 5, SKIN_D, 0.8);
    r.set(5, y + 5, '#2a1c22');
    r.rect(6, y + 8, 3, 1, SKIN_D);
    r.rect(5, y + 3, 3, 1, CY3, 0.9);
    r.set(8, y + 4, P.cyan2, 0.7);
    r.rect(7, y + 8, 2, 1, SKIN_D);
  }
}

function playerFrame(dir, pose) {
  const r = new Raster(16, 24);
  r.shadow(8, 22, 5, 1, 0.4);
  drawPlayerBody(r, dir, pose);
  r.outline(INK);
  return r;
}

/** 8 columns x 4 rows: idle, idle-b, walk 0..3, interact, inspect. */
export function makePlayerSheet() {
  const poses = [
    { bob: 0 },
    { bob: 1 },
    { legSwing: 1, armSwing: -1, bob: 0 },
    { legSwing: 0, armSwing: 0, bob: 1 },
    { legSwing: -1, armSwing: 1, bob: 0 },
    { legSwing: 0, armSwing: 0, bob: 1 },
    { armReach: true, bob: 0 },
    { armReach: true, bob: 1 },
  ];
  const dirs = ['down', 'up', 'left', 'right'];
  const sheet = new Raster(16 * poses.length, 24 * dirs.length);
  dirs.forEach((dir, row) => {
    poses.forEach((pose, col) => {
      let frame;
      if (dir === 'right') {
        const left = playerFrame('left', pose);
        frame = new Raster(16, 24);
        frame.blit(left, 0, 0, { flipX: true });
      } else {
        frame = playerFrame(dir, pose);
      }
      sheet.blit(frame, col * 16, row * 24);
    });
  });
  return sheet;
}

// --- PIP -------------------------------------------------------------------
const EYE = P.cyan3;
const EYE_D = P.cyan2;

function pipFrame(kind) {
  const r = new Raster(16, 16);
  const bob = kind === 'talk2' ? 1 : 0;
  const cy = 8 + bob;
  // antenna
  r.vline(8, cy - 6, cy - 4, P.steel3);
  r.set(8, cy - 7, kind === 'think' ? P.amber3 : P.amber1);
  if (kind === 'think') {
    r.set(9, cy - 8, P.amber2, 0.8);
    r.set(10, cy - 7, P.amber3, 0.6);
  }
  if (kind === 'surprise') {
    r.set(7, cy - 8, P.amber2, 0.6);
    r.set(8, cy - 8, P.amber3);
  }
  // fins
  const finOut = kind === 'surprise' ? 1 : 0;
  r.rect(1 - finOut, cy - 2, 2, 3, P.steel2);
  r.rect(13 + finOut, cy - 2, 2, 3, P.steel2);
  r.set(1 - finOut, cy - 2, P.steel3);
  r.set(13 + finOut, cy - 2, P.steel3);
  // body shell
  r.ellipse(8, cy, 6, 4, P.steel1);
  r.ellipse(8, cy - 1, 5, 3, P.steel2);
  r.hline(4, 11, cy - 4, P.steel3, 0.8);
  r.hline(4, 11, cy + 3, '#0c1722', 0.9);
  r.ellipse(8, cy + 3, 5, 1, P.steel0);
  r.ellipse(8, cy, 4, 3, '#0a1a24');
  // eye states
  if (kind === 'low') {
    r.rect(6, cy - 1, 4, 1, P.cyan0, 0.8);
    r.set(6, cy, P.cyan1, 0.5);
  } else if (kind === 'surprise') {
    r.disc(8, cy, 2, EYE, 0.95);
    r.set(8, cy, '#ffffff');
    r.set(6, cy - 1, P.cyan4, 0.7);
  } else if (kind === 'think') {
    r.rect(6, cy - 1, 3, 1, EYE_D);
    r.set(10, cy - 1, P.cyan1, 0.8);
  } else if (kind === 'blink') {
    r.rect(6, cy, 4, 1, EYE_D, 0.8);
  } else {
    r.ellipse(8, cy, 2, 2, EYE_D, 0.9);
    r.rect(8, cy - 1, 1, 2, EYE, 1);
    r.set(7, cy - 1, '#ffffff', 0.9);
  }
  // speaker / mouth
  if (kind === 'talk1' || kind === 'talk2') {
    r.hline(6, 9, cy + 2, P.cyan1, 0.9);
    if (kind === 'talk2') r.hline(7, 8, cy + 3, P.cyan1, 0.6);
  } else {
    for (let i = 0; i < 3; i++) r.set(6 + i * 2, cy + 2, P.steel3, 0.6);
  }
  // thruster
  const glow = kind === 'low' ? 0.15 : kind === 'surprise' ? 0.9 : 0.55;
  r.hline(6, 9, cy + 5, P.cyan2, glow * 0.4);
  r.hline(7, 8, cy + 6, P.cyan3, glow * 0.5);
  r.set(8, cy + 6, P.cyan4, glow);
  r.set(4, cy + 1, kind === 'low' ? P.amber0 : P.amber1, 0.8);
  r.set(11, cy + 1, P.cyan1, 0.7);
  if (kind === 'scan') {
    r.vline(8, cy + 4, 15, P.cyan2, 0.28);
    r.vline(9, cy + 5, 15, P.cyan2, 0.14);
  }
  r.outline(INK);
  return r;
}

export function makePipSheet() {
  const kinds = ['idle', 'blink', 'talk1', 'talk2', 'think', 'surprise', 'scan', 'low'];
  const sheet = new Raster(16 * kinds.length, 16);
  kinds.forEach((kind, i) => sheet.blit(pipFrame(kind), i * 16, 0));
  return sheet;
}

// --- PORTRAITS --------------------------------------------------------------
const PW = 48;
const PH = 48;

function portraitBase(tone, tint = '#081420') {
  const r = new Raster(PW, PH, tint);
  for (let y = 0; y < PH; y++) {
    for (let x = 0; x < PW; x++) {
      const d = Math.hypot(x - 24, y - 26) / 30;
      if (d < 1) r.set(x, y, mix(tone, tint, d * 0.8), 0.55);
    }
  }
  for (let y = 0; y < PH; y += 3) r.hline(0, PW - 1, y, '#000000', 0.12);
  r.stroke(0, 0, PW, PH, '#2d4964', 0.9);
  r.stroke(1, 1, PW - 2, PH - 2, '#05070d', 0.7);
  return r;
}

function playerPortrait() {
  const r = portraitBase('#123247', '#071019');
  // shoulders
  r.rect(5, 37, 38, 11, JACKET);
  r.rect(5, 37, 38, 2, JACKET_HI);
  r.rect(5, 44, 38, 4, JACKET_D);
  r.rect(21, 37, 6, 11, '#0e3444');
  r.rect(30, 40, 5, 2, AMBER);
  r.rect(6, 40, 3, 5, JACKET_D);
  // neck
  r.rect(19, 31, 10, 7, SKIN_D);
  r.rect(20, 31, 8, 5, SKIN);
  // head
  r.rect(14, 10, 20, 22, SKIN);
  r.rect(14, 10, 20, 2, mix(SKIN, '#ffffff', 0.2));
  r.rect(13, 13, 1, 14, SKIN_D);
  r.rect(34, 13, 1, 14, SKIN_D);
  r.rect(16, 30, 16, 2, SKIN_D);
  r.rect(18, 32, 12, 1, SKIN_DD, 0.6);
  // hair
  r.rect(12, 6, 24, 7, HAIR);
  r.rect(11, 10, 4, 11, HAIR);
  r.rect(33, 10, 4, 11, HAIR);
  r.rect(15, 7, 18, 2, HAIR_HI, 0.6);
  r.rect(12, 6, 2, 4, HAIR);
  r.rect(34, 6, 2, 4, HAIR);
  r.set(17, 10, HAIR_HI, 0.7);
  r.set(30, 9, HAIR_HI, 0.5);
  // eyes
  r.rect(18, 19, 4, 2, '#0c141c');
  r.rect(26, 19, 4, 2, '#0c141c');
  r.set(18, 19, '#e6f3f7', 0.8);
  r.set(26, 19, '#e6f3f7', 0.8);
  r.rect(17, 17, 6, 1, HAIR, 0.6);
  r.rect(25, 17, 6, 1, HAIR, 0.6);
  // nose / mouth
  r.rect(23, 22, 2, 3, SKIN_D);
  r.rect(21, 27, 7, 1, '#8a5a44');
  r.set(24, 27, '#5b3a2e');
  // visor on forehead
  r.rect(15, 13, 18, 3, '#123040');
  r.rect(15, 13, 18, 1, CY3);
  r.rect(17, 14, 6, 1, P.cyan2, 0.8);
  r.rect(15, 13, 2, 3, P.steel2);
  r.rect(31, 13, 2, 3, P.steel2);
  // ear comm
  r.rect(12, 20, 3, 5, P.steel2);
  r.set(13, 21, P.cyan3);
  r.set(12, 22, P.amber2, 0.7);
  // rim light
  r.vline(35, 12, 30, P.cyan1, 0.35);
  r.vline(36, 14, 28, P.cyan1, 0.15);
  r.outline(INK);
  return r;
}

function pipPortrait() {
  const r = portraitBase('#0e2b34', '#050e14');
  // chassis
  r.ellipse(24, 26, 17, 14, P.steel1);
  r.ellipse(24, 24, 16, 12, P.steel2);
  r.ellipse(24, 20, 13, 8, P.steel3, 0.35);
  r.hline(12, 36, 13, P.steel3, 0.7);
  r.ellipse(24, 34, 15, 4, P.steel0);
  // fins
  r.rect(3, 22, 5, 8, P.steel2);
  r.rect(40, 22, 5, 8, P.steel2);
  r.rect(3, 22, 5, 1, P.steel3);
  r.rect(40, 22, 5, 1, P.steel3);
  r.set(4, 26, AMBER, 0.8);
  r.set(43, 26, P.cyan2, 0.8);
  // face plate
  r.ellipse(24, 26, 12, 9, '#081820');
  r.ellipse(24, 26, 10, 7, '#0b2430');
  // eye
  r.ellipse(24, 25, 6, 6, P.cyan1, 0.9);
  r.ellipse(24, 25, 4, 4, CY3);
  r.ellipse(24, 25, 2, 2, '#ffffff');
  r.set(22, 23, '#ffffff');
  r.set(25, 27, P.cyan2, 0.7);
  r.ring(24, 25, 8, P.cyan1, 0.25);
  // speaker
  for (let i = 0; i < 4; i++) r.rect(19 + i * 3, 33, 2, 1, P.cyan1, 0.7);
  // antenna
  r.rect(23, 4, 2, 8, P.steel3);
  r.disc(24, 4, 2, AMBER);
  r.disc(24, 4, 1, P.amber3);
  r.ring(24, 4, 4, AMBER, 0.25);
  // thruster glow
  for (let i = 0; i < 3; i++) r.hline(19 + i * 2, 29 - i * 2, 39 + i, P.cyan2, 0.4 - i * 0.1);
  r.outline(INK);
  return r;
}

export function makePortraits() {
  return { player: playerPortrait(), pip: pipPortrait(), lumen: lumenPortrait(), voss: vossPortrait() };
}

function vossPortrait() {
  const r = portraitBase('#2a1c40', '#0a0714');
  // hologram scanlines
  for (let y = 2; y < 46; y += 3) r.hline(2, 45, y, '#b394e8', 0.12);
  // shoulders / lab coat
  r.rect(6, 38, 36, 9, '#d8d2e8');
  r.rect(6, 44, 36, 3, '#a8a0bc');
  r.rect(18, 38, 12, 10, '#7fe3e0', 0.65);
  r.rect(20, 39, 8, 8, '#0e2230');
  r.set(24, 43, '#c4fffa');
  // neck
  r.rect(20, 32, 8, 6, '#c8b6d8');
  // head
  r.rect(14, 10, 20, 23, '#e0d4ee');
  r.rect(14, 10, 20, 2, '#f4ecff');
  r.rect(13, 14, 1, 14, '#b8a4d0');
  r.rect(34, 14, 1, 14, '#b8a4d0');
  // hair / bun
  r.rect(12, 6, 24, 8, '#241a33');
  r.rect(11, 10, 4, 12, '#241a33');
  r.rect(33, 10, 4, 12, '#241a33');
  r.rect(20, 2, 8, 6, '#241a33');
  r.hline(14, 32, 7, '#4a3a72', 0.8);
  // glasses
  r.rect(17, 19, 6, 4, '#0a1520');
  r.rect(26, 19, 6, 4, '#0a1520');
  r.stroke(17, 19, 6, 4, '#7fe3e0', 0.9);
  r.stroke(26, 19, 6, 4, '#7fe3e0', 0.9);
  r.hline(23, 25, 20, '#7fe3e0', 0.8);
  r.set(19, 20, '#c4fffa');
  r.set(28, 20, '#c4fffa');
  // nose/mouth
  r.rect(24, 24, 1, 3, '#b8a4d0');
  r.rect(22, 29, 5, 1, '#8a7a9e');
  // hologram noise bands
  for (let i = 0; i < 5; i++) {
    const y = 14 + i * 7;
    r.rect(10, y, 28, 1, '#b394e8', 0.22);
    if (i % 2 === 0) r.rect(12 + i * 3, y + 1, 6, 1, '#7fe3e0', 0.18);
  }
  r.rect(0, 0, 1, 48, '#7fe3e0', 0.3);
  r.rect(47, 0, 1, 48, '#7fe3e0', 0.3);
  r.outline('#140c22');
  return r;
}

function lumenPortrait() {
  const r = portraitBase('#1b1230', '#070410');
  // field rings
  for (let rad = 6; rad < 36; rad += 7) {
    for (let a = 0; a < Math.PI * 2; a += 0.09) {
      r.set(Math.round(24 + Math.cos(a) * rad), Math.round(25 + Math.sin(a) * rad * 0.7), P.violet2, 0.12);
    }
  }
  // crystal body
  for (let y = -16; y <= 14; y++) {
    const w = Math.max(1, Math.round(9 * (1 - Math.abs(y) / 18)));
    for (let x = -w; x <= w; x++) {
      const t = Math.abs(x) / Math.max(1, w);
      r.set(24 + x, 25 + y, mix('#4a3a72', '#c4fffa', 1 - t * 0.4), 0.7);
    }
  }
  // inner light
  r.disc(24, 25, 4, '#e2d2ff', 0.75);
  r.disc(24, 25, 2, '#ffffff');
  // signal shutter "eyes"
  r.rect(18, 22, 5, 2, '#e2d2ff', 0.9);
  r.rect(26, 22, 5, 2, '#e2d2ff', 0.9);
  r.rect(18, 26, 13, 1, '#7fe3e0', 0.5);
  // orbit shards
  for (let i = 0; i < 8; i++) {
    const a = i * 1.4;
    const x = Math.round(24 + Math.cos(a) * (15 + (i % 3) * 3));
    const y = Math.round(25 + Math.sin(a) * (10 + (i % 2) * 4));
    r.set(x, y, i % 2 ? '#7fe3e0' : '#dcc3ff', 0.8);
  }
  // scanline veil
  for (let y = 1; y < 48; y += 3) r.hline(1, 46, y, '#05030c', 0.14);
  r.outline('#0c0818');
  return r;
}
