// The playable station: builds rooms from data, wires interactions, doors,
// lighting, save points and mission progression.
import Phaser from 'phaser';
import { ROOMS, START_POS } from '../data/rooms.js';
import { PROPS, DOORS, LIGHTS, LOGS } from '../data/world.js';
import {
  MISSIONS,
  EVIDENCE,
  FLAVOR,
  HINTS,
  SCANS,
  MISSION1_SCRIPT,
  M1_TERMINAL_INTRO,
  M1_COMPLETE,
  M2_TERMINAL_INTRO,
  M2_COMPLETE,
  M3_TERMINAL_INTRO,
  M3_COMPLETE,
  CORE_SCRIPT,
  FINALE_CHOICES,
} from '../data/story.js';
import { Player } from '../entities/player.js';
import { Pip } from '../entities/pip.js';
import { audio } from '../core/audio.js';
import { saveManager, defaultState } from '../core/save.js';

const T = 16;
const PROP_TEXTURE = {
  desk: 'desk',
  terminal: 'terminal',
  widescreen: 'widescreen',
  console: 'console',
  chair: 'chair',
  rack: 'rack',
  tank: 'tank',
  shelf: 'shelf',
  plant: 'plant',
  crate: 'crate',
  save: 'save',
  gate: 'gate',
  core: 'core',
  log: 'log',
  emblem: 'emblem',
  wallpanel: 'wallpanel',
  labTable: 'labTable',
  bench: 'bench',
};

const LIGHT_TINT = {
  cyan: 0x7fe3e0,
  amber: 0xf2c069,
  green: 0x86e08a,
  violet: 0xb394e8,
  red: 0xe26a6e,
};

const ROOM_AMBIENT = {
  atrium: { tint: 0x4fb4c6, alpha: 0.05, dust: 0x9fdfe6 },
  signal: { tint: 0x4fb4c6, alpha: 0.06, dust: 0x7fe3e0 },
  corridor: { tint: 0x3a5f7d, alpha: 0.06, dust: 0x6f8fa8 },
  bio: { tint: 0x6fb96f, alpha: 0.05, dust: 0xa8e39a },
  archive: { tint: 0xf2c069, alpha: 0.05, dust: 0xe8c98f },
  core: { tint: 0xb394e8, alpha: 0.08, dust: 0xdcc3ff },
};

export class StationScene extends Phaser.Scene {
  constructor() {
    super('Station');
  }

  init(data) {
    this.payload = data || {};
    if (this.payload.state) {
      this.state = this.payload.state;
    } else if (!this.payload.newGame) {
      const loaded = saveManager.load();
      this.state = loaded || defaultState();
    } else {
      this.state = defaultState();
      saveManager.clear();
    }
    this.roomId = this.payload.roomId || this.state.room || 'atrium';
    if (!ROOMS[this.roomId]) this.roomId = 'atrium';
    this.spawn = this.payload.spawn || this.state.pos || null;
    this.entryMode = this.payload.entryMode || (this.payload.newGame ? 'new' : 'load');
    this.controlsEnabled = false;
    this.ui = null;
    this.uiReady = false;
    this.nearest = null;
    this.scanIndex = 0;
    this.hintIndex = 0;
    this.interactables = [];
    this.doors = [];
    this.lights = [];
    this.playtimeTimer = 0;
  }

