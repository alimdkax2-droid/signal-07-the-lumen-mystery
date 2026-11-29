// Animated title screen: live station vista, moving waveform monitor, menu and
// settings/credits/controls overlays.
import Phaser from 'phaser';
import { audio } from '../core/audio.js';
import { saveManager } from '../core/save.js';
import { UI, FONT_UI, FONT_BODY, panel, label } from '../ui/theme.js';
import { SettingsPanel } from '../ui/settingsPanel.js';
import { CONTROLS, CREDITS, MISSIONS } from '../data/story.js';

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.modal = null;
    this.confirm = null;
    this.menuIndex = 0;
    this.audioStarted = false;
    this.hasSave = saveManager.hasSave();
    this.saveData = this.hasSave ? saveManager.peek() : null;

    this.bg = this.add.image(0, 0, 'titleBg').setOrigin(0).setDepth(0);
    this.tweens.add({
      targets: this.bg,
      x: -5,
      y: -3,
      duration: 15000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    this.starsEmitter = this.add.particles(0, 0, 'dust', {
      x: { min: 0, max: 512 },
      y: { min: 0, max: 288 },
      lifespan: 6000,
      speedX: { min: -3, max: 3 },
      speedY: { min: -4, max: -1 },
      scale: { start: 0.6, end: 0 },
      alpha: { start: 0.5, end: 0 },
      frequency: 320,
      quantity: 1,
    });
    this.starsEmitter.setDepth(1);

    this.logo = this.add.image(24, 12, 'logo').setOrigin(0).setDepth(5).setAlpha(0);
    this.tweens.add({ targets: this.logo, alpha: 1, y: 16, duration: 700, ease: 'Sine.easeOut' });

    label(this, 28, 118, 'FIND THE SIGNAL. RESTORE THE TRUTH.', {
      size: 8,
      color: UI.amber,
      depth: 6,
      alpha: 0.95,
    });

    panel(this, 24, 132, 220, 122, { depth: 8, alpha: 0.88 });
    this.menu = [
      { id: 'new', label: 'NEW INVESTIGATION', enabled: true },
      {
        id: 'continue',
        label: 'CONTINUE ARCHIVE',
        enabled: this.hasSave,
        note: this.hasSave && this.saveData ? `M${this.saveData.mission} · ${MISSIONS[this.saveData.mission]?.title || ''}` : 'NO ARCHIVE FOUND',
      },
      { id: 'settings', label: 'SETTINGS', enabled: true },
      { id: 'controls', label: 'CONTROLS', enabled: true },
      { id: 'credits', label: 'CREDITS', enabled: true },
    ];
    this.menuTexts = [];
    this.menuCaret = this.add
      .text(30, 0, '>', { fontFamily: FONT_UI, fontSize: '10px', color: UI.amber })
      .setDepth(12);
    this.menuItems = [];
    this.menu.forEach((item, i) => {
      const y = 143 + i * 22;
      const t = label(this, 44, y, item.label, {
        size: 10,
        color: item.enabled ? UI.text : '#4a5a6a',
        depth: 11,
      });
      t.setInteractive({ useHandCursor: item.enabled });
      t.on('pointerover', () => {
        this.menuIndex = i;
        audio.uiMove();
        this.renderMenu();
      });
      t.on('pointerdown', (pointer) => {
        pointer.event.stopPropagation();
        this.menuIndex = i;
        this.activateMenu();
      });
      const note = item.note
        ? label(this, 44, y + 10, item.note, {
            size: 6,
            family: FONT_BODY,
            color: item.enabled ? UI.cyanDim : '#41505f',
            depth: 11,
          })
        : null;
      this.menuTexts.push({ t, note, item });
      this.menuItems.push(t);
    });

    // signal monitor
    panel(this, 300, 206, 194, 64, { depth: 8, alpha: 0.86 });
    label(this, 310, 214, 'SIGNAL 07 / MONITOR', { size: 7, color: UI.cyan, depth: 11 });
    this.monitor = this.add.graphics().setDepth(10);
    this.monitorValue = label(this, 484, 244, '0.42 Hz', {
      size: 6,
      color: UI.amber,
      origin: [1, 0],
      depth: 11,
    });

    this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(30).setAlpha(0.8);
    this.scan = this.add.tileSprite(0, 0, 512, 288, 'scanlines').setOrigin(0).setDepth(31).setAlpha(0.55);

    label(this, 8, 276, 'V1.0.0 · STATION 07', { size: 6, color: '#3f5a6d', depth: 32 });
    label(this, 504, 276, 'LUMEN NETWORK ARCHIVE', {
      size: 6,
      color: '#3f5a6d',
      depth: 32,
      origin: [1, 0],
    });

    this.soundPrompt = label(this, 256, 264, 'CLICK OR PRESS ANY KEY TO ENABLE SOUND', {
      size: 6,
      color: UI.cyan,
      origin: [0.5, 0],
      depth: 32,
    });
    this.tweens.add({
      targets: this.soundPrompt,
      alpha: 0.25,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    this.input.keyboard.on('keydown', this.onKey, this);
    this.input.on('pointerdown', this.beginAudio, this);
    this.renderMenu();
    this.cameras.main.fadeIn(450, 2, 4, 10);

    // registry mirrors the persisted display settings
    this.registry.set('reducedMotion', saveManager.settings.reducedMotion);
    this.registry.set('scanlines', saveManager.settings.scanlines);

    window.SIGNAL07 = window.SIGNAL07 || {};
    window.SIGNAL07.title = this;
  }

  beginAudio() {
    if (this.audioStarted) return;
    this.audioStarted = true;
    audio.init();
    audio.resume();
    audio.setMood('title');
    audio.setVolumes({
      music: saveManager.settings.music,
      sfx: saveManager.settings.sfx,
      muted: saveManager.settings.muted,
    });
    if (this.soundPrompt) {
      this.tweens.add({
        targets: this.soundPrompt,
        alpha: 0,
        duration: 300,
        onComplete: () => this.soundPrompt.setVisible(false),
      });
    }
  }

  renderMenu() {
    this.menuTexts.forEach(({ t, note, item }, i) => {
      const selected = i === this.menuIndex;
      t.setColor(item.enabled ? (selected ? UI.amber : UI.text) : '#4a5a6a');
      if (note) note.setColor(item.enabled ? (selected ? UI.cyan : UI.cyanDim) : '#41505f');
      if (selected) {
        this.menuCaret.y = t.y;
        this.menuCaret.setVisible(true);
      }
    });
  }

  onKey(event) {
    this.beginAudio();
    if (this.modal) {
      this.modal.handleKey(event.key);
      return;
    }
    if (this.confirm) {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight' || event.key === 'a' || event.key === 'd') {
        this.confirm.index = 1 - this.confirm.index;
        audio.uiMove();
        this.drawConfirm();
      } else if (event.key === 'Escape') {
        this.closeConfirm();
      } else if (event.key === 'Enter' || event.key === ' ') {
        this.confirmAction();
      }
      return;
    }
    if (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W') {
      this.menuIndex = (this.menuIndex - 1 + this.menu.length) % this.menu.length;
      audio.uiMove();
      this.renderMenu();
    } else if (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S') {
      this.menuIndex = (this.menuIndex + 1) % this.menu.length;
      audio.uiMove();
      this.renderMenu();
    } else if (event.key === 'Enter' || event.key === ' ') {
      this.activateMenu();
    } else if (event.key === 'm' || event.key === 'M') {
      const muted = !saveManager.settings.muted;
      saveManager.saveSettings({ muted });
      audio.setVolumes({ muted, music: saveManager.settings.music, sfx: saveManager.settings.sfx });
    }
  }

  activateMenu() {
    const item = this.menu[this.menuIndex];
    if (!item.enabled) {
      audio.error();
      this.flashNote('No archive found. Start a new investigation.');
      return;
    }
    audio.uiSelect();
    if (item.id === 'new') {
      if (this.hasSave) this.openConfirm();
      else this.startGame({ newGame: true });
    } else if (item.id === 'continue') {
      const state = saveManager.load();
      if (!state) {
        this.flashNote('Archive corrupt. Starting a new investigation.');
        this.startGame({ newGame: true });
        return;
      }
      this.startGame({ state });
    } else if (item.id === 'settings') {
      this.openSettings();
    } else if (item.id === 'controls') {
      this.openControls();
    } else if (item.id === 'credits') {
      this.openCredits();
    }
  }

  flashNote(text) {
    if (this.noteText) this.noteText.destroy();
    this.noteText = label(this, 24, 250, text, {
      size: 7,
      family: FONT_BODY,
      color: UI.red,
      depth: 12,
      wrap: 214,
    });
    this.time.delayedCall(2600, () => {
      if (this.noteText) {
        this.noteText.destroy();
        this.noteText = null;
      }
    });
  }

  openSettings() {
    this.modal = new SettingsPanel(this, {
      x: 116,
      y: 50,
      w: 280,
      h: 186,
      onClose: () => {
        this.modal = null;
      },
    });
  }

  openControls() {
    const w = 300;
    const h = 176;
    const x = 106;
    const y = 56;
    this.modalRoot = this.add.container(0, 0).setDepth(110);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.72).setOrigin(0).setInteractive();
    this.modalRoot.add(dim);
    this.modalRoot.add(panel(this, x, y, w, h, { depth: 111 }));
    this.modalRoot.add(label(this, x + 12, y + 10, 'CONTROLS', { size: 11, color: UI.cyan, depth: 112 }));
    CONTROLS.forEach(([key, action], i) => {
      this.modalRoot.add(
        label(this, x + 14, y + 34 + i * 16, key, { size: 7, color: UI.amber, depth: 112 }),
      );
      this.modalRoot.add(
        label(this, x + 132, y + 34 + i * 16, action, {
          size: 8,
          family: FONT_BODY,
          color: UI.text,
          depth: 112,
        }),
      );
    });
    this.modalRoot.add(
      label(this, x + 14, y + h - 20, 'ESC to close', {
        size: 6,
        family: FONT_BODY,
        color: UI.textDim,
        depth: 112,
      }),
    );
    this.modal = {
      handleKey: (key) => {
        if (key === 'Escape' || key === 'Enter' || key === ' ') {
          audio.uiBack();
          this.closeModal();
          return true;
        }
        return true;
      },
      destroy: () => this.closeModal(),
    };
  }

  openCredits() {
    const w = 340;
    const h = 224;
    const x = 86;
    const y = 32;
    this.modalRoot = this.add.container(0, 0).setDepth(110);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.78).setOrigin(0).setInteractive();
    this.modalRoot.add(dim);
    this.modalRoot.add(panel(this, x, y, w, h, { depth: 111 }));
    this.modalRoot.add(label(this, x + 12, y + 10, 'CREDITS', { size: 11, color: UI.cyan, depth: 112 }));
    CREDITS.forEach((line, i) => {
      const bold = line === 'SIGNAL 07: THE LUMEN MYSTERY';
      this.modalRoot.add(
        label(this, x + 14, y + 30 + i * 8.2, line, {
          size: bold ? 8 : 7,
          family: bold ? FONT_UI : FONT_BODY,
          color: bold ? UI.amber : UI.textDim,
          depth: 112,
          lineSpacing: 0,
        }),
      );
    });
    this.modalRoot.add(
      label(this, x + w - 12, y + h - 16, 'ESC to close', {
        size: 6,
        family: FONT_BODY,
        color: UI.textDim,
        origin: [1, 0],
        depth: 112,
      }),
    );
    this.modal = {
      handleKey: (key) => {
        if (key === 'Escape' || key === 'Enter' || key === ' ') {
          audio.uiBack();
          this.closeModal();
          return true;
        }
        return true;
      },
      destroy: () => this.closeModal(),
    };
  }

  closeModal() {
    if (this.modalRoot) this.modalRoot.destroy(true);
    this.modalRoot = null;
    this.modal = null;
  }

  openConfirm() {
    this.confirm = { index: 0 };
    this.confirmRoot = this.add.container(0, 0).setDepth(130);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.8).setOrigin(0).setInteractive();
    this.confirmRoot.add(dim);
    this.confirmRoot.add(panel(this, 116, 92, 280, 104, { depth: 131, accent: 0xf2c069 }));
    this.confirmRoot.add(
      label(this, 128, 102, 'START NEW INVESTIGATION?', { size: 9, color: UI.amber, depth: 132 }),
    );
    this.confirmRoot.add(
      label(
        this,
        128,
        120,
        `Your existing archive (M${this.saveData?.mission ?? 1}) will be overwritten. This cannot be undone.`,
        { size: 8, family: FONT_BODY, color: UI.text, depth: 132, wrap: 252 },
      ),
    );
    this.confirmYes = label(this, 150, 164, 'YES, BEGIN', { size: 9, color: UI.text, depth: 132 });
    this.confirmNo = label(this, 264, 164, 'CANCEL', { size: 9, color: UI.text, depth: 132 });
    this.confirmYes.setInteractive({ useHandCursor: true }).on('pointerdown', (p) => {
      p.event.stopPropagation();
      this.confirm.index = 0;
      this.confirmAction();
    });
    this.confirmNo.setInteractive({ useHandCursor: true }).on('pointerdown', (p) => {
      p.event.stopPropagation();
      this.closeConfirm();
    });
    this.confirmRoot.add([this.confirmYes, this.confirmNo]);
    this.drawConfirm();
  }

  drawConfirm() {
    if (!this.confirm) return;
    this.confirmYes.setColor(this.confirm.index === 0 ? UI.amber : UI.textDim);
    this.confirmNo.setColor(this.confirm.index === 1 ? UI.amber : UI.textDim);
    this.confirmYes.setText(this.confirm.index === 0 ? '> YES, BEGIN' : '  YES, BEGIN');
    this.confirmNo.setText(this.confirm.index === 1 ? '> CANCEL' : '  CANCEL');
  }

  confirmAction() {
    if (!this.confirm) return;
    if (this.confirm.index === 0) {
      saveManager.clear();
      this.closeConfirm();
      this.startGame({ newGame: true });
    } else {
      this.closeConfirm();
    }
  }

  closeConfirm() {
    if (this.confirmRoot) this.confirmRoot.destroy(true);
    this.confirmRoot = null;
    this.confirm = null;
  }

  startGame(payload) {
    audio.uiSelect();
    this.cameras.main.fadeOut(380, 2, 4, 10);
    this.time.delayedCall(400, () => {
      audio.setMood('station');
      this.scene.start('Station', payload);
    });
  }

  update(time, delta) {
    if (!this.monitor) return;
    const w = 176;
    const x = 306;
    const base = 252;
    const g = this.monitor;
    g.clear();
    // grid
    g.lineStyle(1, 0x1b3145, 0.6);
    for (let i = 0; i <= 6; i++) g.lineBetween(x, base - 18 + i * 6, x + w, base - 18 + i * 6);
    for (let i = 0; i <= 8; i++) g.lineBetween(x + i * 22, base - 18, x + i * 22, base + 12);
    const t = time / 1000;
    // main trace
    for (let i = 0; i < w; i++) {
      const px = x + i;
      const env = Math.sin((i / w) * Math.PI * 2 + t * 0.7) * 0.5 + 0.5;
      const beat = Math.pow(Math.max(0, Math.sin(i * 0.21 - t * 2.1)), 3);
      const py = base - 3 - (Math.sin(i * 0.34 + t * 1.6) * 3 + beat * 12) * (0.5 + env * 0.7);
      g.fillStyle(0x7fe3e0, 0.9);
      g.fillRect(px, Math.round(py), 1, 1);
      g.fillStyle(0x4fb4c6, 0.25);
      g.fillRect(px, Math.round(py) + 1, 1, 1);
    }
    // scanning cursor
    const cx = x + Math.floor(((t * 26) % (w + 24)) - 12);
    if (cx > x && cx < x + w) {
      g.fillStyle(0xf2c069, 0.85);
      g.fillRect(cx, base - 18, 1, 30);
      g.fillStyle(0xf2c069, 0.2);
      g.fillRect(cx - 2, base - 18, 5, 30);
    }
    if (this.monitorValue) {
      const hz = (0.42 + Math.sin(t * 0.9) * 0.004).toFixed(3);
      this.monitorValue.setText(`${hz} Hz`);
    }
    if (this.scan) {
      this.scan.setAlpha(this.registry.get('scanlines') ? 0.55 : 0);
    }
    if (this.starsEmitter) {
      if (this.registry.get('reducedMotion')) this.starsEmitter.stop();
      else if (!this.starsEmitter.emitting) this.starsEmitter.start();
    }
  }
}
