// Puzzle 3: rebuild Dr. Voss's final record by ordering five timestamped
// fragments. Clues live in the timestamps and in the collected evidence.
import Phaser from 'phaser';
import { PuzzleBase } from './PuzzleBase.js';
import { audio } from '../core/audio.js';
import { FONT_UI, FONT_BODY, panel } from '../ui/theme.js';
import { EVIDENCE } from '../data/story.js';

const RECORDS = [
  {
    order: 0,
    stamp: 'Y12 · D04',
    short: 'FIRST LISTEN',
    title: 'FIRST LISTEN',
    text:
      'Cycle 11 confirms the envelope repeats every 2.4 seconds. Mara wants me to stop calling it a heartbeat. She is right. A heartbeat does not keep an appointment.',
  },
  {
    order: 1,
    stamp: 'Y12 · D21',
    short: 'GROWTH',
    title: 'GROWTH',
    text:
      'Culture 07 mirrors the phrase. When we play it, every membrane answers. HQ is moving the experiment to Lab B and pretending it was their idea.',
  },
  {
    order: 2,
    stamp: 'Y13 · D02',
    short: 'OVERLAP',
    title: 'THE OVERLAP',
    text:
      'Every station on the network is receiving its own answer. The phrase is identical in all twelve logs. We did not teach anyone the second half.',
  },
  {
    order: 3,
    stamp: 'Y13 · D09',
    short: 'ANSWER',
    title: 'THE ANSWER',
    text:
      'Every station is transmitting simultaneously. The network cannot distinguish listening from replying. I am initiating the Silence Protocol.',
  },
  {
    order: 4,
    stamp: 'Y13 · D17',
    short: 'SILENCE',
    title: 'THE SILENCE',
    text:
      'Relay down. Lab B sealed. I am staying behind to keep the archive honest. If anyone reads this: do not restore the network. Restore the meaning.',
  },
];

const START_ORDER = [2, 4, 1, 3, 0];

export class SequencePuzzle extends PuzzleBase {
  constructor() {
    super('SequencePuzzle');
  }

  create() {
    this.createShell({
      title: 'RECORD RECONSTRUCTION',
      subtitle: 'ARCHIVE · VOSS SEQUENCE · 5 FRAGMENTS',
      controls:
        '←/→ SELECT FRAGMENT     A/D MOVE SELECTED     ENTER RUN RECONSTRUCTION     MOUSE CLICK / ARROWS     H — HINT',
      hint:
        'Timestamps are the skeleton: Y12 is the first year of the experiment, Y13 the last. The evidence on the left explains why the order matters.',
    });
    this.order = START_ORDER.map((i) => RECORDS[i]);
    this.selected = 0;
    this.results = null;
    this.successReady = false;
    this.attempts = 0;
    this.validated = false;
    this.cardsLayer = this.add.container(0, 0).setDepth(9);
    this.detailTitle = this.add.text(220, 50, '', {
      fontFamily: FONT_UI,
      fontSize: '9px',
      color: '#f2c069',
    });
    this.detailStamp = this.add.text(482, 50, '', {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#7fe3e0',
      origin: [1, 0],
    });
    this.detailText = this.add.text(220, 64, '', {
      fontFamily: FONT_BODY,
      fontSize: '9px',
      color: '#c8d4e0',
      lineSpacing: 2,
      wordWrap: { width: 262, useAdvancedWrap: true },
    });
    this.detailTitle.setDepth(8);
    this.detailStamp.setDepth(8);
    this.detailText.setDepth(8);
    this.overlay = this.add.container(0, 0).setDepth(20);
    this.buildEvidencePanel();
    this.rebuild();
    this.input.keyboard.on('keydown', (event) => this.onKey(event));
    this.setStatus('5 FRAGMENTS · SCROLL OFFLINE', 'ORDER 0/5 CONFIRMED');
    this.setInfo('Sort the fragments from earliest memory to last. Use A/D to move one.');
  }

  buildEvidencePanel() {
    const g = this.add.graphics().setDepth(4);
    g.fillStyle(0x061019, 1);
    g.fillRect(24, 44, 180, 144);
    g.lineStyle(1, 0x2d4964, 1);
    g.strokeRect(24.5, 44.5, 179, 143);
    g.fillStyle(0xf2c069, 0.9);
    g.fillRect(24, 44, 2, 144);
    // detail panel backing
    g.fillStyle(0x061019, 1);
    g.fillRect(212, 44, 276, 76);
    g.lineStyle(1, 0x2d4964, 1);
    g.strokeRect(212.5, 44.5, 275, 75);
    this.add
      .text(34, 50, 'COLLECTED EVIDENCE', { fontFamily: FONT_UI, fontSize: '6px', color: '#f2c069' })
      .setDepth(6);
    const state = this.registry.get('stationState') || {};
    const ids = Array.isArray(state.evidence) ? state.evidence : [];
    if (!ids.length) {
      this.add
        .text(34, 68, 'No evidence catalogued.', {
          fontFamily: FONT_BODY,
          fontSize: '8px',
          color: '#7f93a8',
          wordWrap: { width: 156 },
        })
        .setDepth(6);
    } else {
      ids.slice(0, 4).forEach((id, i) => {
        const ev = EVIDENCE[id];
        if (!ev) return;
        const y = 64 + i * 26;
        this.add.image(40, y + 6, ev.icon || 'icon_signal').setScale(0.55).setDepth(6);
        this.add
          .text(50, y, ev.title, { fontFamily: FONT_UI, fontSize: '6px', color: '#7fe3e0' })
          .setDepth(6);
        this.add
          .text(50, y + 9, ev.meta.split('·')[0].trim(), {
            fontFamily: FONT_UI,
            fontSize: '5px',
            color: '#7f93a8',
          })
          .setDepth(6);
      });
    }
    this.add
      .text(34, 166, 'TIMESTAMP ORDER', { fontFamily: FONT_UI, fontSize: '5px', color: '#4fb4c6' })
      .setDepth(6);
    this.add
      .text(34, 175, 'Y12 D04 → Y13 D17', { fontFamily: FONT_UI, fontSize: '5px', color: '#c8d4e0' })
      .setDepth(6);
  }

