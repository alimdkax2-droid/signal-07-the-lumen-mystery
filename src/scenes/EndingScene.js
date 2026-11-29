// Closing scene: epilogue, investigation stats and the two exits.
import Phaser from 'phaser';
import { ENDINGS, MISSIONS } from '../data/story.js';
import { audio } from '../core/audio.js';
import { UI, FONT_UI, FONT_BODY, panel } from '../ui/theme.js';
import { saveManager } from '../core/save.js';

export class EndingScene extends Phaser.Scene {
  constructor() {
    super('Ending');
  }

  init(data) {
    this.endingId = data.ending === 'respond' ? 'respond' : 'contain';
    this.state = data.state || saveManager.peek() || {
      evidence: [],
      logs: [],
      playtime: 0,
      startedAt: Date.now(),
      mission: 5,
    };
    this.optionIndex = 0;
    this.typing = false;
  }

  create() {
    const ending = ENDINGS[this.endingId];
    const tone = ending.tone === 'amber' ? '#f2c069' : '#7fe3e0';
    this.add.image(0, 0, 'endingBg').setOrigin(0).setDepth(0);
    this.tweens.add({
      targets: this.children.list[0],
      scale: 1.02,
      duration: 22000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.add.particles(0, 0, 'dust', {
      x: { min: 0, max: 512 },
      y: { min: 120, max: 288 },
      lifespan: 7000,
      speedY: { min: -12, max: -4 },
      speedX: { min: -4, max: 4 },
      scale: { start: 0.8, end: 0 },
      alpha: { start: 0.5, end: 0 },
      tint: 0x9fefff,
      frequency: 260,
    }).setDepth(2);
    this.add.image(0, 0, 'vignette').setOrigin(0).setDepth(3).setAlpha(0.75);
    this.scan = this.add.tileSprite(0, 0, 512, 288, 'scanlines').setOrigin(0).setDepth(4).setAlpha(0.4);

    panel(this, 36, 18, 440, 238, { depth: 6, alpha: 0.82, accent: ending.tone === 'amber' ? 0xf2c069 : 0x4fb4c6 });
    const title = this.add.text(256, 30, ending.title, {
      fontFamily: FONT_UI,
      fontSize: '14px',
      color: tone,
      stroke: '#04070c',
      strokeThickness: 3,
      align: 'center',
    });
    title.setOrigin(0.5);
    title.setDepth(8);
    const choice = this.add.text(
      256,
      50,
      this.endingId === 'respond' ? 'YOU CHOSE TO ANSWER THE LUMEN' : 'YOU CHOSE TO KEEP THE SILENCE',
      { fontFamily: FONT_UI, fontSize: '6px', color: '#7f93a8' },
    );
    choice.setOrigin(0.5);
    choice.setDepth(8);
    this.add.rectangle(56, 62, 400, 1, 0x2d4964, 1).setOrigin(0).setDepth(8);

    this.body = this.add.text(58, 70, '', {
      fontFamily: FONT_BODY,
      fontSize: '10px',
      color: '#d6e3ec',
      lineSpacing: 2,
      wordWrap: { width: 396, useAdvancedWrap: true },
    });
    this.body.setDepth(8);

    const full = ending.lines.join('\n\n');
    this.fullText = full;
    this.char = 0;
    this.typing = true;
    this.typeEvent = this.time.addEvent({
      delay: 11,
      loop: true,
      callback: () => {
        this.char += 1;
        this.body.setText(full.slice(0, this.char));
        if (this.char >= full.length) this.finishTyping();
      },
    });

    const minutes = Math.floor((this.state.playtime || 0) / 60000);
    const seconds = Math.floor(((this.state.playtime || 0) % 60000) / 1000);
    const stats = this.add.text(
      256,
      204,
      `RECORDS ${this.state.logs.length}/5   ·   EVIDENCE ${this.state.evidence.length}/3   ·   TIME ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`,
      { fontFamily: FONT_UI, fontSize: '6px', color: '#7fe3e0' },
    );
    stats.setOrigin(0.5);
    stats.setDepth(8);

    this.options = [
      { id: 'title', label: 'RETURN TO TITLE' },
      { id: 'new', label: 'NEW INVESTIGATION' },
    ];
    this.optionTexts = this.options.map((opt, i) => {
      const t = this.add.text(120 + i * 180, 224, opt.label, {
        fontFamily: FONT_UI,
        fontSize: '9px',
        color: '#9fb3c4',
      });
      t.setDepth(9);
      t.setInteractive({ useHandCursor: true });
      t.on('pointerover', () => {
        this.select(i);
      });
      t.on('pointerdown', () => {
        this.select(i);
        this.activate();
      });
      return t;
    });
    this.footHint = this.add.text(256, 248, 'E / ENTER SELECT   ·   ↑ ↓ CHOOSE   ·   CLICK TO SKIP TEXT', {
      fontFamily: FONT_UI,
      fontSize: '5px',
      color: '#5f7c8f',
    });
    this.footHint.setOrigin(0.5);
    this.footHint.setDepth(9);
    this.select(0);
    this.input.keyboard.on('keydown', (event) => this.onKey(event));
    this.input.on('pointerdown', () => {
      if (this.typing) this.finishTyping();
    });
    audio.setMood('ending');
    this.cameras.main.fadeIn(700, 4, 8, 16);
  }

  finishTyping() {
    this.typing = false;
    if (this.typeEvent) {
      this.typeEvent.remove();
      this.typeEvent = null;
    }
    if (this.body) this.body.setText(this.fullText);
  }

  select(index) {
    this.optionIndex = index;
    this.optionTexts.forEach((t, i) => {
      t.setColor(i === index ? '#f2c069' : '#9fb3c4');
      t.setText(i === index ? `> ${this.options[i].label}` : `  ${this.options[i].label}`);
    });
    audio.uiMove();
  }

  onKey(event) {
    const key = event.key;
    if (this.typing) {
      if (['e', 'E', 'Enter', ' '].includes(key)) this.finishTyping();
      return;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'a' || key === 'A' || key === 'd' || key === 'D') {
      this.select(1 - this.optionIndex);
    } else if (key === 'Enter' || key === ' ' || key === 'e' || key === 'E') {
      this.activate();
    }
  }

  activate() {
    audio.uiSelect();
    const choice = this.options[this.optionIndex].id;
    this.cameras.main.fadeOut(500, 2, 4, 10);
    this.time.delayedCall(520, () => {
      if (choice === 'new') {
        saveManager.clear();
        audio.setMood('station');
        this.scene.start('Station', { newGame: true });
      } else {
        audio.setMood('title');
        this.scene.start('Title');
      }
    });
  }
}
