// Shared chrome for puzzle scenes: diegetic scope frame, hints, footer, exit.
import Phaser from 'phaser';
import { UI, FONT_UI, FONT_BODY, panel, label } from '../ui/theme.js';
import { audio } from '../core/audio.js';

export class PuzzleBase extends Phaser.Scene {
  init(data) {
    this.onExit = data && data.onExit ? data.onExit : null;
    this.finished = false;
  }

  createShell({ title, subtitle, controls, hint }) {
    this.add.rectangle(0, 0, 512, 288, 0x04070d).setOrigin(0).setDepth(0);
    const bg = this.add.graphics().setDepth(1);
    bg.fillStyle(0x061019, 1);
    bg.fillRect(0, 0, 512, 288);
    bg.lineStyle(1, 0x123447, 0.22);
    for (let x = 0; x < 512; x += 16) bg.lineBetween(x, 0, x, 288);
    for (let y = 0; y < 288; y += 16) bg.lineBetween(0, y, 512, y);
    // vignette glow corners
    bg.fillStyle(0x0d2634, 0.35);
    bg.fillTriangle(0, 0, 180, 0, 0, 120);
    bg.fillTriangle(512, 288, 332, 288, 512, 168);

    panel(this, 10, 6, 492, 276, { depth: 2, alpha: 0.9, accent: 0x4fb4c6 });

    const titleText = this.add.text(24, 14, title, {
      fontFamily: FONT_UI,
      fontSize: '12px',
      color: '#c4fffa',
    });
    titleText.setDepth(5);
    const sub = this.add.text(488, 17, subtitle, {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#4fb4c6',
    });
    sub.setOrigin(1, 0);
    sub.setDepth(5);
    const line = this.add.rectangle(24, 28, 464, 1, 0x2d4964, 1).setOrigin(0);
    line.setDepth(5);
    const statusIcon = this.add.image(26, 47, 'icon_signal').setScale(0.7).setDepth(5);

    this.scope = { x: 24, y: 44, w: 464, h: 144 };
    this.drawScopeFrame();

    this.statusText = this.add.text(42, 33, '', {
      fontFamily: FONT_UI,
      fontSize: '7px',
      color: '#7fe3e0',
    });
    this.statusText.setDepth(6);
    this.statusRight = this.add.text(488, 33, '', {
      fontFamily: FONT_UI,
      fontSize: '7px',
      color: '#f2c069',
    });
    this.statusRight.setOrigin(1, 0);
    this.statusRight.setDepth(6);

    panel(this, 24, 196, 464, 24, { depth: 4, alpha: 0.9, accent: 0x2d4964 });
    this.infoText = this.add.text(32, 203, '', {
      fontFamily: FONT_BODY,
      fontSize: '10px',
      color: '#c8d4e0',
    });
    this.infoText.setDepth(6);

    this.hintBox = panel(this, 24, 222, 464, 26, { depth: 4, alpha: 0.92, accent: 0xf2c069 });
    this.hintText = this.add.text(32, 228, hint || '', {
      fontFamily: FONT_BODY,
      fontSize: '9px',
      color: '#e8d6b0',
      wordWrap: { width: 448 },
    });
    this.hintText.setDepth(6);
    this.hintVisible = false;
    this.hintBox.setVisible(false);
    this.hintText.setVisible(false);

    const ctrl = this.add.text(26, 258, controls, {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#5f8096',
      wordWrap: { width: 430 },
    });
    ctrl.setDepth(5);
    const esc = this.add.text(488, 266, 'ESC  EXIT', {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#f2c069',
    });
    esc.setOrigin(1, 0);
    esc.setDepth(5);

    // fine scanlines over the whole screen
    const scan = this.add.tileSprite(0, 0, 512, 288, 'scanlines').setOrigin(0);
    scan.setAlpha(0.35);
    scan.setDepth(50);

    this.input.keyboard.on('keydown', (event) => {
      if (this.finished) return;
      if (event.key === 'Escape') {
        audio.uiBack();
        this.finish(false);
      } else if (event.key === 'h' || event.key === 'H') {
        this.toggleHint();
      }
    });
  }

  drawScopeFrame() {
    const { x, y, w, h } = this.scope;
    const g = this.add.graphics().setDepth(3);
    g.fillStyle(0x04101a, 1);
    g.fillRect(x, y, w, h);
    g.lineStyle(1, 0x2d4964, 1);
    g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    g.lineStyle(1, 0x4fb4c6, 0.25);
    g.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
    // grid
    for (let gx = x + 8; gx < x + w - 4; gx += 16) {
      g.lineStyle(1, 0x123447, 0.4);
      g.lineBetween(gx, y + 4, gx, y + h - 4);
    }
    for (let gy = y + 8; gy < y + h - 4; gy += 16) {
      g.lineStyle(1, 0x123447, 0.4);
      g.lineBetween(x + 4, gy, x + w - 4, gy);
    }
    g.lineStyle(1, 0x2d4964, 0.9);
    g.lineBetween(x + 4, y + Math.floor(h / 2), x + w - 4, y + Math.floor(h / 2));
    // ticks
    g.lineStyle(1, 0x4fb4c6, 0.4);
    for (let gx = x + 8; gx < x + w - 4; gx += 40) {
      g.lineBetween(gx, y + 4, gx, y + 8);
      g.lineBetween(gx, y + h - 8, gx, y + h - 4);
    }
    this.scopeGraphics = g;
    return g;
  }

  toggleHint() {
    this.hintVisible = !this.hintVisible;
    this.hintBox.setVisible(this.hintVisible);
    this.hintText.setVisible(this.hintVisible);
    audio.uiMove();
  }

  setStatus(left, right) {
    if (this.statusText && typeof left === 'string') this.statusText.setText(left);
    if (this.statusRight && typeof right === 'string') this.statusRight.setText(right);
  }

  setInfo(text) {
    if (this.infoText) this.infoText.setText(text);
  }

  finish(success) {
    if (this.finished) return;
    this.finished = true;
    this.input.enabled = false;
    audio.setMood('station');
    this.cameras.main.fadeOut(success ? 460 : 220, 2, 4, 10);
    this.time.delayedCall(success ? 500 : 260, () => {
      this.scene.stop();
      if (this.onExit) this.onExit(!!success);
    });
  }
}
