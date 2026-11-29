// Puzzle 1: sweep a coherence filter over three noisy bands, then lock the
// repeating period of the revealed pulse. (Real ideas: filtering, periodicity.)
import Phaser from 'phaser';
import { PuzzleBase } from './PuzzleBase.js';
import { audio } from '../core/audio.js';
import { FONT_UI, FONT_BODY, panel } from '../ui/theme.js';

const N = 440;
const PERIOD = 36;
const BANDS = [
  { from: 70, to: 104, label: 'BAND A' },
  { from: 158, to: 196, label: 'BAND B' },
  { from: 258, to: 292, label: 'BAND C' },
];

export class RestorePuzzle extends PuzzleBase {
  constructor() {
    super('RestorePuzzle');
  }

  create() {
    this.createShell({
      title: 'SIGNAL RESTORATION',
      subtitle: 'LAB A · SPECTRAL TERMINAL · SIGNAL 07',
      controls:
        'A/D OR MOUSE — SWEEP     HOLD E — LOCK FILTER     ←/→ — ADJUST PERIOD     SPACE — CONFIRM     H — HINT',
      hint:
        'The noise is loudest where the trace smears. Hold the filter over each noisy band until it clears, then match the interval between the remaining pulses.',
    });
    this.stage = 1;
    this.probe = 40;
    this.pointerHold = false;
    this.period = 24;
    this.bands = BANDS.map((b) => ({ ...b, progress: 0 }));
    this.cleaned = 0;
    this.frame = 0;
    this.tickCooldown = 0;
    this.successReady = false;
    this.buildWave();
    this.g = this.add.graphics().setDepth(4);
    this.probeG = this.add.graphics().setDepth(8);
    this.overlay = this.add.container(0, 0).setDepth(20);
    this.keys = this.input.keyboard.addKeys({
      left: 'A',
      right: 'D',
      left2: 'LEFT',
      right2: 'RIGHT',
      hold: 'E',
      confirm: 'SPACE',
    });

    this.input.on('pointermove', (pointer) => {
      if (this.stage > 2 || this.finished) return;
      const { x, y, w, h } = this.scope;
      if (pointer.x < x || pointer.x > x + w || pointer.y < y || pointer.y > y + h) return;
      this.probe = Math.round(((pointer.x - x - 4) / (w - 8)) * (N - 1));
    });
    this.input.on('pointerdown', (pointer) => {
      if (this.stage > 2) return;
      this.pointerHold = true;
      const { x, y, w, h } = this.scope;
      if (pointer.x >= x && pointer.x <= x + w && pointer.y >= y && pointer.y <= y + h) {
        this.probe = Math.round(((pointer.x - x - 4) / (w - 8)) * (N - 1));
      }
    });
    this.input.on('pointerup', () => {
      this.pointerHold = false;
    });

    this.input.keyboard.on('keydown', (event) => {
      if (this.stage === 2) {
        if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
          this.period = Math.max(20, this.period - 2);
          audio.uiMove();
        } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
          this.period = Math.min(52, this.period + 2);
          audio.uiMove();
        } else if (event.key === ' ' || event.key === 'Enter') {
          event.preventDefault?.();
          this.tryConfirmPeriod();
        }
      }
      if (this.stage === 3 && this.successReady && ['e', 'E', 'Enter', ' '].includes(event.key)) {
        audio.uiSelect();
        this.finish(true);
      }
    });

    this.setStatus('CARRIER ACQUIRED · 3 NOISE BANDS', 'FILTER 0%');
    this.setInfo('Sweep the probe across the waveform. Find the thick noise bands.');
    this.draw();
  }

  buildWave() {
    this.wave = [];
    for (let i = 0; i < N; i++) {
      const phase = i % PERIOD;
      let v = Math.sin(i * 0.061) * 0.16 + Math.sin(i * 0.021 + 1.3) * 0.1;
      for (const p of [3, 9, 15]) {
        const d = phase - p;
        if (d >= 0 && d < 7) v += 0.6 * Math.exp(-d / 2.4);
      }
      v += Math.sin(i * 0.83) * 0.015;
      this.wave.push(v);
    }
  }

  noiseAt(i, seedFrame) {
    let v = 0;
    for (const band of this.bands) {
      if (i >= band.from && i <= band.to && band.progress < 1) {
        const remain = 1 - band.progress;
        const h = Math.sin(i * 12.9898 + seedFrame * 78.233) * 43758.5453;
        const r = h - Math.floor(h);
        const h2 = Math.sin(i * 4.1414 + seedFrame * 21.11) * 24634.6345;
        const r2 = h2 - Math.floor(h2);
        v += ((r * 2 - 1) * 0.55 + (r2 * 2 - 1) * 0.22) * remain;
      }
    }
    return v;
  }

  draw() {
    const { x, y, w, h } = this.scope;
    const g = this.g;
    const centerY = y + h / 2 + 4;
    const amp = h * 0.34;
    const px = (i) => x + 6 + (i / (N - 1)) * (w - 12);
    const py = (v) => centerY - Math.max(-1.25, Math.min(1.25, v)) * amp;
    g.clear();
    g.lineStyle(1, 0x1b3145, 0.9);
    g.lineBetween(x + 6, centerY, x + w - 6, centerY);
    g.lineStyle(1, 0x123447, 0.5);
    g.lineBetween(x + 6, centerY - amp, x + w - 6, centerY - amp);
    g.lineBetween(x + 6, centerY + amp, x + w - 6, centerY + amp);

    for (const band of this.bands) {
      const bx = px(band.from);
      const bw = px(band.to) - bx;
      if (band.progress < 1) {
        g.fillStyle(0x5c2530, 0.18 * (1 - band.progress));
        g.fillRect(bx, y + 6, bw, h - 12);
        g.lineStyle(1, 0xe26a6e, 0.5);
        g.lineBetween(bx, y + 6, bx, y + h - 6);
        g.lineBetween(bx + bw, y + 6, bx + bw, y + h - 6);
      } else {
        g.lineStyle(1, 0x4fb4c6, 0.4);
        g.lineBetween(bx, y + 6, bx + bw, y + 6);
      }
    }

    let prev = null;
    for (let i = 0; i < N; i++) {
      const v = this.wave[i] * 0.85 + this.noiseAt(i, this.frame);
      const cx = px(i);
      const cy = py(v);
      if (prev) {
        g.lineStyle(1, 0x7fe3e0, 0.85);
        g.lineBetween(prev.x, prev.y, cx, cy);
        g.lineStyle(1, 0x4fb4c6, 0.16);
        g.lineBetween(prev.x, prev.y + 1, cx, cy + 1);
      }
      prev = { x: cx, y: cy };
    }

    for (const band of this.bands) {
      const bx = px(band.from);
      const bw = px(band.to) - bx;
      g.fillStyle(0x081420, 0.9);
      g.fillRect(bx, y + h - 12, bw, 4);
      g.fillStyle(0x4fb4c6, 0.9);
      g.fillRect(bx + 1, y + h - 11, (bw - 2) * band.progress, 2);
    }

    const pg = this.probeG;
    pg.clear();
    const probeX = px(this.probe);
    const inBand = this.bandAt(Math.round(this.probe));
    const tone = inBand && inBand.progress < 1 ? 0xf2c069 : 0x4fb4c6;
    pg.lineStyle(1, tone, 0.85);
    pg.lineBetween(probeX, y + 4, probeX, y + h - 4);
    pg.fillStyle(tone, 1);
    pg.fillTriangle(probeX - 3, y + 4, probeX + 3, y + 4, probeX, y + 10);
    pg.lineStyle(1, tone, 0.22);
    pg.lineBetween(probeX - 1, y + 4, probeX - 1, y + h - 4);
    pg.lineBetween(probeX + 1, y + 4, probeX + 1, y + h - 4);

    if (this.stage === 2) {
      pg.lineStyle(1, 0xf2c069, 0.4);
      for (let start = 10; start + this.period < N; start += this.period) {
        const lx = px(start);
        for (let yy = y + 8; yy < y + h - 8; yy += 4) pg.lineBetween(lx, yy, lx, yy + 2);
      }
    }

    if (!this.noiseLabels) {
      this.noiseLabels = this.bands.map((band) => {
        const t = this.add.text(px(band.from) + 2, y + 8, band.label, {
          fontFamily: FONT_UI,
          fontSize: '5px',
          color: '#ef7b78',
        });
        t.setDepth(9);
        return t;
      });
    }
    this.noiseLabels.forEach((t, i) => {
      const band = this.bands[i];
      t.setX(px(band.from) + 2);
      t.setColor(band.progress >= 1 ? '#7fe3e0' : '#ef7b78');
      t.setText(
        band.progress >= 1
          ? `${band.label} · CLEAN`
          : `${band.label} · ${Math.round(band.progress * 100)}%`,
      );
    });
  }

  bandAt(i) {
    return this.bands.find((b) => i >= b.from && i <= b.to) || null;
  }

  update(time, delta) {
    if (this.finished) return;
    this.frame += 1;
    const dt = Math.min(0.05, delta / 1000);
    const k = this.keys;
    if (this.stage < 3) {
      const left = k.left.isDown || k.left2.isDown;
      const right = k.right.isDown || k.right2.isDown;
      if (this.stage === 1) {
        if (left) this.probe = Math.max(4, this.probe - 120 * dt);
        if (right) this.probe = Math.min(N - 5, this.probe + 120 * dt);
        const holding = k.hold.isDown || this.pointerHold;
        const band = this.bandAt(Math.round(this.probe));
        if (holding && band && band.progress < 1) {
          band.progress = Math.min(1, band.progress + dt * 0.55);
          this.tickCooldown -= dt;
          if (this.tickCooldown <= 0) {
            this.tickCooldown = 0.11;
            audio.tick();
          }
          if (this.frame % 4 === 0) this.emitCleanSparks(this.probe);
          if (band.progress >= 1) {
            band.progress = 1;
            this.cleaned += 1;
            audio.clean();
            this.flashBand(band);
            if (this.cleaned >= this.bands.length) this.startPeriodStage();
          }
        }
      }
    }
    if (this.stage === 1) {
      const overall = Math.round((this.cleaned / this.bands.length) * 100);
      const probeBand = this.bandAt(Math.round(this.probe));
      this.setStatus(
        `CARRIER ACQUIRED · ${this.cleaned}/${this.bands.length} BANDS CLEAN`,
        probeBand ? `FILTER ${Math.round(probeBand.progress * 100)}%` : `FILTER ${overall}%`,
      );
    } else if (this.stage === 2) {
      const align = Math.max(0, 100 - Math.abs(this.period - PERIOD) * 4);
      this.setStatus('ENVELOPE EXPOSED · LOCK THE PERIOD', `PERIOD ${this.period} · ALIGN ${align}%`);
    } else if (this.stage === 3) {
      const pulse = Math.sin(time / 260) * 0.5 + 0.5;
      this.setStatus('SIGNAL 07 · RESTORED', `${Math.round(80 + pulse * 20)}% COHERENCE`);
    }
    this.draw();
  }


  emitCleanSparks(i) {
    const { x, y, w, h } = this.scope;
    const px = x + 6 + (i / (N - 1)) * (w - 12);
    const py = y + h / 2 + (Math.random() - 0.5) * 26;
    const spark = this.add
      .image(px, py, 'spark')
      .setTint(0x7fe3e0)
      .setDepth(10)
      .setAlpha(0.9)
      .setScale(0.8)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({
      targets: spark,
      y: py - 8 - Math.random() * 6,
      alpha: 0,
      duration: 380,
      onComplete: () => spark.destroy(),
    });
  }

  flashBand(band) {
    const { x, y, w, h } = this.scope;
    const px = x + 6 + (band.from / (N - 1)) * (w - 12);
    const bw = ((band.to - band.from) / (N - 1)) * (w - 12);
    const flash = this.add.graphics().setDepth(11);
    flash.fillStyle(0xc4fffa, 0.4);
    flash.fillRect(px, y + 6, bw, h - 12);
    this.tweens.add({
      targets: flash,
      alpha: 0,
      duration: 500,
      onComplete: () => flash.destroy(),
    });
  }

  startPeriodStage() {
    this.stage = 2;
    this.probe = Math.round(N / 2);
    this.period = 24;
    audio.success();
    this.setInfo('Bands clear. Match the repeating interval between pulse groups. ←/→ ADJUST, SPACE CONFIRM.');
    this.showBanner('ENVELOPE EXPOSED', 'MATCH THE REPEATING PERIOD');
  }

  tryConfirmPeriod() {
    if (this.period === PERIOD) {
      this.stage = 3;
      audio.discovery();
      this.showSuccess();
    } else {
      audio.error();
      const diff = Math.abs(this.period - PERIOD);
      this.setInfo(
        diff < 6
          ? 'Close. Watch where the pulsing peaks line up with the dashed markers.'
          : 'Not aligned. The repeated pulse group should sit exactly between markers.',
      );
      if (!this.registry.get('reducedMotion')) this.cameras.main.shake(90, 0.002);
    }
  }

  showBanner(title, subtitle) {
    const root = this.add.container(0, 0).setDepth(15);
    root.add(panel(this, 146, 78, 220, 56, { depth: 16, alpha: 0.92, accent: 0xf2c069 }));
    const t = this.add.text(256, 88, title, {
      fontFamily: FONT_UI,
      fontSize: '10px',
      color: '#f2c069',
      stroke: '#04070c',
      strokeThickness: 2,
    });
    t.setOrigin(0.5);
    const s = this.add.text(256, 106, subtitle, {
      fontFamily: FONT_BODY,
      fontSize: '9px',
      color: '#c8d4e0',
    });
    s.setOrigin(0.5);
    root.add([t, s]);
    this.tweens.add({
      targets: root,
      alpha: 0,
      delay: 1600,
      duration: 400,
      onComplete: () => root.destroy(true),
    });
  }

  showSuccess() {
    this.overlay.removeAll(true);
    this.overlay.add(this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.85).setOrigin(0));
    this.overlay.add(panel(this, 96, 58, 320, 132, { depth: 21, alpha: 0.97, accent: 0xf2c069 }));
    const t = this.add.text(256, 68, 'SIGNAL RESTORED', {
      fontFamily: FONT_UI,
      fontSize: '14px',
      color: '#f2c069',
      stroke: '#04070c',
      strokeThickness: 2,
    });
    t.setOrigin(0.5);
    const sub = this.add.text(256, 88, 'PULSE 07 · 3 BEATS · 36-FRAME PERIOD', {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#7fe3e0',
    });
    sub.setOrigin(0.5);
    const body = this.add.text(256, 108, 'The envelope is not random. It repeats.', {
      fontFamily: FONT_BODY,
      fontSize: '10px',
      color: '#d6e3ec',
      align: 'center',
      wordWrap: { width: 280 },
    });
    body.setOrigin(0.5, 0);
    const foot = this.add.text(256, 168, 'E  ARCHIVE EVIDENCE', {
      fontFamily: FONT_UI,
      fontSize: '8px',
      color: '#c4fffa',
    });
    foot.setOrigin(0.5);
    this.overlay.add([t, sub, body, foot]);
    this.tweens.add({ targets: foot, alpha: 0.35, duration: 620, yoyo: true, repeat: -1 });
    this.overlay.setAlpha(0);
    this.tweens.add({ targets: this.overlay, alpha: 1, duration: 300 });
    this.successReady = true;
    this.setInfo('Evidence recovered. Press E to archive the reconstructed signal.');
  }
}