  cardGeometry(slot) {
    const cardW = 50;
    const cardH = 62;
    const startX = 214;
    const step = 54;
    const y = 124;
    return { x: startX + slot * step, y, w: cardW, h: cardH };
  }

  rebuild() {
    if (!this.cardsLayer) return;
    this.cardsLayer.removeAll(true);
    this.order.forEach((rec, slot) => {
      const { x, y, w, h } = this.cardGeometry(slot);
      const selected = slot === this.selected;
      const g = this.add.graphics();
      g.fillStyle(0x0a1622, 1);
      g.fillRect(x, y, w, h);
      g.lineStyle(1, selected ? 0xf2c069 : 0x2d4964, 1);
      g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
      if (selected) {
        g.fillStyle(0xf2c069, 0.9);
        g.fillRect(x, y, w, 2);
        g.fillTriangle(x + w / 2 - 3, y - 5, x + w / 2 + 3, y - 5, x + w / 2, y);
      }
      if (this.results) {
        const ok = this.results[slot];
        g.lineStyle(2, ok ? 0x86e08a : 0xe26a6e, 1);
        if (ok) {
          g.lineBetween(x + w - 14, y + 8, x + w - 11, y + 11);
          g.lineBetween(x + w - 11, y + 11, x + w - 6, y + 5);
        } else {
          g.lineBetween(x + w - 13, y + 6, x + w - 7, y + 12);
          g.lineBetween(x + w - 7, y + 6, x + w - 13, y + 12);
        }
      }
      this.cardsLayer.add(g);
      this.cardsLayer.add(
        this.add.text(x + 4, y + 4, `0${slot + 1}`, {
          fontFamily: FONT_UI,
          fontSize: '5px',
          color: selected ? '#f2c069' : '#4fb4c6',
        }),
      );
      this.cardsLayer.add(
        this.add.text(x + w - 4, y + 4, rec.stamp.replace(/ /g, ''), {
          fontFamily: FONT_UI,
          fontSize: '4px',
          color: '#6f8498',
          origin: [1, 0],
        }),
      );
      this.cardsLayer.add(
        this.add.text(x + 4, y + 16, rec.short, {
          fontFamily: FONT_UI,
          fontSize: '5px',
          color: selected ? '#c4fffa' : '#b8c8d8',
          wordWrap: { width: w - 8 },
        }),
      );
      // mini waveform fingerprint
      const wg = this.add.graphics();
      const base = y + 44;
      for (let i = 0; i < 20; i++) {
        const t = i / 19;
        const v =
          Math.sin(i * 0.9 + rec.order * 1.7) * 0.5 +
          (i % 6 < 2 ? 0.35 * Math.sin(i * 2.1 + rec.order) : 0);
        const yy = base - v * 7;
        wg.fillStyle(0x4fb4c6, 0.8);
        wg.fillRect(x + 5 + Math.round(t * 40), Math.round(yy), 1, 1);
      }
      this.cardsLayer.add(wg);
      // move arrows
      const left = this.add
        .text(x + 4, y + h - 12, '◀', {
          fontFamily: FONT_UI,
          fontSize: '6px',
          color: '#4fb4c6',
        })
        .setInteractive({ useHandCursor: true });
      left.on('pointerdown', () => {
        this.selected = slot;
        this.moveSelected(-1);
      });
      const right = this.add
        .text(x + w - 10, y + h - 12, '▶', {
          fontFamily: FONT_UI,
          fontSize: '6px',
          color: '#4fb4c6',
        })
        .setInteractive({ useHandCursor: true });
      right.on('pointerdown', () => {
        this.selected = slot;
        this.moveSelected(1);
      });
      this.cardsLayer.add([left, right]);
      const zone = this.add.rectangle(x, y, w, h, 0xffffff, 0.001).setOrigin(0);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerdown', () => {
        this.selected = slot;
        audio.uiMove();
        this.rebuild();
      });
      this.cardsLayer.add(zone);
    });
    const rec = this.order[this.selected];
    this.detailTitle.setText(rec.title);
    this.detailStamp.setText(rec.stamp);
    this.detailText.setText(rec.text);
    const correct = this.results ? this.results.filter(Boolean).length : 0;
    this.setStatus(
      `5 FRAGMENTS · ${this.results ? `${correct}/5 CORRECT` : 'SCROLL OFFLINE'}`,
      `SLOT 0${this.selected + 1} · ${rec.stamp}`,
    );
  }


  onKey(event) {
    if (this.finished) return;
    const key = event.key;
    if (this.successReady) {
      if (['e', 'E', 'Enter', ' '].includes(key)) {
        audio.uiSelect();
        this.finish(true);
      }
      return;
    }
    if (key === 'ArrowLeft' || key === 'ArrowRight') {
      event.preventDefault?.();
      this.selected =
        key === 'ArrowLeft' ? (this.selected + this.order.length - 1) % this.order.length : (this.selected + 1) % this.order.length;
      audio.uiMove();
      this.rebuild();
    } else if (key === 'a' || key === 'A') {
      this.moveSelected(-1);
    } else if (key === 'd' || key === 'D') {
      this.moveSelected(1);
    } else if (key === 'Enter' || key === ' ') {
      this.validate();
    }
  }

  moveSelected(dir) {
    if (this.successReady) return;
    const from = this.selected;
    const to = from + dir;
    if (to < 0 || to >= this.order.length) {
      audio.error();
      return;
    }
    const tmp = this.order[from];
    this.order[from] = this.order[to];
    this.order[to] = tmp;
    this.selected = to;
    this.results = null;
    audio.uiMove();
    this.setInfo('Fragment moved. Run the reconstruction when the order feels right.');
    this.rebuild();
  }

  validate() {
    if (this.successReady) return;
    this.attempts += 1;
    this.results = this.order.map((rec, slot) => rec.order === slot);
    const correct = this.results.filter(Boolean).length;
    this.rebuild();
    if (correct === this.order.length) {
      audio.success();
      this.successReady = true;
      this.setStatus('VOSS SEQUENCE · COMPLETE', '5/5 CORRECT');
      this.setInfo('The record reads cleanly. Dr. Voss left us a warning and a choice.');
      this.showSuccess();
    } else {
      audio.error();
      this.cameras.main.shake(110, 0.002);
      const wrong = this.results.map((ok, i) => (!ok ? i + 1 : null)).filter(Boolean);
      this.setInfo(
        `Reconstruction incomplete. Slot${wrong.length > 1 ? 's' : ''} ${wrong.join(', ')} ${
          wrong.length > 1 ? 'are' : 'is'
        } out of sequence. Compare the timestamps again.`,
      );
      this.setStatus(`5 FRAGMENTS · ${correct}/5 CORRECT`, 'SCROLL UNSTABLE');
    }
  }

  showSuccess() {
    this.overlay.removeAll(true);
    this.overlay.add(this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.86).setOrigin(0));
    this.overlay.add(panel(this, 76, 44, 360, 176, { depth: 21, alpha: 0.98, accent: 0xf2c069 }));
    const t = this.add.text(256, 54, 'RECORD RECONSTRUCTED', {
      fontFamily: FONT_UI,
      fontSize: '13px',
      color: '#f2c069',
      stroke: '#04070c',
      strokeThickness: 2,
    });
    t.setOrigin(0.5);
    const sub = this.add.text(256, 74, 'VOSS SEQUENCE · 5/5 · ARCHIVE INTEGRITY RESTORED', {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#7fe3e0',
    });
    sub.setOrigin(0.5);
    const g = this.add.graphics();
    g.fillStyle(0x04101a, 1);
    g.fillRect(96, 88, 320, 60);
    g.lineStyle(1, 0x2d4964, 1);
    g.strokeRect(96.5, 88.5, 319, 59);
    // five fragments now in a clean staircase
    for (let i = 0; i < 5; i++) {
      const fx = 108 + i * 60;
      const fy = 132 - i * 6;
      g.fillStyle(0x4fb4c6, 0.35);
      g.fillRect(fx, fy, 44, 10);
      g.fillStyle(0xf2c069, 0.9);
      g.fillRect(fx, fy, 2, 10);
      g.fillStyle(0x7fe3e0, 0.25);
      g.fillRect(fx + 6, fy + 4, 32, 1);
    }
    const note = this.add.text(
      256,
      154,
      'The Silence was a decision. Every station answered at once, and the answer was enormous.',
      {
        fontFamily: FONT_BODY,
        fontSize: '9px',
        color: '#c8d4e0',
        align: 'center',
        wordWrap: { width: 326 },
      },
    );
    note.setOrigin(0.5, 0);
    const foot = this.add.text(256, 196, 'E  ARCHIVE EVIDENCE', {
      fontFamily: FONT_UI,
      fontSize: '8px',
      color: '#c4fffa',
    });
    foot.setOrigin(0.5);
    this.overlay.add([t, sub, g, note, foot]);
    this.tweens.add({ targets: foot, alpha: 0.35, duration: 620, yoyo: true, repeat: -1 });
    this.overlay.setAlpha(0);
    this.tweens.add({ targets: this.overlay, alpha: 1, duration: 300 });
  }
}

