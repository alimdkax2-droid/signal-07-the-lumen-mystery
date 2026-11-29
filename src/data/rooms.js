// ---------------------------------------------------------------------------
// STATION 07 world data.
// Layouts are authored with a tiny declarative builder so wall thickness and
// doorways can never drift out of alignment. Solid chars: # ~ = x (space is void)
// Walkable: . , : h D
// ---------------------------------------------------------------------------

export const TILE = 16;

const SOLID = new Set(['#', '~', '=', 'x', ' ']);

export function isSolidChar(ch) {
  return SOLID.has(ch);
}

function makeRoom({ id, name, subtitle, theme, w, h, music = 'station' }) {
  const grid = Array.from({ length: h }, () => Array(w).fill('#'));
  const api = {
    id,
    w,
    h,
    grid,
    set(x, y, ch) {
      if (x >= 0 && y >= 0 && x < w && y < h) grid[y][x] = ch;
      return api;
    },
    fill(x, y, ww, hh, ch) {
      for (let yy = y; yy < y + hh; yy++) for (let xx = x; xx < x + ww; xx++) api.set(xx, yy, ch);
      return api;
    },
    floor(x, y, ww, hh, ch = '.') {
      return api.fill(x, y, ww, hh, ch);
    },
    /** Carve a doorway gap (walkable) into a wall. */
    door(x, y, ww = 1, hh = 1) {
      return api.fill(x, y, ww, hh, 'D');
    },
    rows() {
      return grid.map((r) => r.join(''));
    },
  };
  return {
    id,
    name,
    subtitle,
    theme,
    w,
    h,
    music,
    build: api,
    layout: null, // filled below
    rows: null,
  };
}

// --- ATRIUM -----------------------------------------------------------------
const atrium = makeRoom({
  id: 'atrium',
  name: 'ATRIUM',
  subtitle: 'STATION 07 · RECEPTION',
  theme: 'atrium',
  w: 36,
  h: 18,
  music: 'station',
});
atrium.build
  .floor(2, 2, 32, 14)
  .fill(3, 0, 30, 2, '~')
  .fill(11, 0, 1, 2, '#')
  .fill(24, 0, 1, 2, '#')
  .set(7, 6, '#')
  .set(28, 6, '#')
  .set(7, 13, '#')
  .set(28, 13, '#')
  .fill(13, 14, 10, 1, ',')
  .fill(16, 15, 4, 3, '=')
  .fill(17, 8, 2, 1, ',')
  .door(0, 8, 2, 2)
  .door(34, 8, 2, 2);

// --- SIGNAL LAB -------------------------------------------------------------
const signal = makeRoom({
  id: 'signal',
  name: 'SIGNAL LAB',
  subtitle: 'LAB A · SPECTRAL ANALYSIS',
  theme: 'signal',
  w: 40,
  h: 22,
});
signal.build
  .floor(2, 2, 36, 18)
  .fill(6, 0, 28, 2, '~')
  .fill(19, 0, 1, 2, '#')
  .fill(2, 7, 1, 4, '#')
  .fill(2, 15, 2, 4, '#')
  .fill(26, 2, 10, 1, ',')
  .fill(7, 18, 8, 2, ':')
  .fill(30, 16, 6, 2, ':')
  .set(10, 12, '#')
  .set(24, 12, '#')
  .door(38, 11, 2, 2);

// --- CORRIDOR ---------------------------------------------------------------
const corridor = makeRoom({
  id: 'corridor',
  name: 'SPINE CORRIDOR',
  subtitle: 'CONNECTION TUNNEL · LEVEL 2',
  theme: 'corridor',
  w: 46,
  h: 18,
  music: 'corridor',
});
corridor.build
  .floor(2, 2, 42, 14)
  .fill(2, 8, 42, 2, 'h')
  .fill(8, 2, 2, 3, '#')
  .fill(36, 2, 2, 3, '#')
  .fill(8, 13, 2, 3, '#')
  .fill(36, 13, 2, 3, '#')
  .fill(23, 2, 1, 2, '#')
  .fill(23, 14, 1, 2, '#')
  .door(0, 8, 2, 2)
  .door(31, 0, 2, 2)
  .door(44, 8, 2, 2)
  .door(14, 16, 2, 2);

// --- BIO LAB ----------------------------------------------------------------
const bio = makeRoom({
  id: 'bio',
  name: 'BIO LAB',
  subtitle: 'LAB B · LIVING SYSTEMS',
  theme: 'bio',
  w: 38,
  h: 20,
});
bio.build
  .floor(2, 2, 34, 16)
  .fill(10, 0, 18, 2, '~')
  .fill(18, 0, 1, 2, '#')
  .fill(2, 6, 1, 5, '#')
  .fill(2, 14, 1, 4, '#')
  .fill(30, 2, 6, 1, ':')
  .fill(6, 16, 8, 2, ':')
  .fill(24, 11, 2, 1, ',')
  .fill(30, 9, 1, 4, '#')
  .set(9, 10, '#')
  .set(23, 6, '#')
  .door(19, 18, 2, 2);

// --- ARCHIVE ----------------------------------------------------------------
const archive = makeRoom({
  id: 'archive',
  name: 'ARCHIVE',
  subtitle: 'LUMEN NETWORK · RECORDS',
  theme: 'archive',
  w: 36,
  h: 18,
  music: 'archive',
});
archive.build
  .floor(2, 2, 32, 14)
  .fill(12, 0, 4, 2, '~')
  .fill(11, 5, 1, 3, '#')
  .fill(11, 12, 1, 3, '#')
  .fill(20, 5, 1, 3, '#')
  .fill(20, 12, 1, 3, '#')
  .fill(18, 8, 6, 2, ',')
  .fill(28, 2, 6, 1, ':')
  .door(0, 9, 2, 2);

// --- CORE -------------------------------------------------------------------
const core = makeRoom({
  id: 'core',
  name: 'THE SILENCE',
  subtitle: 'CORE CHAMBER · RESTRICTED',
  theme: 'core',
  w: 30,
  h: 18,
  music: 'core',
});
core.build
  .floor(2, 2, 26, 14)
  .fill(4, 0, 6, 2, 'x')
  .fill(20, 0, 6, 2, 'x')
  .fill(2, 6, 2, 6, 'x')
  .fill(26, 6, 2, 6, 'x')
  .fill(9, 4, 12, 12, ',')
  .fill(12, 7, 6, 6, ':')
  .door(14, 0, 2, 2);

export const ROOMS = {};
for (const room of [atrium, signal, corridor, bio, archive, core]) {
  room.rows = room.build.rows();
  room.layout = room.rows;
  delete room.build.grid;
  ROOMS[room.id] = room;
}

export const START_ROOM = 'atrium';
export const START_POS = { x: 18 * TILE, y: 12.2 * TILE };
