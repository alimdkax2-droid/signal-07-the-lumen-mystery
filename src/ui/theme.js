// Shared pixel UI helpers: chunky panels, labels and pixel-art buttons.
export const FONT_UI = 'Silkscreen';
export const FONT_BODY = 'Pixelify Sans';

export const UI = {
  ink: '#04070c',
  panel: 0x0a1622,
  panelDeep: 0x060e16,
  border: 0x2d4964,
  borderHi: 0x4fb4c6,
  cyan: '#7fe3e0',
  cyanDim: '#4fb4c6',
  amber: '#f2c069',
  amberDim: '#c98b3f',
  green: '#a8e39a',
  red: '#ef7b78',
  violet: '#dcc3ff',
  text: '#c8d4e0',
  textDim: '#7f93a8',
};

export function panel(scene, x, y, w, h, opts = {}) {
  const { alpha = 0.94, tone = 0x0a1622, border = 0x2d4964, accent = 0x4fb4c6 } = opts;
  const g = scene.add.graphics({ x: 0, y: 0 });
  g.fillStyle(tone, alpha);
  g.fillRect(x, y, w, h);
  // inner gradient sheen
  g.fillGradientStyle(tone, tone, 0x040a12, 0x040a12, 0.5);
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  g.lineStyle(1, border, 1);
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.lineStyle(1, 0x05090f, 0.9);
  g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  // accent corners
  g.fillStyle(accent, 0.9);
  const c = 4;
  g.fillRect(x + 2, y + 2, c, 1);
  g.fillRect(x + 2, y + 2, 1, c);
  g.fillRect(x + w - c - 2, y + 2, c, 1);
  g.fillRect(x + w - 3, y + 2, 1, c);
  g.fillRect(x + 2, y + h - 3, c, 1);
  g.fillRect(x + 2, y + h - c - 2, 1, c);
  g.fillRect(x + w - c - 2, y + h - 3, c, 1);
  g.fillRect(x + w - 3, y + h - c - 2, 1, c);
  g.setDepth(opts.depth ?? 10);
  return g;
}

export function label(scene, x, y, text, opts = {}) {
  const {
    size = 10,
    family = FONT_UI,
    color = UI.cyan,
    align = 'left',
    stroke = UI.ink,
    strokeThickness = 2,
    alpha = 1,
    wrap = 0,
    lineSpacing = 2,
    depth = 20,
    origin = [0, 0],
  } = opts;
  const style = {
    fontFamily: family,
    fontSize: `${size}px`,
    color,
    align,
    lineSpacing,
    stroke,
    strokeThickness,
    shadow: { offsetX: 1, offsetY: 1, color: '#010305', blur: 0, fill: true, stroke: true },
  };
  if (wrap) style.wordWrap = { width: wrap, useAdvancedWrap: true };
  const t = scene.add.text(x, y, text, style);
  t.setOrigin(origin[0], origin[1]);
  t.setDepth(depth);
  t.setAlpha(alpha);
  return t;
}

export function bar(scene, x, y, w, h, value, tone = 0x7fe3e0, bg = 0x081420) {
  const g = scene.add.graphics();
  g.fillStyle(bg, 1);
  g.fillRect(x, y, w, h);
  g.fillStyle(0x1b3145, 1);
  g.fillRect(x + 1, y + 1, w - 2, h - 2);
  const v = Math.round((w - 4) * Math.max(0, Math.min(1, value)));
  g.fillStyle(tone, 1);
  g.fillRect(x + 2, y + 2, v, h - 4);
  g.lineStyle(1, 0x2d4964, 0.9);
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  // segmented ticks
  g.fillStyle(0x040a12, 0.5);
  for (let i = 2; i < w - 2; i += 6) g.fillRect(x + i, y + 1, 1, h - 2);
  return g;
}

export function keycap(scene, x, y, key, opts = {}) {
  const size = opts.size ?? 11;
  const w = Math.max(14, key.length * 7 + 6);
  const g = scene.add.graphics();
  g.fillStyle(0x0c1a26, 1);
  g.fillRect(x, y, w, 13);
  g.lineStyle(1, 0x4fb4c6, 0.9);
  g.strokeRect(x + 0.5, y + 0.5, w - 1, 12);
  g.fillStyle(0x4fb4c6, 0.16);
  g.fillRect(x + 1, y + 1, w - 2, 2);
  g.setDepth(opts.depth ?? 21);
  const t = scene.add.text(x + w / 2, y + 6, key, {
    fontFamily: FONT_UI,
    fontSize: `${size}px`,
    color: '#c4fffa',
  });
  t.setOrigin(0.5, 0.5);
  t.setDepth((opts.depth ?? 21) + 1);
  return { g, t, w };
}