  create() {
    this.state.room = this.roomId;
    const room = ROOMS[this.roomId];
    this.room = room;
    this.physics.world.setBounds(0, 0, room.w * T, room.h * T);

    this.bg = this.add.image(0, 0, `room-${this.roomId}`).setOrigin(0).setDepth(0);

    this.obstacles = this.physics.add.staticGroup();
    this.buildCollision();

    const spawn = this.spawn || (this.roomId === 'atrium' ? START_POS : { x: (room.w / 2) * T, y: (room.h / 2) * T });
    const spawnX = Math.round(spawn.x);
    const spawnY = Math.round(spawn.y);
    this.player = new Player(this, spawnX, spawnY);
    this.pip = new Pip(this, spawnX - 18, spawnY - 34);

    this.physics.add.collider(this.player.sprite, this.obstacles);
    this.physics.add.collider(this.player.sprite, this.obstacles);

    this.cameras.main.setBounds(0, 0, room.w * T, room.h * T);
    this.cameras.main.startFollow(this.player.sprite, true, 0.14, 0.14);
    this.cameras.main.setRoundPixels(true);
    this.cameras.main.fadeIn(320, 2, 4, 10);

    this.buildProps();
    this.buildDoors();
    this.buildLights();
    this.buildAtmosphere();

    this.input.keyboard.on('keydown', this.onKey, this);
    this.scene.launch('UI', { station: this, state: this.state });
    this.ui = this.scene.get('UI');

    this.registry.set('reducedMotion', saveManager.settings.reducedMotion);
    this.registry.set('scanlines', saveManager.settings.scanlines);
    this.registry.set('stationState', this.state);
    this.registry.events.on('changedata-reducedMotion', (parent, value) => {
      if (this.dustEmitter) {
        if (value) this.dustEmitter.stop();
        else this.dustEmitter.start();
      }
      if (this.shafts) this.shafts.forEach((s) => s.setVisible(!value));
    });
    this.saveOnExit = () => this.saveGame(true);
    window.addEventListener('beforeunload', this.saveOnExit);
    this.events.once('shutdown', () => {
      window.removeEventListener('beforeunload', this.saveOnExit);
    });

    audio.setMood(room.music || 'station');

    this.exposeDebugHelpers();
  }

  onUiReady() {
    if (this.uiReady) return;
    this.uiReady = true;
    this.ui.refreshHud(this.state);
    this.ui.setPrompt(null);
    this.ui.showRoomTitle(this.room.name, this.room.subtitle);

    if (this.entryMode === 'new') {
      this.player.setEnabled(false);
      this.pip.setAlpha(0);
      this.pip.flash('low', 4000);
      this.tweens.add({ targets: [this.pip.sprite, this.pip.glow], alpha: 1, duration: 900, delay: 500 });
      this.time.delayedCall(500, () => {
        this.ui.showDialogue(MISSION1_SCRIPT, {
          onComplete: () => {
            this.setControlsEnabled(true);
            this.ui.notifyMission(MISSIONS[1]);
            this.saveGame(true);
          },
        });
      });
    } else if (this.entryMode === 'resume' || this.entryMode === 'load') {
      this.setControlsEnabled(true);
      if (this.state.ending) {
        this.ui.toast('ARCHIVE RESTORED · INVESTIGATION COMPLETE', { icon: 'icon_star', tone: 'amber' });
      } else {
        this.ui.toast('ARCHIVE RESTORED', { icon: 'icon_record' });
        this.ui.notifyMission(MISSIONS[this.state.mission] || MISSIONS[1]);
      }
    } else {
      this.setControlsEnabled(true);
    }
    this.expireOldObjectives();
  }

  expireOldObjectives() {
    // If a save has progression flags but an older mission index, sync it.
    if (this.state.flags.truth) this.state.mission = Math.max(this.state.mission, 4);
    else if (this.state.flags.authKey) this.state.mission = Math.max(this.state.mission, 3);
    else if (this.state.flags.power) this.state.mission = Math.max(this.state.mission, 2);
  }

  buildCollision() {
    const rows = this.room.rows;
    const solidChars = new Set(['#', '~', '=', 'x', ' ']);
    for (let y = 0; y < rows.length; y++) {
      let start = -1;
      for (let x = 0; x <= this.room.w; x++) {
        const solid = x < this.room.w && solidChars.has(rows[y][x]);
        if (solid && start < 0) start = x;
        if (!solid && start >= 0) {
          const len = x - start;
          const zone = this.add.zone((start + len / 2) * T, (y + 0.5) * T, len * T, T);
          this.physics.add.existing(zone, true);
          this.obstacles.add(zone);
          start = -1;
        }
      }
    }
  }

