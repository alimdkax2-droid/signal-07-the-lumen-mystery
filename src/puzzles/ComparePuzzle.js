// Puzzle 2: isolate the anomaly in each channel, then correlate them. Teaches
// windowed comparison and the idea of shared structure across signals.
import Phaser from 'phaser';
import { PuzzleBase } from './PuzzleBase.js';
import { audio } from '../core/audio.js';
import { FONT_UI, FONT_BODY, panel } from '../ui/theme.js';

const N = 440;
const ANOMALY_A = 90;
const ANOMALY_B = 282;

function motif(d) {
  let v = 0;
  for (const [start, amp] of [
    [0, 0.85],
    [4, 0.75],
    [8, 1],
  ]) {
    if (d >= start && d < start + 5) v += amp * Math.exp(-(d - start) / 1.8);
  }
  return v;
}

export class ComparePuzzle extends PuzzleBase {
  constructor() {
    super('ComparePuzzle');
  }

  create() {
    this.createShell({
      title: 'SIGNAL COMPARISON',
      subtitle: 'LAB B · DUAL-CHANNEL ANALYSIS',
      controls:
        'TAB — SWITCH CHANNEL     A/D — MOVE WINDOW     W/S — WIDTH     SPACE — COMPARE     H — HINT',
      hint:
        'Each channel hides one burst of activity. Park a window over the burst in both channels, widen it enough to hold the whole shape, then compare.',
    });
    this.active = 0;
    this.channels = [
      { label: 'CH A · LAB A PULSE', anomaly: ANOMALY_A, center: 46, width: 18, tone: 0x7fe3e0, score: 0 },
      { label: 'CH B · CULTURE 07', anomaly: ANOMALY_B, center: 370, width: 18, tone: 0x86e08a, score: 0 },
    ];
    this.waveA = this.makeChannel(ANOMALY_A, 1.2, 11);
    this.waveB = this.makeChannel(ANOMALY_B, 4.7, 23);
    this.g = this.add.graphics().setDepth(4);
    this.winG = this.add.graphics().setDepth(6);
    this.labels = [this.add.text(30, 52, 'CH A · LAB A PULSE', {
      fontFamily: FONT_UI,
      fontSize: '5px',
      color: '#7fe3e0',
    }).setDepth(7),
    this.add.text(30, 126, 'CH B · CULTURE 07', {
      fontFamily: FONT_UI,
      fontSize: '5px',
      color: '#86e08a',
    }).setDepth(7)];
    this.overlay = this.add.container(0, 0).setDepth(20);
    this.keys = this.input.keyboard.addKeys({
      left: 'A',
      right: 'D',
      up: 'W',
      down: 'S',
      swap: 'TAB',
      compare: 'SPACE',
      left2: 'LEFT',
      right2: 'RIGHT',
      up2: 'UP',
      down2: 'DOWN',
    });
    this.input.keyboard.on('keydown', (event) => {
      if (event.key === 'Tab') {
        event.preventDefault?.();
        if (!this.successReady) {
          this.active = 1 - this.active;
          audio.uiMove();
        }
      }
      if (!this.successReady && (event.key === 'ArrowUp' || event.key === 'w' || event.key === 'W')) {
        this.channels[this.active].width = Math.min(34, this.channels[this.active].width + 2);
        audio.uiMove();
      }
      if (!this.successReady && (event.key === 'ArrowDown' || event.key === 's' || event.key === 'S')) {
        this.channels[this.active].width = Math.max(8, this.channels[this.active].width - 2);
        audio.uiMove();
      }
      if (event.key === ' ' && !this.successReady) {
        event.preventDefault?.();
        this.attemptCompare();
      }
      if (this.successReady && ['e', 'E', 'Enter', ' '].includes(event.key)) {
        audio.uiSelect();
        this.finish(true);
      }
    });
    this.input.on('pointerdown', (pointer) => {
      if (pointer.y < 116) this.active = 0;
      else if (pointer.y < 190) this.active = 1;
      this.moveWindowToPointer(pointer);
    });
    this.input.on('pointermove', (pointer) => {
      if (pointer.isDown) this.moveWindowToPointer(pointer);
    });
    this.setStatus('DUAL CHANNEL · LIVE', 'TAB SWITCHES WINDOW');
    this.setInfo('Two signals. One anomaly each. Find the shape they share.');
    this.noiseSeed = 1;
    this.draw();
  }

  moveWindowToPointer(pointer) {
    if (this.successReady) return;
    const { x, w } = this.scope;
    const ch = this.channels[this.active];
    const t = (pointer.x - (x + 6)) / (w - 12);
    if (t >= 0 && t <= 1) ch.center = Math.round(t * (N - 1));
  }

