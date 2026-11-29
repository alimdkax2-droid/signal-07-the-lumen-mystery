// Loads every asset, generates animations from the manifest and shows a proper
// pixel-art boot sequence while the station comes online.
import Phaser from 'phaser';
import { MANIFEST } from '../data/assetManifest.js';
import { FONT_UI } from '../ui/theme.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    const W = this.scale.width;
    const H = this.scale.height;
    this.add.rectangle(0, 0, W, H, 0x05070d).setOrigin(0);
    const title = this.add.text(W / 2, H / 2 - 24, 'SIGNAL 07', {
      fontFamily: FONT_UI,
      fontSize: '22px',
      color: '#c4fffa',
    });
    title.setOrigin(0.5);
    const sub = this.add.text(W / 2, H / 2 + 2, 'RESTORING STATION SYSTEMS', {
      fontFamily: FONT_UI,
      fontSize: '8px',
      color: '#4fb4c6',
    });
    sub.setOrigin(0.5);
    const g = this.add.graphics();
    const barW = 220;
    g.lineStyle(1, 0x2d4964, 1);
    g.strokeRect(W / 2 - barW / 2, H / 2 + 18, barW, 7);
    const fill = this.add.graphics();
    const status = this.add.text(W / 2, H / 2 + 34, 'ESTABLISHING UPLINK…', {
      fontFamily: FONT_UI,
      fontSize: '7px',
      color: '#7f93a8',
    });
    status.setOrigin(0.5);

    this.load.on('progress', (value) => {
      fill.clear();
      fill.fillStyle(0x4fb4c6, 1);
      fill.fillRect(W / 2 - barW / 2 + 2, H / 2 + 20, Math.max(1, (barW - 4) * value), 3);
      fill.fillStyle(0x7fe3e0, 1);
      fill.fillRect(W / 2 - barW / 2 + 2, H / 2 + 20, Math.max(1, (barW - 4) * value), 1);
    });
    this.load.on('loaderror', (file) => {
      console.warn('[SIGNAL07] asset failed to load:', file.key, file.src);
      status.setText(`MISSING ASSET: ${file.key}`);
      status.setColor('#ef7b78');
    });

    for (const [id, room] of Object.entries(MANIFEST.rooms)) {
      this.load.image(`room-${id}`, `assets/${room.file}`);
    }
    this.load.spritesheet('player', `assets/${MANIFEST.player.file}`, {
      frameWidth: MANIFEST.player.frameW,
      frameHeight: MANIFEST.player.frameH,
    });
    this.load.spritesheet('pip', `assets/${MANIFEST.pip.file}`, {
      frameWidth: MANIFEST.pip.frameW,
      frameHeight: MANIFEST.pip.frameH,
    });
    for (const [key, p] of Object.entries(MANIFEST.props)) {
      this.load.spritesheet(key, `assets/${p.file}`, { frameWidth: p.w, frameHeight: p.h });
    }
    for (const [key, p] of Object.entries(MANIFEST.portraits)) this.load.image(`portrait_${key}`, `assets/${p.file}`);
    for (const [key, p] of Object.entries(MANIFEST.effects)) this.load.image(key, `assets/${p.file}`);
    for (const [key, p] of Object.entries(MANIFEST.icons)) this.load.image(key, `assets/${p.file}`);
  }

  create() {
    this.createAnimations();
    this.input.keyboard.addCapture([
      Phaser.Input.Keyboard.KeyCodes.TAB,
      Phaser.Input.Keyboard.KeyCodes.SPACE,
      Phaser.Input.Keyboard.KeyCodes.LEFT,
      Phaser.Input.Keyboard.KeyCodes.RIGHT,
      Phaser.Input.Keyboard.KeyCodes.UP,
      Phaser.Input.Keyboard.KeyCodes.DOWN,
    ]);
    const ready = Promise.all([
      document.fonts ? document.fonts.load('10px Silkscreen') : Promise.resolve(),
      document.fonts ? document.fonts.load('12px "Pixelify Sans"') : Promise.resolve(),
      document.fonts ? document.fonts.load('400 10px Silkscreen') : Promise.resolve(),
    ]).catch(() => {});
    const timeout = new Promise((resolve) => setTimeout(resolve, 1400));
    Promise.race([ready, timeout]).then(() => {
      const bootEl = document.getElementById('boot-screen');
      if (bootEl) bootEl.classList.add('hidden');
      this.scene.start('Title');
    });
  }

  createAnimations() {
    const dirs = ['down', 'up', 'left', 'right'];
    dirs.forEach((dir, row) => {
      const base = row * 8;
      if (!this.anims.exists(`player-idle-${dir}`)) {
        this.anims.create({
          key: `player-idle-${dir}`,
          frames: this.anims.generateFrameNumbers('player', { frames: [base, base + 1] }),
          frameRate: 1.8,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`player-walk-${dir}`)) {
        this.anims.create({
          key: `player-walk-${dir}`,
          frames: this.anims.generateFrameNumbers('player', {
            frames: [base + 2, base + 3, base + 4, base + 5],
          }),
          frameRate: 9,
          repeat: -1,
        });
      }
      if (!this.anims.exists(`player-interact-${dir}`)) {
        this.anims.create({
          key: `player-interact-${dir}`,
          frames: this.anims.generateFrameNumbers('player', { frames: [base + 6, base + 7] }),
          frameRate: 7,
          repeat: 0,
        });
      }
    });

    if (!this.anims.exists('pip-idle')) {
      this.anims.create({
        key: 'pip-idle',
        frames: this.anims.generateFrameNumbers('pip', { frames: [0, 1] }),
        frameRate: 1.3,
        repeat: -1,
      });
      this.anims.create({
        key: 'pip-talk',
        frames: this.anims.generateFrameNumbers('pip', { frames: [2, 3] }),
        frameRate: 7,
        repeat: -1,
      });
    }

    const propAnims = {
      terminal: { rate: 2.2 },
      console: { rate: 1.8 },
      widescreen: { rate: 1.4 },
      rack: { rate: 3.2 },
      tank: { rate: 3.4 },
      save: { rate: 5 },
      core: { rate: 4.2 },
      wallpanel: { rate: 1.6 },
      plant: { rate: 0.6, yoyo: true },
    };
    for (const [key, cfg] of Object.entries(propAnims)) {
      const def = MANIFEST.props[key];
      if (!def || def.frames <= 1) continue;
      if (!this.anims.exists(`prop-${key}`)) {
        this.anims.create({
          key: `prop-${key}`,
          frames: this.anims.generateFrameNumbers(key, { start: 0, end: def.frames - 1 }),
          frameRate: cfg.rate,
          repeat: -1,
          yoyo: !!cfg.yoyo,
        });
      }
    }

    const doorV = MANIFEST.props.door_v;
    const doorH = MANIFEST.props.door_h;
    if (doorV && !this.anims.exists('door-v-open')) {
      this.anims.create({
        key: 'door-v-open',
        frames: this.anims.generateFrameNumbers('door_v', { start: 0, end: doorV.frames - 1 }),
        frameRate: 12,
        repeat: 0,
      });
      this.anims.create({
        key: 'door-v-close',
        frames: this.anims.generateFrameNumbers('door_v', { start: doorV.frames - 1, end: 0 }),
        frameRate: 12,
        repeat: 0,
      });
    }
    if (doorH && !this.anims.exists('door-h-open')) {
      this.anims.create({
        key: 'door-h-open',
        frames: this.anims.generateFrameNumbers('door_h', { start: 0, end: doorH.frames - 1 }),
        frameRate: 12,
        repeat: 0,
      });
      this.anims.create({
        key: 'door-h-close',
        frames: this.anims.generateFrameNumbers('door_h', { start: doorH.frames - 1, end: 0 }),
        frameRate: 12,
        repeat: 0,
      });
    }
  }
}