  addSolidZone(x, y, w, h) {
    const zone = this.add.zone(x, y, w, h);
    this.physics.add.existing(zone, true);
    this.obstacles.add(zone);
    return zone;
  }

  buildProps() {
    const flavorTypes = {
      plant: 'plant',
      bench: 'bench',
      crate: 'crate',
      shelf: 'shelf',
      tank: 'tank',
      labTable: 'labTable',
      desk: 'desk',
    };
    for (const prop of PROPS) {
      if (prop.room !== this.roomId) continue;
      const tex = PROP_TEXTURE[prop.type] || 'crate';
      const px = prop.x * T;
      const py = prop.y * T;
      const sprite = this.add.sprite(px, py, tex);
      sprite.setOrigin(0.5, 1);
      sprite.setDepth(py);
      if (this.anims.exists(`prop-${tex}`)) sprite.play(`prop-${tex}`);
      if (prop.type === 'log') {
        sprite.setDepth(py + 1);
        const glow = this.add.image(px, py - 4, 'glowSmall');
        glow.setTint(0xf2c069);
        glow.setBlendMode(Phaser.BlendModes.ADD);
        glow.setAlpha(0.35);
        glow.setScale(0.3);
        glow.setDepth(py);
        this.tweens.add({
          targets: glow,
          alpha: 0.12,
          duration: 1200,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      if (prop.glow) {
        const tint = LIGHT_TINT[prop.glow] || 0x7fe3e0;
        const glow = this.add.image(px, py - sprite.height * 0.4, 'glowSmall');
        glow.setTint(tint);
        glow.setBlendMode(Phaser.BlendModes.ADD);
        glow.setAlpha(0.32);
        glow.setScale(Math.max(0.5, sprite.width / 42));
        glow.setDepth(890);
        this.tweens.add({
          targets: glow,
          alpha: 0.16,
          duration: 1600 + Math.random() * 900,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
      if (prop.solid) this.addSolidZone(px, py + prop.solid.oy, prop.solid.w, prop.solid.h);
      const action = prop.action || (flavorTypes[prop.type] ? `flavor:${flavorTypes[prop.type]}` : null);
      if (action) {
        this.interactables.push({
          id: prop.id,
          kind: 'prop',
          label: prop.name || prop.type.toUpperCase(),
          action,
          x: px,
          y: py - 10,
          radius: Math.max(24, sprite.width * 0.35),
          sprite,
          prop,
        });
      }
    }
  }


  buildDoors() {
    for (const def of Object.values(DOORS)) {
      if (def.room !== this.roomId) continue;
      const tex = def.orient === 'v' ? 'door_v' : 'door_h';
      const x = def.x * T;
      const y = def.y * T;
      const sprite = this.add.sprite(x, y, tex, 0);
      sprite.setOrigin(0.5, 1);
      sprite.setDepth(y);
      const bodyY = def.orient === 'v' ? y - 24 : y - 16;
      const bodyW = def.orient === 'v' ? 12 : 26;
      const bodyH = def.orient === 'v' ? 26 : 14;
      this.addSolidZone(x, bodyY, bodyW, bodyH);

      const lock = this.add.graphics();
      lock.setDepth(sprite.depth + 3);
      const ly = def.orient === 'v' ? y - 30 : y - 22;
      lock.fillStyle(0x5c2530, 1);
      lock.fillRect(x - 5, ly + 3, 10, 8);
      lock.lineStyle(1, 0xe26a6e, 1);
      lock.strokeRect(x - 4.5, ly + 3.5, 9, 7);
      lock.lineStyle(2, 0xe26a6e, 1);
      lock.beginPath();
      lock.arc(x, ly + 3, 3, Math.PI, 0, false);
      lock.strokePath();
      lock.fillStyle(0xef7b78, 1);
      lock.fillRect(x - 1, ly + 6, 2, 3);
      const lockGlow = this.add.image(x, ly + 6, 'glowSmall');
      lockGlow.setTint(0xe26a6e);
      lockGlow.setBlendMode(Phaser.BlendModes.ADD);
      lockGlow.setAlpha(0.4);
      lockGlow.setScale(0.45);
      lockGlow.setDepth(sprite.depth + 2);

      const door = { def, sprite, lock, lockGlow, locked: false };
      this.doors.push(door);
      this.refreshDoor(door);
      this.interactables.push({
        id: def.id,
        kind: 'door',
        label: def.name,
        action: 'door',
        x,
        y: bodyY,
        radius: 34,
        door,
      });
    }
  }

  refreshDoor(door) {
    const needs = door.def.requires;
    const locked = !!needs && !this.state.flags[needs];
    door.locked = locked;
    door.sprite.setTint(locked ? 0x8fa3b5 : 0xffffff);
    door.lock.setVisible(locked);
    door.lockGlow.setVisible(locked);
  }

  refreshDoors() {
    for (const door of this.doors) this.refreshDoor(door);
  }

  buildLights() {
    for (const l of LIGHTS) {
      if (l.room !== this.roomId) continue;
      const tint = LIGHT_TINT[l.color] || 0x7fe3e0;
      const img = this.add.image(l.x * T, l.y * T, 'glow');
      img.setTint(tint);
      img.setBlendMode(Phaser.BlendModes.ADD);
      img.setAlpha(l.intensity * 0.3);
      img.setScale(l.radius / 64);
      img.setDepth(900);
      this.lights.push({
        img,
        base: l.intensity * 0.3,
        flicker: !!l.flicker,
        phase: Math.random() * Math.PI * 2,
        x: l.x * T,
        y: l.y * T,
      });
      if (!this.registry.get('reducedMotion')) {
        this.tweens.add({
          targets: img,
          scale: img.scale * 1.06,
          duration: 2400 + Math.random() * 1800,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }
  }

  buildAtmosphere() {
    const amb = ROOM_AMBIENT[this.roomId] || ROOM_AMBIENT.corridor;
    this.tintOverlay = this.add.rectangle(0, 0, 512, 288, amb.tint, amb.alpha).setOrigin(0);
    this.tintOverlay.setScrollFactor(0);
    this.tintOverlay.setBlendMode(Phaser.BlendModes.ADD);
    this.tintOverlay.setDepth(938);

    this.vignette = this.add.image(0, 0, 'vignette').setOrigin(0);
    this.vignette.setScrollFactor(0);
    this.vignette.setAlpha(0.82);
    this.vignette.setDepth(950);

    this.scanlines = this.add.tileSprite(0, 0, 512, 288, 'scanlines').setOrigin(0);
    this.scanlines.setScrollFactor(0);
    this.scanlines.setAlpha(saveManager.settings.scanlines ? 0.4 : 0);
    this.scanlines.setDepth(960);

    // cool light shafts falling from the window band
    if (!this.registry.get('reducedMotion') && ['atrium', 'signal', 'bio', 'archive'].includes(this.roomId)) {
      const windowRow = this.room.rows[1] || '';
      for (let x = 3; x < this.room.w - 3; x += 5) {
        if (windowRow[x] !== '~') continue;
        const shaft = this.add.image(x * T + 8, 30, 'shaft');
        shaft.setOrigin(0.5, 0);
        shaft.setTint(amb.tint);
        shaft.setBlendMode(Phaser.BlendModes.ADD);
        shaft.setAlpha(0.1 + Math.random() * 0.05);
        shaft.setScale(1.15, 0.9 + Math.random() * 0.25);
        shaft.setDepth(855);
        this.shafts = this.shafts || [];
        this.shafts.push(shaft);
        this.tweens.add({
          targets: shaft,
          alpha: shaft.alpha * 0.55,
          duration: 2600 + Math.random() * 2200,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }

    if (!this.registry.get('reducedMotion')) {
      this.dustEmitter = this.add.particles(0, 0, 'dust', {
        x: { min: 0, max: this.room.w * T },
        y: { min: 0, max: this.room.h * T },
        lifespan: { min: 4000, max: 9000 },
        speedX: { min: -4, max: 4 },
        speedY: { min: -7, max: -2 },
        scale: { start: 0.7, end: 0 },
        alpha: { start: 0.22, end: 0 },
        tint: amb.dust,
        frequency: 280,
        quantity: 1,
      });
      this.dustEmitter.setDepth(600);
    }

    this.sparkles = this.add.particles(0, 0, 'spark', {
      lifespan: 500,
      speed: { min: 12, max: 46 },
      gravityY: 150,
      scale: { start: 1, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: 0x9fefff,
      emitting: false,
    });
    this.sparkles.setDepth(700);

    this.time.addEvent({
      delay: 4200,
      loop: true,
      callback: () => {
        if (this.registry.get('reducedMotion')) return;
        const flickers = this.lights.filter((l) => l.flicker);
        if (!flickers.length) return;
        const l = flickers[Math.floor(Math.random() * flickers.length)];
        this.sparkles.emitParticleAt(l.x + (Math.random() - 0.5) * 18, l.y + 12, 4);
      },
    });

    this.caret = this.add.graphics().setDepth(880);
    this.caret.fillStyle(0xf2c069, 1);
    this.caret.fillTriangle(0, 0, 6, 0, 3, 5);
    this.caret.fillStyle(0x04070c, 0.8);
    this.caret.fillTriangle(1, 1, 5, 1, 3, 4);
    this.caret.setVisible(false);
  }

  update(time, delta) {
    if (!this.player || !this.player.sprite) return;
    const dt = Math.min(0.05, delta / 1000);
    this.player.update(dt);
    this.pip.update(dt, this.player.sprite);
    this.updateLights(time, dt);
    this.trackPlaytime(delta);

    if (this.scanlines) {
      this.scanlines.setAlpha(this.registry.get('scanlines') ? 0.4 : 0);
    }

    if (!this.controlsEnabled || this.scene.isPaused() || (this.ui && this.ui.isModalOpen())) {
      if (this.ui && this.ui.isModalOpen()) this.ui.setPrompt(null);
      this.caret.setVisible(false);
      return;
    }

    const target = this.findNearest();
    if (target !== this.nearest) {
      this.nearest = target;
      if (target) {
        this.ui.setPrompt(target.label, 'E');
      } else {
        this.ui.setPrompt(null);
      }
    }
    if (this.nearest) {
      this.caret.setVisible(true);
      const bob = Math.sin(time / 240) * 1.5;
      this.caret.setPosition(this.nearest.x - 3, this.nearest.y - 22 + bob);
    } else {
      this.caret.setVisible(false);
    }
  }

  updateLights(time, dt) {
    for (const l of this.lights) {
      if (l.flicker && !this.registry.get('reducedMotion')) {
        const n = Math.sin(time * 0.011 + l.phase) * 0.5 + Math.sin(time * 0.047 + l.phase * 3) * 0.5;
        const drop = n > 0.55 ? 0.35 : 1;
        l.img.setAlpha(l.base * (0.75 + 0.25 * Math.sin(time * 0.004 + l.phase)) * drop);
      } else {
        l.img.setAlpha(l.base * (0.92 + 0.08 * Math.sin(time * 0.002 + l.phase)));
      }
    }
  }

  trackPlaytime(delta) {
    this.playtimeTimer += delta;
    if (this.playtimeTimer > 5000) {
      this.playtimeTimer = 0;
      this.state.playtime = (this.state.playtime || 0) + 5000;
    }
  }

  findNearest() {
    if (!this.player) return null;
    const px = this.player.x;
    const py = this.player.y - 8;
    let best = null;
    let bestDist = Infinity;
    for (const obj of this.interactables) {
      const d = Math.hypot(obj.x - px, obj.y - py);
      if (d < obj.radius && d < bestDist) {
        best = obj;
        bestDist = d;
      }
    }
    return best;
  }

  onKey(event) {
    if (!this.uiReady) return;
    const key = event.key;
    if (key === 'Tab') event.preventDefault?.();
    if (key === ' ') event.preventDefault?.();
    if (key === 'm' || key === 'M') {
      const muted = !saveManager.settings.muted;
      saveManager.saveSettings({ muted });
      audio.setVolumes({ muted, music: saveManager.settings.music, sfx: saveManager.settings.sfx });
      this.ui.toast(muted ? 'AUDIO MUTED' : 'AUDIO ON', { icon: muted ? 'icon_warn' : 'icon_signal' });
      return;
    }
    if (this.ui.isModalOpen()) return;
    if (this.scene.isPaused()) return;
    if (!this.controlsEnabled) return;
    if (key === 'e' || key === 'E' || key === 'Enter') {
      this.tryInteract();
    } else if (key === 'h' || key === 'H') {
      this.showHint();
    } else if (key === ' ') {
      this.scanRoom();
    }
  }

  tryInteract() {
    if (!this.nearest) {
      audio.uiBack();
      return;
    }
    const target = this.nearest;
    this.player.interactPose();
    audio.interact();
    if (target.kind === 'door') {
      this.tryDoor(target.door);
      return;
    }
    const action = target.action;
    if (action && action.startsWith('log:')) {
      this.readLog(action.slice(4));
      return;
    }
    if (action && action.startsWith('flavor:')) {
      const key = action.slice(7);
      const lines = FLAVOR[key] || [{ who: 'pip', mood: 'idle', text: 'Nothing unusual. Which is unusual.' }];
      this.setControlsEnabled(false);
      this.ui.showDialogue(lines, { onComplete: () => this.setControlsEnabled(true) });
      return;
    }
    if (action === 'save') {
      this.saveGame(false);
      return;
    }
    if (action === 'puzzle:restore') {
      this.startPuzzle('restore');
      return;
    }
    if (action === 'puzzle:compare') {
      this.startPuzzle('compare');
      return;
    }
    if (action === 'puzzle:sequence') {
      this.startPuzzle('sequence');
      return;
    }
    if (action === 'finale') {
      this.startFinale();
    }
  }

  tryDoor(door) {
    if (door.locked) {
      audio.locked();
      this.setControlsEnabled(false);
      this.ui.showDialogue(
        [
          { who: 'system', text: door.def.lockedTitle },
          { who: 'pip', mood: 'concerned', text: door.def.lockedText },
        ],
        { onComplete: () => this.setControlsEnabled(true) },
      );
      return;
    }
    this.setControlsEnabled(false);
    this.ui.setPrompt(null);
    this.ui.closeAll();
    audio.door();
    door.sprite.play(door.def.orient === 'v' ? 'door-v-open' : 'door-h-open', true);
    const state = this.snapshot();
    state.room = door.def.target;
    state.pos = { x: door.def.spawn.x, y: door.def.spawn.y };
    saveManager.save(state);
    this.time.delayedCall(600, () => {
      this.cameras.main.fadeOut(220, 2, 4, 10);
      this.time.delayedCall(260, () => {
        this.scene.stop('UI');
        this.scene.restart({
          state,
          roomId: door.def.target,
          spawn: door.def.spawn,
          entryMode: 'door',
        });
      });
    });
  }



  setControlsEnabled(on) {
    this.controlsEnabled = on;
    if (this.player) this.player.setEnabled(on);
    if (!on && this.ui) this.ui.setPrompt(null);
  }

  startPuzzle(kind) {
    const config = {
      restore: { scene: 'RestorePuzzle', intro: M1_TERMINAL_INTRO },
      compare: { scene: 'ComparePuzzle', intro: M2_TERMINAL_INTRO },
      sequence: { scene: 'SequencePuzzle', intro: M3_TERMINAL_INTRO },
    }[kind];
    if (!config) return;
    if (this.state.solved[kind]) {
      this.showSolvedSummary(kind);
      return;
    }
    this.setControlsEnabled(false);
    this.ui.showDialogue(config.intro, {
      onComplete: () => {
        this.ui.closeAll();
        audio.setMood('puzzle');
        this.scene.pause();
        this.scene.launch(config.scene, {
          onExit: (success) => this.onPuzzleExit(kind, success),
        });
      },
    });
  }

  onPuzzleExit(kind, success) {
    if (this.scene.isPaused()) this.scene.resume();
    audio.setMood(this.room.music || 'station');
    if (!this.ui) return;
    if (!success) {
      this.setControlsEnabled(true);
      this.ui.toast('ANALYSIS SUSPENDED', { icon: 'icon_warn' });
      return;
    }
    this.completePuzzle(kind);
  }

  completePuzzle(kind) {
    const cfg = {
      restore: { flag: 'power', evidence: 'ev_pulse', mission: 2, script: M1_COMPLETE },
      compare: { flag: 'authKey', evidence: 'ev_rhythm', mission: 3, script: M2_COMPLETE },
      sequence: { flag: 'truth', evidence: 'ev_silence', mission: 4, script: M3_COMPLETE },
    }[kind];
    if (!cfg) return;
    if (this.state.solved[kind]) return;
    this.state.solved[kind] = true;
    this.state.flags[cfg.flag] = true;
    this.state.mission = Math.max(this.state.mission, cfg.mission);
    this.addEvidence(cfg.evidence);
    this.saveGame(true);
    this.refreshDoors();
    if (this.ui) this.ui.refreshHud(this.state);
    audio.powerUp();
    this.setControlsEnabled(false);
    this.cameras.main.flash(260, 90, 210, 220);
    this.time.delayedCall(120, () => {
      if (!this.ui) return;
      this.ui.showDiscovery(EVIDENCE[cfg.evidence], () => {
        this.ui.notifyMission(MISSIONS[this.state.mission]);
        this.ui.showDialogue(cfg.script, {
          onComplete: () => {
            this.setControlsEnabled(true);
            this.saveGame(true);
            this.ui.toast(
              kind === 'restore'
                ? 'LAB B POWER RESTORED'
                : kind === 'compare'
                  ? 'ARCHIVE ACCESS GRANTED'
                  : 'CORE SEAL RELEASED',
              { icon: kind === 'compare' ? 'icon_key' : 'icon_power', tone: 'amber' },
            );
          },
        });
      });
    });
  }

  showSolvedSummary(kind) {
    const lines = {
      restore: [
        {
          who: 'pip',
          mood: 'idle',
          text: 'The pulse is stable and logged. Everything we need from Lab A is in the archive.',
        },
      ],
      compare: [
        {
          who: 'pip',
          mood: 'idle',
          text: 'Both signals are correlated and stored. The clearance key is already in our archive.',
        },
      ],
      sequence: [
        {
          who: 'pip',
          mood: 'idle',
          text: "The record is whole. Dr. Voss's account is in the archive whenever you want to reread it.",
        },
      ],
    }[kind] || [{ who: 'pip', mood: 'idle', text: 'That terminal has nothing else to tell us.' }];
    this.setControlsEnabled(false);
    this.ui.showDialogue(lines, { onComplete: () => this.setControlsEnabled(true) });
  }

  readLog(id) {
    const log = LOGS[id];
    if (!log) return;
    const isNew = !this.state.logs.includes(id);
    if (isNew) {
      this.state.logs.push(id);
      audio.success();
      this.saveGame(true);
      if (this.ui) {
        this.ui.refreshHud(this.state);
        this.ui.toast('RECORD ADDED TO ARCHIVE', { icon: 'icon_record' });
      }
    }
    this.setControlsEnabled(false);
    this.ui.showLog(log, () => this.setControlsEnabled(true), isNew);
  }

  addEvidence(id) {
    if (!this.state.evidence.includes(id)) {
      this.state.evidence.push(id);
      if (this.ui) {
        this.ui.toast(`NEW EVIDENCE · ${EVIDENCE[id]?.title || id}`, {
          icon: 'icon_signal',
          tone: 'cyan',
        });
      }
    }
    if (this.ui) this.ui.refreshHud(this.state);
  }

  showHint() {
    const mission = Math.min(4, Math.max(1, this.state.mission));
    const hints = HINTS[mission] || HINTS[1];
    const text = hints[this.roomId] || hints.default;
    audio.pip();
    this.pip.flash('think', 1800);
    this.setControlsEnabled(false);
    this.ui.showDialogue([{ who: 'pip', mood: 'think', text }], {
      onComplete: () => this.setControlsEnabled(true),
    });
  }

  scanRoom() {
    const scans = SCANS[this.roomId] || SCANS.atrium;
    const line = scans[this.scanIndex % scans.length];
    this.scanIndex += 1;
    audio.pip();
    this.pip.flash('scan', 1600);
    const ring = this.add.graphics().setDepth(910);
    ring.lineStyle(1, 0x7fe3e0, 0.8);
    ring.strokeCircle(0, 0, 4);
    ring.setPosition(this.pip.sprite.x, this.pip.sprite.y);
    this.tweens.add({
      targets: ring,
      scale: 4.5,
      alpha: 0,
      duration: 700,
      onComplete: () => ring.destroy(),
    });
    this.setControlsEnabled(false);
    this.ui.showDialogue([{ who: 'pip', mood: 'scan', text: line }], {
      onComplete: () => this.setControlsEnabled(true),
    });
  }


  startFinale() {
    if (this.state.ending) {
      this.setControlsEnabled(false);
      this.ui.showDialogue(
        [{ who: 'pip', mood: 'idle', text: 'The Lumen is quiet. Your answer is already in the archive.' }],
        { onComplete: () => this.setControlsEnabled(true) },
      );
      return;
    }
    this.setControlsEnabled(false);
    this.ui.showDialogue(CORE_SCRIPT, {
      onComplete: () => {
        this.ui.showChoice(FINALE_CHOICES, (choice) => this.finishGame(choice));
      },
    });
  }

  finishGame(choice) {
    if (!choice) return;
    this.state.ending = choice;
    this.state.mission = 5;
    this.snapshot();
    this.state.playtime = (this.state.playtime || 0) + Math.max(0, Date.now() - (this.state.startedAt || Date.now()));
    saveManager.save(this.state);
    audio.discovery();
    this.ui.closeAll();
    this.ui.setPrompt(null);
    this.cameras.main.fadeOut(1000, 2, 4, 10);
    this.time.delayedCall(1100, () => {
      this.scene.stop('UI');
      this.scene.start('Ending', { ending: choice, state: this.state });
    });
  }

  snapshot() {
    if (this.player) {
      this.state.pos = {
        x: Phaser.Math.Clamp(this.player.x, 8, this.room.w * T - 8),
        y: Phaser.Math.Clamp(this.player.y, 8, this.room.h * T - 8),
      };
    }
    this.state.room = this.roomId;
    return this.state;
  }

  saveGame(silent = false) {
    this.snapshot();
    const ok = saveManager.save(this.state);
    if (!ok) {
      if (this.ui) this.ui.toast('SAVE FAILED — STORAGE BLOCKED', { icon: 'icon_warn', tone: 'red' });
      return false;
    }
    if (!silent && this.ui) {
      audio.save();
      this.ui.toast('PROGRESS ARCHIVED', { icon: 'icon_check' });
      this.cameras.main.flash(120, 20, 40, 50);
    }
    return true;
  }

  exposeDebugHelpers() {
    window.SIGNAL07 = window.SIGNAL07 || {};
    Object.assign(window.SIGNAL07, {
      station: this,
      getState: () => this.state,
      teleport: (roomId, x, y) => {
        const state = this.snapshot();
        state.room = roomId;
        state.pos = {
          x: (x ?? ROOMS[roomId].w / 2) * T,
          y: (y ?? ROOMS[roomId].h / 2) * T,
        };
        this.scene.stop('UI');
        this.scene.restart({ state, roomId, spawn: state.pos, entryMode: 'door' });
      },
      completePuzzle: (kind) => this.completePuzzle(kind),
      unlockAll: () => {
        this.state.flags = { power: true, authKey: true, truth: true };
        this.state.solved = { restore: true, compare: true, sequence: true };
        this.state.mission = 4;
        this.refreshDoors();
        this.ui.refreshHud(this.state);
      },
      openArchive: () => this.ui.openArchive(),
      save: () => this.saveGame(true),
    });
  }
}