  makeChannel(anomaly, phase, seed) {
    const arr = [];
    for (let i = 0; i < N; i++) {
      let v = Math.sin(i * 0.052 + phase) * 0.16 + Math.sin(i * 0.12 + seed) * 0.06;
      const d = i - anomaly;
      if (d >= 0 && d < 14) v += motif(d) * 0.82;
      arr.push(v);
    }
    return arr;
  }

  scoreFor(ch) {
    const dist = Math.abs(ch.center - ch.anomaly);
    const reach = ch.width / 2 + 3;
    const within = Math.max(0, 1 - dist / reach);
    const widthFactor = Math.min(1, ch.width / 18);
    return Math.round(Math.min(1, within * widthFactor) * 100);
  }

  draw() {
    const { x, y, w } = this.scope;
    const g = this.g;
    g.clear();
    const plots = [
      { top: y + 8, h: 54, wave: this.waveA, tone: 0x7fe3e0 },
      { top: y + 80, h: 54, wave: this.waveB, tone: 0x86e08a },
    ];
    plots.forEach((plot, ci) => {
      const centerY = plot.top + plot.h / 2;
      const amp = plot.h * 0.35;
      const px = (i) => x + 6 + (i / (N - 1)) * (w - 12);
      const py = (v) => centerY - Math.max(-1.2, Math.min(1.2, v)) * amp;
      g.lineStyle(1, 0x1b3145, 0.8);
      g.lineBetween(x + 6, centerY, x + w - 6, centerY);
      g.lineStyle(1, 0x123447, 0.4);
      g.lineBetween(x + 6, centerY - amp, x + w - 6, centerY - amp);
      g.lineBetween(x + 6, centerY + amp, x + w - 6, centerY + amp);
      let prev = null;
      for (let i = 0; i < N; i++) {
        const v = plot.wave[i] + Math.sin(i * 1.3 + this.noiseSeed * 3) * 0.028;
        const cx = px(i);
        const cy = py(v);
        if (prev) {
          g.lineStyle(1, plot.tone, 0.55);
          g.lineBetween(prev.x, prev.y, cx, cy);
        }
        prev = { x: cx, y: cy };
      }

      const ch = this.channels[ci];
      const chActive = this.active === ci;
      const winW = Math.max(10, (ch.width / (N - 1)) * (w - 12));
      const winX = px(ch.center) - winW / 2;
      g.fillStyle(ci === 0 ? 0x4fb4c6 : 0x6fb96f, chActive ? 0.14 : 0.07);
      g.fillRect(winX, plot.top + 2, winW, plot.h - 4);
      const tone = chActive ? 0xf2c069 : ci === 0 ? 0x4fb4c6 : 0x6fb96f;
      g.lineStyle(1, tone, chActive ? 0.95 : 0.5);
      g.lineBetween(winX, plot.top + 2, winX, plot.top + plot.h - 2);
      g.lineBetween(winX + winW, plot.top + 2, winX + winW, plot.top + plot.h - 2);
      g.lineBetween(winX, plot.top + 2, winX + 4, plot.top + 2);
      g.lineBetween(winX + winW - 4, plot.top + 2, winX + winW, plot.top + 2);
      g.lineBetween(winX, plot.top + plot.h - 2, winX + 4, plot.top + plot.h - 2);
      g.lineBetween(winX + winW - 4, plot.top + plot.h - 2, winX + winW, plot.top + plot.h - 2);
      g.lineStyle(1, tone, 0.7);
      g.lineBetween(px(ch.center), plot.top + 2, px(ch.center), plot.top + 6);
    });
    g.lineStyle(1, 0x2d4964, 0.8);
    g.lineBetween(x + 6, y + 76, x + w - 6, y + 76);
    this.labels.forEach((t, i) => {
      t.setColor(this.active === i ? '#f2c069' : i === 0 ? '#7fe3e0' : '#86e08a');
    });
  }

