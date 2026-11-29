// Dependency-free PNG encoder + pixel drawing helpers used to author the game's art.
// Everything here writes raw RGBA so the output is crisp, nearest-neighbour pixel art.
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/** Parse #rrggbb or #rgb into [r,g,b]. */
export function rgb(hex) {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function mix(a, b, t) {
  const A = typeof a === 'string' ? rgb(a) : a;
  const B = typeof b === 'string' ? rgb(b) : b;
  return [
    Math.round(A[0] + (B[0] - A[0]) * t),
    Math.round(A[1] + (B[1] - A[1]) * t),
    Math.round(A[2] + (B[2] - A[2]) * t),
  ];
}

export class Raster {
  constructor(w, h, fill = null) {
    this.w = w;
    this.h = h;
    this.data = new Uint8ClampedArray(w * h * 4);
    if (fill) this.rect(0, 0, w, h, fill);
  }

  idx(x, y) {
    return (y * this.w + x) * 4;
  }

  inside(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  /** Set a pixel using a hex color (or [r,g,b]) with optional alpha 0..1. */
  set(x, y, color, alpha = 1) {
    x |= 0;
    y |= 0;
    if (!this.inside(x, y) || alpha <= 0) return;
    const c = typeof color === 'string' ? rgb(color) : color;
    const i = this.idx(x, y);
    if (alpha >= 1) {
      this.data[i] = c[0];
      this.data[i + 1] = c[1];
      this.data[i + 2] = c[2];
      this.data[i + 3] = 255;
      return;
    }
    this.data[i] = c[0] * alpha + this.data[i] * (1 - alpha);
    this.data[i + 1] = c[1] * alpha + this.data[i + 1] * (1 - alpha);
    this.data[i + 2] = c[2] * alpha + this.data[i + 2] * (1 - alpha);
    this.data[i + 3] = Math.max(this.data[i + 3], Math.round(255 * alpha));
  }

  get(x, y) {
    if (!this.inside(x, y)) return null;
    const i = this.idx(x, y);
    return [this.data[i], this.data[i + 1], this.data[i + 2], this.data[i + 3]];
  }

  alphaAt(x, y) {
    if (!this.inside(x, y)) return 0;
    return this.data[this.idx(x, y) + 3];
  }

  rect(x, y, w, h, color, alpha = 1) {
    for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) this.set(xx, yy, color, alpha);
  }

  stroke(x, y, w, h, color, alpha = 1) {
    for (let xx = x; xx < x + w; xx++) {
      this.set(xx, y, color, alpha);
      this.set(xx, y + h - 1, color, alpha);
    }
    for (let yy = y; yy < y + h; yy++) {
      this.set(x, yy, color, alpha);
      this.set(x + w - 1, yy, color, alpha);
    }
  }

  /** Checkerboard dither fill, useful for gradients and grime. */
  dither(x, y, w, h, color, alpha, step = 2, offset = 0) {
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if ((xx + yy + offset) % step === 0) this.set(xx, yy, color, alpha);
      }
    }
  }

  hline(x0, x1, y, color, alpha = 1) {
    for (let x = x0; x <= x1; x++) this.set(x, y, color, alpha);
  }

  vline(x, y0, y1, color, alpha = 1) {
    for (let y = y0; y <= y1; y++) this.set(x, y, color, alpha);
  }

  line(x0, y0, x1, y1, color, alpha = 1) {
    x0 = Math.round(x0);
    y0 = Math.round(y0);
    x1 = Math.round(x1);
    y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx - dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, color, alpha);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 > -dy) {
        err -= dy;
        x += sx;
      }
      if (e2 < dx) {
        err += dx;
        y += sy;
      }
    }
  }

  disc(cx, cy, r, color, alpha = 1) {
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y <= r * r + r * 0.4) this.set(cx + x, cy + y, color, alpha);
      }
    }
  }

  ring(cx, cy, r, color, alpha = 1) {
    const steps = Math.max(12, Math.round(r * 8));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      this.set(Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r), color, alpha);
    }
  }

  ellipse(cx, cy, rx, ry, color, alpha = 1) {
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1.02) this.set(cx + x, cy + y, color, alpha);
      }
    }
  }

  /** Bakes a 1px dark outline around all opaque pixels. */
  outline(color = '#04070c', inside = false) {
    const original = new Uint8ClampedArray(this.data);
    const isSolid = (x, y) => this.inside(x, y) && original[(y * this.w + x) * 4 + 3] > 110;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const solid = isSolid(x, y);
        const nearEmpty =
          !isSolid(x - 1, y) || !isSolid(x + 1, y) || !isSolid(x, y - 1) || !isSolid(x, y + 1);
        if ((!inside && !solid && nearEmpty) || (inside && solid && nearEmpty)) {
          const c = rgb(color);
          const i = this.idx(x, y);
          this.data[i] = c[0];
          this.data[i + 1] = c[1];
          this.data[i + 2] = c[2];
          this.data[i + 3] = 255;
        }
      }
    }
  }

  /** Add a soft drop shadow beneath a sprite region. */
  shadow(cx, cy, rx, ry, alpha = 0.35) {
    for (let y = -ry; y <= ry; y++) {
      for (let x = -rx; x <= rx; x++) {
        const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
        if (d > 1) continue;
        const x0 = Math.round(cx + x);
        const y0 = Math.round(cy + y);
        if (!this.inside(x0, y0)) continue;
        const i = this.idx(x0, y0);
        const a = (1 - d) * alpha;
        this.data[i] = 4 * a + this.data[i] * (1 - a);
        this.data[i + 1] = 7 * a + this.data[i + 1] * (1 - a);
        this.data[i + 2] = 14 * a + this.data[i + 2] * (1 - a);
        this.data[i + 3] = Math.max(this.data[i + 3], Math.round(255 * a));
      }
    }
  }

  blit(src, dx, dy, { flipX = false, alpha = 1 } = {}) {
    for (let y = 0; y < src.h; y++) {
      for (let x = 0; x < src.w; x++) {
        const sx = flipX ? src.w - 1 - x : x;
        const c = src.get(sx, y);
        if (!c || c[3] === 0) continue;
        this.set(dx + x, dy + y, [c[0], c[1], c[2]], (c[3] / 255) * alpha);
      }
    }
  }

  /** Compose several frames horizontally into a spritesheet. */
  static sheet(frames) {
    const h = Math.max(...frames.map((f) => f.h));
    const w = frames.reduce((sum, f) => sum + f.w, 0);
    const out = new Raster(w, h);
    let ox = 0;
    for (const f of frames) {
      out.blit(f, ox, 0);
      ox += f.w;
    }
    return out;
  }

  /** Draw pixel art from an array of strings. */
  stamp(rows, map, ox = 0, oy = 0) {
    for (let y = 0; y < rows.length; y++) {
      const row = rows[y];
      for (let x = 0; x < row.length; x++) {
        const col = map[row[x]];
        if (col) this.set(ox + x, oy + y, col);
      }
    }
  }

  /** Nearest-neighbour upscale, used for preview contact sheets. */
  scaled(factor = 2) {
    const out = new Raster(this.w * factor, this.h * factor);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const c = this.get(x, y);
        if (!c || c[3] === 0) continue;
        for (let dy = 0; dy < factor; dy++) {
          for (let dx = 0; dx < factor; dx++) {
            out.set(x * factor + dx, y * factor + dy, [c[0], c[1], c[2]], c[3] / 255);
          }
        }
      }
    }
    return out;
  }

  png() {
    const raw = Buffer.alloc((this.w * 4 + 1) * this.h);
    let o = 0;
    for (let y = 0; y < this.h; y++) {
      raw[o++] = 0; // filter: none
      for (let x = 0; x < this.w * 4; x++) raw[o++] = this.data[y * this.w * 4 + x];
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(this.w, 0);
    ihdr.writeUInt32BE(this.h, 4);
    ihdr[8] = 8; // bit depth
    ihdr[9] = 6; // colour type RGBA
    const header = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    return Buffer.concat([
      header,
      chunk('IHDR', ihdr),
      chunk('IDAT', deflateSync(raw, { level: 9 })),
      chunk('IEND', Buffer.alloc(0)),
    ]);
  }

  write(path) {
    writeFileSync(path, this.png());
  }
}

// Deterministic RNG so regenerating art always produces identical output.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
