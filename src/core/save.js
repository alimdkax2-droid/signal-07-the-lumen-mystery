// Persistent progress + settings. All gameplay decisions are validated here,
// and corrupt/outdated saves are rejected gracefully instead of crashing.
const SAVE_KEY = 'signal07.save.v1';
const SETTINGS_KEY = 'signal07.settings.v1';
export const SAVE_VERSION = 1;

export const DEFAULT_SETTINGS = {
  music: 0.65,
  sfx: 0.8,
  muted: false,
  reducedMotion: false,
  scanlines: true,
  fullscreen: false,
};

export function defaultState() {
  return {
    version: SAVE_VERSION,
    room: 'atrium',
    pos: null,
    mission: 1,
    flags: { power: false, authKey: false, truth: false },
    solved: { restore: false, compare: false, sequence: false },
    evidence: [],
    logs: [],
    ending: null,
    startedAt: Date.now(),
    playtime: 0,
    savedAt: null,
  };
}

function readJSON(key) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('[SIGNAL07] could not read', key, err);
    return null;
  }
}

function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('[SIGNAL07] could not write', key, err);
    return false;
  }
}

/** Merge unknown save shapes onto defaults so older saves still load. */
function coerceState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (raw.version !== SAVE_VERSION) return null;
  const base = defaultState();
  const flags = raw.flags && typeof raw.flags === 'object' ? raw.flags : {};
  const solved = raw.solved && typeof raw.solved === 'object' ? raw.solved : {};
  const roomOk = ['atrium', 'signal', 'corridor', 'bio', 'archive', 'core'].includes(raw.room);
  const state = {
    ...base,
    ...raw,
    room: roomOk ? raw.room : base.room,
    mission: Number.isFinite(raw.mission) ? Math.min(5, Math.max(1, raw.mission)) : 1,
    flags: {
      power: !!flags.power,
      authKey: !!flags.authKey,
      truth: !!flags.truth,
    },
    solved: {
      restore: !!solved.restore,
      compare: !!solved.compare,
      sequence: !!solved.sequence,
    },
    evidence: Array.isArray(raw.evidence) ? raw.evidence.filter((id) => typeof id === 'string') : [],
    logs: Array.isArray(raw.logs) ? raw.logs.filter((id) => typeof id === 'string') : [],
    playtime: Number.isFinite(raw.playtime) ? raw.playtime : 0,
    startedAt: Number.isFinite(raw.startedAt) ? raw.startedAt : Date.now(),
    ending: raw.ending === 'respond' || raw.ending === 'contain' ? raw.ending : null,
    pos:
      raw.pos && Number.isFinite(raw.pos.x) && Number.isFinite(raw.pos.y)
        ? { x: raw.pos.x, y: raw.pos.y }
        : null,
  };
  // integrity: flags must agree with solved puzzles
  if (state.solved.restore) state.flags.power = true;
  if (state.solved.compare) state.flags.authKey = true;
  if (state.solved.sequence) state.flags.truth = true;
  if (state.flags.truth) state.mission = Math.max(state.mission, 4);
  else if (state.flags.authKey) state.mission = Math.max(state.mission, 3);
  else if (state.flags.power) state.mission = Math.max(state.mission, 2);
  return state;
}

export class SaveManager {
  constructor() {
    this.settings = this.loadSettings();
    this.lastSaveAt = 0;
  }

  loadSettings() {
    const raw = readJSON(SETTINGS_KEY);
    if (!raw || typeof raw !== 'object') return { ...DEFAULT_SETTINGS };
    const out = { ...DEFAULT_SETTINGS };
    for (const key of Object.keys(DEFAULT_SETTINGS)) {
      const val = raw[key];
      if (typeof DEFAULT_SETTINGS[key] === 'number' && Number.isFinite(val)) {
        out[key] = Math.min(1, Math.max(0, val));
      } else if (typeof DEFAULT_SETTINGS[key] === 'boolean') {
        out[key] = !!val;
      }
    }
    return out;
  }

  saveSettings(patch = {}) {
    this.settings = { ...this.settings, ...patch };
    writeJSON(SETTINGS_KEY, this.settings);
    return this.settings;
  }

  hasSave() {
    return !!this.peek();
  }

  /** Read a save without applying it (for the title menu label). */
  peek() {
    return coerceState(readJSON(SAVE_KEY));
  }

  load() {
    const state = this.peek();
    if (!state) return null;
    return state;
  }

  save(state) {
    const payload = { ...state, version: SAVE_VERSION, savedAt: Date.now() };
    const ok = writeJSON(SAVE_KEY, payload);
    if (ok) this.lastSaveAt = Date.now();
    return ok;
  }

  clear() {
    try {
      localStorage.removeItem(SAVE_KEY);
    } catch (err) {
      console.warn('[SIGNAL07] could not clear save', err);
    }
  }
}

export const saveManager = new SaveManager();