  update(time, delta) {
    if (this.finished) return;
    this.noiseSeed += 0.02;
    const dt = Math.min(0.05, delta / 1000);
    const k = this.keys;
    const ch = this.channels[this.active];
    if (this.successReady) {
      this.draw();
      return;
    }
    if (Phaser.Input.Keyboard.JustDown(k.swap)) {
      this.active = 1 - this.active;
      audio.uiMove();
      this.setInfo(`Editing ${this.active === 0 ? 'CHANNEL A' : 'CHANNEL B'}. Align its window on the burst.`);
    }
    const left = k.left.isDown || k.left2.isDown;
    const right = k.right.isDown || k.right2.isDown;
    if (left) ch.center = Math.max(0, ch.center - 110 * dt);
    if (right) ch.center = Math.min(N - 1, ch.center + 110 * dt);
    if (Phaser.Input.Keyboard.JustDown(k.up) || Phaser.Input.Keyboard.JustDown(k.up2)) {
      ch.width = Math.min(34, ch.width + 2);
      audio.uiMove();
    }
    if (Phaser.Input.Keyboard.JustDown(k.down) || Phaser.Input.Keyboard.JustDown(k.down2)) {
      ch.width = Math.max(8, ch.width - 2);
      audio.uiMove();
    }
    this.channels.forEach((c) => {
      c.score = this.scoreFor(c);
    });
    this.setStatus(
      `CH A ${this.channels[0].score}%  ·  CH B ${this.channels[1].score}%`,
      `WIN ${Math.round(ch.width)} · ${this.active === 0 ? 'CH A' : 'CH B'}`,
    );
    if (this.channels[0].score >= 85 && this.channels[1].score >= 85) {
      this.setInfo('MATCH DETECTED. Press SPACE to compare the two windows.');
      this.statusRight.setColor('#a8e39a');
    } else {
      this.setInfo('Tab switches channel. Align each window with the burst of spikes.');
      this.statusRight.setColor('#f2c069');
    }
    this.draw();
  }

  attemptCompare() {
    if (this.successReady) return;
    const a = this.channels[0].score;
    const b = this.channels[1].score;
    if (a >= 85 && b >= 85) {
      this.successReady = true;
      audio.discovery();
      this.setInfo('Correlation stable. The two channels share the same motif.');
      this.showSuccess();
    } else {
      audio.error();
      if (!this.registry.get('reducedMotion')) this.cameras.main.shake(100, 0.002);
      this.setInfo(
        a < b
          ? 'Channel A is not isolating its burst yet. Widen the window or centre it on the spikes.'
          : 'Channel B is not isolating its burst yet. Tab to it and centre the window.',
      );
    }
  }


  showSuccess() {
    this.overlay.removeAll(true);
    this.overlay.add(this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.85).setOrigin(0));
    this.overlay.add(panel(this, 88, 44, 336, 144, { depth: 21, alpha: 0.98, accent: 0xa8e39a }));
    const t = this.add.text(256, 54, 'SHARED RHYTHM', {
      fontFamily: FONT_UI,
      fontSize: '14px',
      color: '#a8e39a',
      stroke: '#04070c',
      strokeThickness: 2,
    });
    t.setOrigin(0.5);
    const sub = this.add.text(256, 74, 'CORRELATION 94% · INTERVAL STRUCTURE MATCH', {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#7fe3e0',
    });
    sub.setOrigin(0.5);
    const g = this.add.graphics();
    g.fillStyle(0x04101a, 1);
    g.fillRect(128, 84, 256, 46);
    g.lineStyle(1, 0x2d4964, 1);
    g.strokeRect(128.5, 84.5, 255, 45);
    for (let i = 0; i < 220; i++) {
      const d = i % 48;
      const spike = (d >= 4 && d < 9) || (d >= 14 && d < 18) || (d >= 24 && d < 30);
      const v = spike ? Math.exp(-(d % 10) / 3) : 0.06;
      const yy = 108 - v * 22;
      g.fillStyle(i % 2 ? 0x7fe3e0 : 0x86e08a, 0.6);
      g.fillRect(132 + i, yy, 1, 1);
    }
    const note = this.add.text(256, 136, 'Same three-beat phrase. Different tissue. Different year.', {
      fontFamily: FONT_BODY,
      fontSize: '9px',
      color: '#c8d4e0',
      align: 'center',
      wordWrap: { width: 300 },
    });
    note.setOrigin(0.5, 0);
    const foot = this.add.text(256, 164, 'E  ARCHIVE EVIDENCE', {
      fontFamily: FONT_UI,
      fontSize: '8px',
      color: '#c4fffa',
    });
    foot.setOrigin(0.5);
    this.overlay.add([t, sub, g, note, foot]);
    this.tweens.add({ targets: foot, alpha: 0.35, duration: 620, yoyo: true, repeat: -1 });
    this.overlay.setAlpha(0);
    this.tweens.add({ targets: this.overlay, alpha: 1, duration: 300 });
    this.successReady = true;
    this.setInfo('Evidence recovered. Press E to archive the correlation.');
  }
}

