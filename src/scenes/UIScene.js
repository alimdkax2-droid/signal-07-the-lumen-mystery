// Game UI overlay: pixel HUD, contextual prompts, toast feed, animated dialogue,
// discovery cards, archive, pause/settings and the final choice.
import Phaser from 'phaser';
import { audio } from '../core/audio.js';
import { saveManager } from '../core/save.js';
import { UI, FONT_UI, FONT_BODY, panel, label } from '../ui/theme.js';
import { SettingsPanel } from '../ui/settingsPanel.js';
import { MISSIONS, EVIDENCE, CONTROLS } from '../data/story.js';
import { LOGS } from '../data/world.js';

const SPEAKER = {
  pip: { name: 'PIP', color: UI.cyan, portrait: 'portrait_pip' },
  player: { name: 'YOU', color: UI.green, portrait: 'portrait_player' },
  lumen: { name: 'THE LUMEN', color: UI.violet, portrait: 'portrait_lumen' },
  voss: { name: 'DR. VOSS', color: UI.amber, portrait: 'portrait_voss' },
  system: { name: 'STATION', color: UI.amber, portrait: null },
};

export class UIScene extends Phaser.Scene {
  constructor() {
    super('UI');
  }

  create(data) {
    this.station = data.station;
    this.state = data.state;
    this.modal = null;
    this.toasts = [];
    this.promptLabel = null;
    this.hintTimer = 0;
    this.buildHud();
    this.buildPrompt();
    this.buildHints();
    this.input.keyboard.on('keydown', this.onKey, this);
    this.input.on('pointerdown', () => {
      if (this.modal && this.modal.type === 'dialogue') this.advanceDialogue();
    });
    if (this.station) this.station.onUiReady();
  }

  buildHud() {
    panel(this, 6, 6, 214, 30, { depth: 10, alpha: 0.82 });
    this.add.image(15, 21, 'icon_signal').setDepth(12).setScale(0.85);
    this.missionAct = label(this, 29, 10, 'ACT I · M1', {
      size: 6,
      color: UI.cyanDim,
      depth: 12,
    });
    this.missionTitle = label(this, 29, 18, 'THE FIRST PULSE', {
      size: 9,
      color: UI.amber,
      depth: 12,
    });
    this.objective = label(this, 10, 40, '', {
      size: 9,
      family: FONT_BODY,
      color: UI.text,
      depth: 10,
      wrap: 248,
      strokeThickness: 1,
    });

    panel(this, 394, 6, 112, 30, { depth: 10, alpha: 0.82, border: 0x2d4964 });
    this.add.image(404, 15, 'icon_record').setDepth(12).setScale(0.7);
    this.recordText = label(this, 416, 10, '0/5', { size: 7, color: UI.text, depth: 12 });
    this.add.image(404, 27, 'icon_signal').setDepth(12).setScale(0.7);
    this.evidenceText = label(this, 416, 22, '0/3', { size: 7, color: UI.text, depth: 12 });
    this.hudHint = label(this, 500, 40, 'H HINT · TAB ARCHIVE', {
      size: 6,
      color: '#59758a',
      depth: 10,
      origin: [1, 0],
    });
    this.tweens.add({ targets: this.hudHint, alpha: 0.25, duration: 2400, yoyo: true, repeat: -1 });
  }

  refreshHud(state) {
    if (state) this.state = state;
    const m = MISSIONS[this.state.mission] || MISSIONS[1];
    this.missionAct.setText(`${m.act} · M${m.id}`);
    this.missionTitle.setText(m.title);
    this.objective.setText(m.objective);
    this.recordText.setText(`${this.state.logs.length}/5`);
    this.evidenceText.setText(`${this.state.evidence.length}/3`);
    const allRecords = this.state.logs.length >= 5 && this.state.evidence.length >= 3;
    this.recordText.setColor(allRecords ? UI.amber : UI.text);
  }

  buildPrompt() {
    this.promptRoot = this.add.container(0, 0).setDepth(40).setVisible(false);
    this.promptPanel = this.add.graphics();
    this.promptRoot.add(this.promptPanel);
    this.promptText = this.add.text(256, 255, '', {
      fontFamily: FONT_UI,
      fontSize: '8px',
      color: '#c4fffa',
      stroke: '#04070c',
      strokeThickness: 2,
    });
    this.promptText.setOrigin(0.5);
    this.promptRoot.add(this.promptText);
    this.promptKey = this.add.text(0, 0, 'E', {
      fontFamily: FONT_UI,
      fontSize: '8px',
      color: '#f2c069',
    });
    this.promptRoot.add(this.promptKey);
    this.promptKeyBg = this.add.graphics();
    this.promptRoot.addAt(this.promptKeyBg, 1);
  }

  setPrompt(name, key = 'E') {
    if (!name) {
      this.promptLabel = null;
      if (this.promptRoot) this.promptRoot.setVisible(false);
      return;
    }
    this.promptLabel = name;
    this.promptText.setText(name.toUpperCase());
    this.promptKey.setText(key);
    const width = Math.min(330, Math.max(140, this.promptText.width + 54));
    const x = Math.round(256 - width / 2);
    const y = 244;
    this.promptPanel.clear();
    this.promptPanel.fillStyle(0x071019, 0.9);
    this.promptPanel.fillRect(x, y, width, 22);
    this.promptPanel.lineStyle(1, 0x2d4964, 1);
    this.promptPanel.strokeRect(x + 0.5, y + 0.5, width - 1, 21);
    this.promptPanel.lineStyle(1, 0x4fb4c6, 0.5);
    this.promptPanel.strokeRect(x + 1.5, y + 1.5, width - 3, 19);
    this.promptKey.setPosition(x + 8, y + 7);
    this.promptKeyBg.clear();
    this.promptKeyBg.fillStyle(0xf2c069, 0.14);
    this.promptKeyBg.fillRect(x + 6, y + 5, 12, 12);
    this.promptKeyBg.lineStyle(1, 0xf2c069, 0.8);
    this.promptKeyBg.strokeRect(x + 6.5, y + 5.5, 11, 11);
    this.promptText.setPosition(Math.round(x + 22 + (width - 22) / 2), y + 11);
    this.promptRoot.setVisible(true);
  }

  buildHints() {
    this.hints = label(this, 8, 278, 'E INTERACT   H HINT   TAB ARCHIVE   ESC PAUSE', {
      size: 6,
      color: '#567387',
      depth: 10,
    });
    this.hintTimer = 26000;
  }

  showRoomTitle(name, subtitle) {
    if (this.roomTitleRoot) this.roomTitleRoot.destroy(true);
    const root = this.add.container(0, 0).setDepth(45);
    const nameText = this.add.text(256, 74, name, {
      fontFamily: FONT_UI,
      fontSize: '15px',
      color: '#c4fffa',
      stroke: '#04070c',
      strokeThickness: 3,
      align: 'center',
    });
    nameText.setOrigin(0.5);
    const subText = this.add.text(256, 92, subtitle, {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#7fe3e0',
      stroke: '#04070c',
      strokeThickness: 2,
    });
    subText.setOrigin(0.5);
    const lineL = this.add.rectangle(152, 86, 64, 1, 0x4fb4c6, 0.5).setOrigin(0, 0.5);
    const lineR = this.add.rectangle(288, 86, 64, 1, 0x4fb4c6, 0.5).setOrigin(0, 0.5);
    root.add([lineL, lineR, nameText, subText]);
    root.setAlpha(0);
    this.tweens.add({ targets: root, alpha: 1, duration: 350 });
    this.tweens.add({
      targets: root,
      alpha: 0,
      delay: 2100,
      duration: 600,
      onComplete: () => root.destroy(true),
    });
    this.roomTitleRoot = root;
  }

  toast(text, opts = {}) {
    const icon = opts.icon || 'icon_signal';
    const tone = opts.tone === 'amber' ? UI.amber : opts.tone === 'red' ? UI.red : UI.cyan;
    const width = Math.min(268, Math.max(150, text.length * 5.4 + 36));
    const y = 74 + this.toasts.length * 22;
    const root = this.add.container(512, y).setDepth(60);
    const g = this.add.graphics();
    g.fillStyle(0x071019, 0.94);
    g.fillRect(0, 0, width, 19);
    g.lineStyle(1, 0x2d4964, 1);
    g.strokeRect(0.5, 0.5, width - 1, 18);
    g.fillStyle(0x4fb4c6, 0.9);
    g.fillRect(0, 0, 2, 19);
    root.add(g);
    root.add(this.add.image(12, 10, icon).setScale(0.62));
    root.add(
      this.add.text(24, 6, text.toUpperCase(), {
        fontFamily: FONT_UI,
        fontSize: '6px',
        color: tone,
      }),
    );
    this.toasts.push(root);
    if (this.registry.get('reducedMotion')) {
      root.setAlpha(0);
      this.tweens.add({ targets: root, alpha: 1, duration: 180 });
    } else {
      this.tweens.add({ targets: root, x: 512 - width - 6, duration: 240, ease: 'Cubic.easeOut' });
    }
    this.time.delayedCall(3000, () => {
      this.tweens.add({
        targets: root,
        alpha: 0,
        duration: 300,
        onComplete: () => {
          const idx = this.toasts.indexOf(root);
          if (idx >= 0) this.toasts.splice(idx, 1);
          root.destroy(true);
        },
      });
    });
  }

  notifyMission(mission) {
    if (!mission) return;
    this.objective.setAlpha(0);
    this.tweens.add({ targets: this.objective, alpha: 1, duration: 260 });
    const root = this.add.container(0, 0).setDepth(70);
    const g = panel(this, 106, 100, 300, 62, { depth: 71, alpha: 0.92, accent: 0xf2c069 });
    root.add(g);
    const act = this.add.text(256, 109, mission.act, {
      fontFamily: FONT_UI,
      fontSize: '7px',
      color: '#4fb4c6',
    });
    act.setOrigin(0.5);
    const title = this.add.text(256, 121, mission.title, {
      fontFamily: FONT_UI,
      fontSize: '12px',
      color: '#f2c069',
      stroke: '#04070c',
      strokeThickness: 2,
    });
    title.setOrigin(0.5);
    const obj = this.add.text(256, 140, mission.objective, {
      fontFamily: FONT_BODY,
      fontSize: '10px',
      color: '#c8d4e0',
      align: 'center',
      wordWrap: { width: 272 },
    });
    obj.setOrigin(0.5);
    root.add([act, title, obj]);
    root.setAlpha(0);
    this.tweens.add({ targets: root, alpha: 1, duration: 280 });
    this.tweens.add({
      targets: root,
      alpha: 0,
      delay: 2800,
      duration: 500,
      onComplete: () => root.destroy(true),
    });
    audio.uiSelect();
  }

  // --- DIALOGUE -------------------------------------------------------------
  showDialogue(lines, opts = {}) {
    if (!lines || !lines.length) {
      if (opts.onComplete) opts.onComplete();
      return;
    }
    this.destroyModal();
    this.setPrompt(null);
    const root = this.add.container(0, 0).setDepth(100);
    const g = panel(this, 24, 196, 464, 82, { depth: 101, alpha: 0.96 });
    root.add(g);

    const portraitFrame = this.add.graphics();
    portraitFrame.fillStyle(0x0a1622, 1);
    portraitFrame.fillRect(32, 204, 46, 46);
    portraitFrame.lineStyle(1, 0x2d4964, 1);
    portraitFrame.strokeRect(32.5, 204.5, 45, 45);
    portraitFrame.lineStyle(1, 0x4fb4c6, 0.4);
    portraitFrame.strokeRect(33.5, 205.5, 43, 43);
    root.add(portraitFrame);

    const portrait = this.add.image(55, 227, 'portrait_pip');
    portrait.setDisplaySize(42, 42);
    root.add(portrait);

    const speaker = label(this, 88, 202, '', { size: 7, color: UI.cyan, depth: 103 });
    root.add(speaker);

    const body = this.add.text(88, 216, '', {
      fontFamily: FONT_BODY,
      fontSize: '12px',
      color: '#d6e3ec',
      lineSpacing: 3,
      wordWrap: { width: 380, useAdvancedWrap: true },
      stroke: '#04070c',
      strokeThickness: 1,
    });
    root.add(body);

    const cont = this.add.text(472, 262, 'E  ▼', {
      fontFamily: FONT_UI,
      fontSize: '7px',
      color: '#f2c069',
    });
    cont.setOrigin(1, 0);
    root.add(cont);
    this.tweens.add({ targets: cont, alpha: 0.3, duration: 620, yoyo: true, repeat: -1 });

    const zone = this.add.rectangle(0, 0, 512, 288, 0x000000, 0.001).setOrigin(0);
    zone.setInteractive();
    zone.on('pointerdown', () => this.advanceDialogue());
    root.addAt(zone, 0);

    this.modal = {
      type: 'dialogue',
      root,
      lines,
      index: 0,
      char: 0,
      typing: false,
      body,
      speaker,
      portrait,
      onComplete: opts.onComplete,
      onBack: () => this.advanceDialogue(),
      handleKey: (key) => {
        if (['e', 'E', 'Enter', ' ', 'Escape'].includes(key)) this.advanceDialogue();
      },
    };
    if (this.station) this.station.setControlsEnabled(false);
    this.showLine(0);
  }

  showLine(index) {
    const modal = this.modal;
    if (!modal) return;
    const line = modal.lines[index];
    const meta = SPEAKER[line.who] || SPEAKER.system;
    modal.index = index;
    modal.char = 0;
    modal.typing = true;
    modal.body.setText('');
    modal.speaker.setText(meta.name);
    modal.speaker.setColor(meta.color);
    if (meta.portrait) {
      modal.portrait.setTexture(meta.portrait);
      modal.portrait.setVisible(true);
    } else {
      modal.portrait.setVisible(false);
    }
    if (line.who === 'pip' && this.station && this.station.pip) {
      this.station.pip.startTalking();
      if (line.mood) this.station.pip.flash(line.mood, 2200);
      audio.pip();
    } else if (this.station && this.station.pip) {
      this.station.pip.stopTalking();
    }
    modal.full = line.text;
    modal.typeEvent?.remove();
    modal.typeEvent = this.time.addEvent({
      delay: 14,
      loop: true,
      callback: () => this.typeNextChar(),
    });
  }

  typeNextChar() {
    const modal = this.modal;
    if (!modal || !modal.typing) return;
    modal.char += 1;
    const full = modal.full || '';
    modal.body.setText(full.slice(0, modal.char));
    if (modal.char % 4 === 0) audio.type();
    if (modal.char >= full.length) this.finishLine();
  }

  finishLine() {
    const modal = this.modal;
    if (!modal) return;
    modal.typing = false;
    modal.body.setText(modal.full);
    modal.typeEvent?.remove();
    modal.typeEvent = null;
  }

  advanceDialogue() {
    const modal = this.modal;
    if (!modal || modal.type !== 'dialogue') return;
    if (modal.typing) {
      this.finishLine();
      return;
    }
    if (modal.index + 1 < modal.lines.length) {
      audio.uiMove();
      this.showLine(modal.index + 1);
      return;
    }
    this.closeModal();
  }

  // --- DISCOVERY ------------------------------------------------------------
  showDiscovery(ev, onClose) {
    this.destroyModal();
    this.setPrompt(null);
    const root = this.add.container(0, 0).setDepth(110);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.86).setOrigin(0);
    dim.setInteractive();
    root.add(dim);
    const g = panel(this, 48, 18, 416, 252, { depth: 111, accent: 0xf2c069 });
    root.add(g);
    const header = this.add.text(256, 30, 'SIGNAL RECOVERED', {
      fontFamily: FONT_UI,
      fontSize: '7px',
      color: '#4fb4c6',
    });
    header.setOrigin(0.5);
    root.add(header);

    const iconBg = this.add.graphics();
    iconBg.fillStyle(0x0a1a26, 1);
    iconBg.fillCircle(256, 70, 22);
    iconBg.lineStyle(1, 0xf2c069, 0.8);
    iconBg.strokeCircle(256, 70, 22);
    iconBg.lineStyle(1, 0x4fb4c6, 0.3);
    iconBg.strokeCircle(256, 70, 27);
    root.add(iconBg);
    const icon = this.add.image(256, 70, ev.icon || 'icon_signal').setScale(2);
    root.add(icon);
    const pulses = this.add.graphics();
    pulses.lineStyle(1, 0x7fe3e0, 0.5);
    pulses.strokeCircle(0, 0, 30);
    pulses.setPosition(256, 70);
    root.add(pulses);
    this.tweens.add({
      targets: pulses,
      scale: 1.65,
      alpha: 0,
      duration: 1600,
      repeat: -1,
      ease: 'Sine.easeOut',
    });

    const title = this.add.text(256, 100, ev.title, {
      fontFamily: FONT_UI,
      fontSize: '14px',
      color: '#f2c069',
      stroke: '#04070c',
      strokeThickness: 2,
    });
    title.setOrigin(0.5);
    root.add(title);
    const meta = this.add.text(256, 118, ev.meta, {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#7fe3e0',
    });
    meta.setOrigin(0.5);
    root.add(meta);
    const summary = this.add.text(256, 131, ev.summary || '', {
      fontFamily: FONT_BODY,
      fontSize: '10px',
      color: '#c8d4e0',
      align: 'center',
      wordWrap: { width: 340 },
    });
    summary.setOrigin(0.5, 0);
    root.add(summary);
    const body = this.add.text(66, 158, ev.body || '', {
      fontFamily: FONT_BODY,
      fontSize: '9px',
      color: '#9fb3c4',
      lineSpacing: 2,
      wordWrap: { width: 380, useAdvancedWrap: true },
    });
    root.add(body);
    const foot = this.add.text(256, 252, 'E  CONTINUE', {
      fontFamily: FONT_UI,
      fontSize: '7px',
      color: '#f2c069',
    });
    foot.setOrigin(0.5);
    root.add(foot);
    this.tweens.add({ targets: foot, alpha: 0.35, duration: 620, yoyo: true, repeat: -1 });

    root.setAlpha(0);
    this.tweens.add({ targets: root, alpha: 1, duration: 260 });
    icon.setScale(1.4);
    this.tweens.add({ targets: icon, scale: 2, duration: 500, ease: 'Back.easeOut' });

    this.modal = {
      type: 'discovery',
      root,
      locked: true,
      onComplete: onClose,
      handleKey: (key) => {
        if (['e', 'E', 'Enter', ' ', 'Escape'].includes(key)) {
          if (this.time.now - this.modal.openedAt < 420) return;
          audio.uiSelect();
          this.closeModal();
        }
      },
    };
    this.modal.openedAt = this.time.now;
    if (this.station) this.station.setControlsEnabled(false);
  }

  showLog(log, onClose, isNew = false) {
    this.destroyModal();
    this.setPrompt(null);
    const root = this.add.container(0, 0).setDepth(100);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.8).setOrigin(0);
    dim.setInteractive();
    root.add(dim);
    root.add(panel(this, 66, 42, 380, 204, { depth: 101, accent: 0xf2c069 }));
    const tag = this.add.text(80, 52, isNew ? 'NEW RECORD' : 'ARCHIVE RECORD', {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: isNew ? '#f2c069' : '#4fb4c6',
    });
    root.add(tag);
    const title = this.add.text(80, 64, log.title, {
      fontFamily: FONT_UI,
      fontSize: '11px',
      color: '#c4fffa',
      wordWrap: { width: 340 },
    });
    root.add(title);
    const meta = this.add.text(80, 84, log.meta, {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#7fe3e0',
    });
    root.add(meta);
    const line = this.add.rectangle(80, 98, 344, 1, 0x2d4964, 1).setOrigin(0);
    root.add(line);
    const body = this.add.text(80, 106, log.body, {
      fontFamily: FONT_BODY,
      fontSize: '10px',
      color: '#c8d4e0',
      lineSpacing: 3,
      wordWrap: { width: 344, useAdvancedWrap: true },
    });
    root.add(body);
    const foot = this.add.text(432, 228, 'E  CLOSE', {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#f2c069',
      origin: [1, 0],
    });
    root.add(foot);
    root.setAlpha(0);
    this.tweens.add({ targets: root, alpha: 1, duration: 220 });
    this.modal = {
      type: 'log',
      root,
      onComplete: onClose,
      handleKey: (key) => {
        if (['e', 'E', 'Enter', ' ', 'Escape'].includes(key)) {
          if (this.time.now - this.modal.openedAt < 300) return;
          audio.uiBack();
          this.closeModal();
        }
      },
    };
    this.modal.openedAt = this.time.now;
    if (this.station) this.station.setControlsEnabled(false);
  }

  // --- ARCHIVE --------------------------------------------------------------
  caseFileText() {
    const m = MISSIONS[this.state.mission] || MISSIONS[1];
    const evidence =
      this.state.evidence.map((id) => `· ${EVIDENCE[id]?.title || id}`).join('\n') || '· none yet';
    return [
      `${m.act} — ${m.title}`,
      m.objective,
      '',
      `EVIDENCE ${this.state.evidence.length}/3`,
      evidence,
      '',
      `FIELD RECORDS ${this.state.logs.length}/5`,
      '',
      'The Lumen field, the relay and Station 07 are fictional.',
      'The analysis techniques you use are real:',
      'noise filtering, periodicity, and correlation.',
    ].join('\n');
  }

  archiveEntries() {
    const entries = [];
    for (const id of this.state.evidence) {
      const ev = EVIDENCE[id];
      if (!ev) continue;
      entries.push({
        kind: 'evidence',
        id,
        title: ev.title,
        meta: ev.meta,
        body: `${ev.summary}\n\n${ev.body}`,
        icon: ev.icon || 'icon_signal',
      });
    }
    for (const id of this.state.logs) {
      const log = LOGS[id];
      if (!log) continue;
      entries.push({
        kind: 'log',
        id,
        title: log.title,
        meta: log.meta,
        body: log.body,
        icon: 'icon_record',
      });
    }
    if (!entries.length) {
      entries.push({
        kind: 'empty',
        title: 'NO RECORDS YET',
        meta: 'ARCHIVE · EMPTY',
        body:
          'The archive is waiting. Restore the spectral terminal in Lab A, read every field slate you find, and the record will fill itself in.',
        icon: 'icon_record',
      });
    }
    entries.push({
      kind: 'mission',
      title: 'CASE FILE — STATION 07',
      meta: 'INVESTIGATION STATUS',
      body: this.caseFileText(),
      icon: 'icon_star',
    });
    return entries;
  }

  openArchive(returnToPause = false) {
    this.destroyModal();
    this.setPrompt(null);
    const entries = this.archiveEntries();
    const root = this.add.container(0, 0).setDepth(100);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.85).setOrigin(0);
    dim.setInteractive();
    root.add(dim);
    root.add(panel(this, 24, 20, 464, 248, { depth: 101, accent: 0x4fb4c6 }));
    root.add(
      this.add.text(40, 30, 'ARCHIVE', { fontFamily: FONT_UI, fontSize: '12px', color: '#c4fffa' }),
    );
    root.add(
      this.add.text(40, 46, 'LUMEN NETWORK · EVIDENCE & RECORDS', {
        fontFamily: FONT_UI,
        fontSize: '6px',
        color: '#4fb4c6',
      }),
    );
    const count = this.add.text(
      472,
      34,
      `${this.state.evidence.length}/3 EVIDENCE · ${this.state.logs.length}/5 RECORDS`,
      { fontFamily: FONT_UI, fontSize: '6px', color: '#7f93a8' },
    );
    count.setOrigin(1, 0);
    root.add(count);
    root.add(this.add.rectangle(40, 58, 432, 1, 0x2d4964, 1).setOrigin(0));

    const listBg = this.add.graphics();
    listBg.fillStyle(0x060e16, 0.7);
    listBg.fillRect(34, 64, 202, 176);
    listBg.lineStyle(1, 0x1b3145, 1);
    listBg.strokeRect(34.5, 64.5, 201, 175);
    root.add(listBg);
    const detailBg = this.add.graphics();
    detailBg.fillStyle(0x060e16, 0.55);
    detailBg.fillRect(244, 64, 228, 176);
    detailBg.lineStyle(1, 0x1b3145, 1);
    detailBg.strokeRect(244.5, 64.5, 227, 175);
    root.add(detailBg);

    const detailIcon = this.add.image(258, 80, entries[0].icon).setScale(0.75);
    root.add(detailIcon);
    const detailTitle = this.add.text(276, 70, entries[0].title, {
      fontFamily: FONT_UI,
      fontSize: '9px',
      color: '#f2c069',
      wordWrap: { width: 186 },
    });
    root.add(detailTitle);
    const detailMeta = this.add.text(276, 88, entries[0].meta, {
      fontFamily: FONT_UI,
      fontSize: '5px',
      color: '#4fb4c6',
      wordWrap: { width: 190 },
    });
    root.add(detailMeta);
    root.add(this.add.rectangle(256, 100, 204, 1, 0x2d4964, 1).setOrigin(0));
    const detailBody = this.add.text(256, 106, entries[0].body, {
      fontFamily: FONT_BODY,
      fontSize: '7px',
      color: '#b8c8d8',
      lineSpacing: 2,
      wordWrap: { width: 208, useAdvancedWrap: true },
    });
    root.add(detailBody);
    root.add(
      this.add.text(40, 246, '↑ ↓ SELECT    TAB / ESC CLOSE', {
        fontFamily: FONT_UI,
        fontSize: '6px',
        color: '#7f93a8',
      }),
    );
    const pager = this.add.text(472, 246, '', {
      fontFamily: FONT_UI,
      fontSize: '6px',
      color: '#4fb4c6',
      origin: [1, 0],
    });
    root.add(pager);

    this.modal = {
      type: 'archive',
      root,
      entries,
      index: 0,
      offset: 0,
      returnToPause,
      detailIcon,
      detailTitle,
      detailMeta,
      detailBody,
      pager,
      rowRoot: null,
      handleKey: (key) => this.archiveKey(key),
      onBack: () => this.closeArchive(),
    };
    this.renderArchiveRows();
    if (this.station) this.station.setControlsEnabled(false);
    audio.terminal();
  }

  renderArchiveRows() {
    const modal = this.modal;
    if (!modal || modal.type !== 'archive') return;
    if (modal.rowRoot) modal.rowRoot.destroy(true);
    const root = this.add.container(0, 0).setDepth(103);
    modal.rowRoot = root;
    const visible = 7;
    if (modal.index < modal.offset) modal.offset = modal.index;
    if (modal.index >= modal.offset + visible) modal.offset = modal.index - visible + 1;
    const maxOffset = Math.max(0, modal.entries.length - visible);
    modal.offset = Math.min(Math.max(0, modal.offset), maxOffset);
    const rows = modal.entries.slice(modal.offset, modal.offset + visible);
    rows.forEach((entry, i) => {
      const idx = modal.offset + i;
      const y = 68 + i * 24;
      const selected = idx === modal.index;
      if (selected) {
        const hi = this.add.graphics();
        hi.fillStyle(0x123247, 0.9);
        hi.fillRect(36, y - 2, 198, 22);
        hi.fillStyle(0xf2c069, 1);
        hi.fillRect(36, y - 2, 2, 22);
        root.add(hi);
        root.add(
          this.add.text(42, y + 1, '>', {
            fontFamily: FONT_UI,
            fontSize: '7px',
            color: '#f2c069',
          }),
        );
      }
      root.add(this.add.image(56, y + 8, entry.icon).setScale(0.62));
      root.add(
        this.add.text(68, y, entry.title, {
          fontFamily: FONT_UI,
          fontSize: '7px',
          color: selected ? '#c4fffa' : '#9fb3c4',
          wordWrap: { width: 150 },
        }),
      );
      const isEvidence = entry.kind === 'evidence';
      root.add(
        this.add.text(68, y + 10, isEvidence ? 'EVIDENCE' : entry.kind === 'mission' ? 'STATUS' : 'RECORD', {
          fontFamily: FONT_UI,
          fontSize: '5px',
          color: isEvidence ? '#f2c069' : '#4fb4c6',
        }),
      );
      const zone = this.add.rectangle(36, y - 2, 198, 22, 0xffffff, 0.001).setOrigin(0);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        if (modal.index !== idx) {
          modal.index = idx;
          audio.uiMove();
          this.renderArchiveRows();
        }
      });
      zone.on('pointerdown', () => {
        modal.index = idx;
        this.updateArchiveDetail();
        this.renderArchiveRows();
      });
      root.add(zone);
    });
    if (modal.entries.length > visible) {
      modal.pager.setText(
        `${modal.offset + 1}-${Math.min(modal.entries.length, modal.offset + visible)} / ${modal.entries.length}`,
      );
    } else {
      modal.pager.setText(`${modal.entries.length} ENTRIES`);
    }
    this.updateArchiveDetail();
  }

  updateArchiveDetail() {
    const modal = this.modal;
    if (!modal || modal.type !== 'archive') return;
    const entry = modal.entries[modal.index];
    if (!entry) return;
    modal.detailIcon.setTexture(entry.icon);
    modal.detailTitle.setText(entry.title);
    modal.detailMeta.setText(entry.meta);
    modal.detailBody.setText(entry.body);
  }

  archiveKey(key) {
    const modal = this.modal;
    if (!modal) return;
    if (key === 'ArrowUp' || key === 'w' || key === 'W') {
      modal.index = (modal.index - 1 + modal.entries.length) % modal.entries.length;
      audio.uiMove();
      this.renderArchiveRows();
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
      modal.index = (modal.index + 1) % modal.entries.length;
      audio.uiMove();
      this.renderArchiveRows();
    } else if (key === 'Escape' || key === 'Tab' || key === 'e' || key === 'E') {
      audio.uiBack();
      this.closeArchive();
    }
  }

  closeArchive() {
    const modal = this.modal;
    if (!modal || modal.type !== 'archive') return;
    const returnToPause = modal.returnToPause;
    this.destroyModal();
    if (returnToPause) this.openPause();
    else if (this.station) this.station.setControlsEnabled(true);
  }

  // --- PAUSE ----------------------------------------------------------------
  openPause() {
    this.destroyModal();
    this.setPrompt(null);
    if (this.station) this.station.setControlsEnabled(false);
    const root = this.add.container(0, 0).setDepth(100);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.68).setOrigin(0);
    dim.setInteractive();
    root.add(dim);
    root.add(panel(this, 126, 36, 260, 216, { depth: 101, accent: 0x4fb4c6 }));
    root.add(
      this.add.text(142, 48, 'PAUSED', { fontFamily: FONT_UI, fontSize: '12px', color: '#c4fffa' }),
    );
    const m = MISSIONS[this.state.mission] || MISSIONS[1];
    root.add(
      this.add.text(142, 66, `${m.act} · ${m.title}`, {
        fontFamily: FONT_UI,
        fontSize: '6px',
        color: '#4fb4c6',
      }),
    );
    root.add(this.add.rectangle(142, 80, 228, 1, 0x2d4964, 1).setOrigin(0));
    const items = [
      { id: 'resume', label: 'RESUME' },
      { id: 'save', label: 'SAVE PROGRESS' },
      { id: 'archive', label: 'ARCHIVE' },
      { id: 'settings', label: 'SETTINGS' },
      { id: 'controls', label: 'CONTROLS' },
      { id: 'title', label: 'RETURN TO TITLE' },
    ];
    const rows = [];
    items.forEach((item, i) => {
      const y = 92 + i * 20;
      const caret = this.add.text(146, y, '>', {
        fontFamily: FONT_UI,
        fontSize: '9px',
        color: '#f2c069',
      });
      caret.setVisible(false);
      const t = this.add.text(158, y, item.label, {
        fontFamily: FONT_UI,
        fontSize: '9px',
        color: '#9fb3c4',
      });
      const zone = this.add.rectangle(142, y - 3, 228, 18, 0xffffff, 0.001).setOrigin(0);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        this.pauseSelect(i);
      });
      zone.on('pointerdown', () => {
        this.pauseSelect(i);
        this.pauseActivate();
      });
      root.add([caret, t, zone]);
      rows.push({ item, caret, t, zone, y });
    });
    root.add(
      this.add.text(142, 228, 'ESC  RESUME', {
        fontFamily: FONT_UI,
        fontSize: '6px',
        color: '#5f7c8f',
      }),
    );
    this.modal = {
      type: 'pause',
      root,
      rows,
      index: 0,
      handleKey: (key) => this.pauseKey(key),
      onBack: () => this.closePause(),
    };
    this.pauseSelect(0);
    audio.uiSelect();
  }

  pauseSelect(index) {
    const modal = this.modal;
    if (!modal || modal.type !== 'pause') return;
    modal.index = index;
    modal.rows.forEach((row, i) => {
      const on = i === index;
      row.caret.setVisible(on);
      row.t.setColor(on ? '#f2c069' : '#9fb3c4');
    });
    audio.uiMove();
  }

  pauseKey(key) {
    const modal = this.modal;
    if (!modal || modal.type !== 'pause') return;
    if (key === 'ArrowUp' || key === 'w' || key === 'W') {
      this.pauseSelect((modal.index - 1 + modal.rows.length) % modal.rows.length);
    } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
      this.pauseSelect((modal.index + 1) % modal.rows.length);
    } else if (key === 'Enter' || key === ' ' || key === 'e' || key === 'E') {
      this.pauseActivate();
    } else if (key === 'Escape') {
      this.closePause();
    }
  }

  pauseActivate() {
    const modal = this.modal;
    if (!modal || modal.type !== 'pause') return;
    const item = modal.rows[modal.index].item;
    if (item.id === 'resume') {
      audio.uiBack();
      this.closePause();
    } else if (item.id === 'save') {
      if (this.station) this.station.saveGame(false);
      if (this.modal && this.modal.type === 'pause') {
        const row = this.modal.rows.find((r) => r.item.id === 'save');
        if (row) row.t.setText('SAVED');
      }
    } else if (item.id === 'archive') {
      audio.uiSelect();
      this.openArchive(true);
    } else if (item.id === 'settings') {
      audio.uiSelect();
      this.openSettings();
    } else if (item.id === 'controls') {
      audio.uiSelect();
      this.openControls(true);
    } else if (item.id === 'title') {
      audio.uiSelect();
      this.showConfirm(
        'Return to the title screen? Your progress will be archived first.',
        () => {
          if (this.station) this.station.saveGame(true);
          audio.setMood('title');
          this.scene.stop('Station');
          this.scene.start('Title');
        },
      );
    }
  }

  closePause() {
    const modal = this.modal;
    if (!modal || modal.type !== 'pause') return;
    this.destroyModal();
    if (this.station) this.station.setControlsEnabled(true);
  }

  openSettings() {
    if (this.settingsPanel) return;
    if (this.modal && this.modal.root) this.modal.root.setAlpha(0.2);
    const panelObj = new SettingsPanel(this, {
      x: 116,
      y: 50,
      w: 280,
      h: 186,
      onClose: () => {
        this.settingsPanel = null;
        if (this.modal && this.modal.root) this.modal.root.setAlpha(1);
      },
    });
    this.settingsPanel = panelObj;
  }

  openControls(fromPause = false) {
    this.destroyModal();
    const root = this.add.container(0, 0).setDepth(110);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.78).setOrigin(0).setInteractive();
    root.add(dim);
    root.add(panel(this, 106, 44, 300, 200, { depth: 111 }));
    root.add(
      this.add.text(122, 56, 'CONTROLS', { fontFamily: FONT_UI, fontSize: '12px', color: '#c4fffa' }),
    );
    CONTROLS.forEach(([key, action], i) => {
      const y = 82 + i * 16;
      root.add(
        this.add.text(124, y, key, { fontFamily: FONT_UI, fontSize: '7px', color: '#f2c069' }),
      );
      root.add(
        this.add.text(232, y - 1, action, {
          fontFamily: FONT_BODY,
          fontSize: '9px',
          color: '#b8c8d8',
        }),
      );
    });
    root.add(
      this.add.text(122, 226, 'ESC  BACK', {
        fontFamily: FONT_UI,
        fontSize: '6px',
        color: '#7f93a8',
      }),
    );
    const close = () => {
      this.destroyModal();
      if (fromPause) this.openPause();
      else if (this.station) this.station.setControlsEnabled(true);
    };
    this.modal = {
      type: 'controls',
      root,
      handleKey: (key) => {
        if (key === 'Escape' || key === 'Enter' || key === 'e' || key === 'E') {
          audio.uiBack();
          close();
        }
      },
      onBack: close,
    };
    audio.terminal();
  }

  // --- FINAL CHOICE ---------------------------------------------------------
  showChoice(choices, onChoose) {
    this.destroyModal();
    const root = this.add.container(0, 0).setDepth(112);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.84).setOrigin(0);
    dim.setInteractive();
    root.add(dim);
    root.add(panel(this, 76, 58, 360, 172, { depth: 113, accent: 0xb394e8 }));
    root.add(
      this.add.text(256, 70, 'RESPOND TO THE LUMEN', {
        fontFamily: FONT_UI,
        fontSize: '11px',
        color: '#dcc3ff',
        stroke: '#04070c',
        strokeThickness: 2,
      }).setOrigin(0.5),
    );
    root.add(
      this.add.text(256, 88, 'THIS DECISION ENDS THE INVESTIGATION', {
        fontFamily: FONT_UI,
        fontSize: '6px',
        color: '#7f93a8',
      }).setOrigin(0.5),
    );
    const rows = [];
    choices.forEach((choice, i) => {
      const y = 108 + i * 48;
      const g = this.add.graphics();
      g.fillStyle(0x0a1622, 0.85);
      g.fillRect(92, y, 328, 40);
      g.lineStyle(1, 0x2d4964, 1);
      g.strokeRect(92.5, y + 0.5, 327, 39);
      root.add(g);
      const caret = this.add.text(100, y + 5, '>', {
        fontFamily: FONT_UI,
        fontSize: '10px',
        color: '#f2c069',
      });
      const label = this.add.text(114, y + 5, choice.label, {
        fontFamily: FONT_UI,
        fontSize: '9px',
        color: '#c4fffa',
      });
      const hint = this.add.text(114, y + 20, choice.hint, {
        fontFamily: FONT_BODY,
        fontSize: '9px',
        color: '#7f93a8',
        wordWrap: { width: 292 },
      });
      const zone = this.add.rectangle(92, y, 328, 40, 0xffffff, 0.001).setOrigin(0);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        this.choiceSelect(i);
      });
      zone.on('pointerdown', () => {
        this.choiceSelect(i);
        this.choiceConfirm();
      });
      root.add([caret, label, hint, zone]);
      rows.push({ choice, caret, label, hint });
    });
    root.add(
      this.add.text(256, 208, '↑ ↓ CHOOSE   ENTER CONFIRM', {
        fontFamily: FONT_UI,
        fontSize: '6px',
        color: '#7f93a8',
      }).setOrigin(0.5),
    );
    this.modal = {
      type: 'choice',
      root,
      rows,
      index: 0,
      onChoose,
      handleKey: (key) => {
        if (key === 'ArrowUp' || key === 'w' || key === 'W') {
          this.choiceSelect((this.modal.index - 1 + rows.length) % rows.length);
        } else if (key === 'ArrowDown' || key === 's' || key === 'S') {
          this.choiceSelect((this.modal.index + 1) % rows.length);
        } else if (key === 'Enter') {
          this.choiceConfirm();
        }
      },
      onBack: () => {},
    };
    this.choiceSelect(0);
    audio.discovery();
  }

  choiceSelect(index) {
    const modal = this.modal;
    if (!modal || modal.type !== 'choice') return;
    modal.index = index;
    modal.rows.forEach((row, i) => {
      const on = i === index;
      row.caret.setVisible(on);
      row.label.setColor(on ? '#f2c069' : '#c4fffa');
      row.hint.setColor(on ? '#c8d4e0' : '#7f93a8');
    });
    audio.uiMove();
  }

  choiceConfirm() {
    const modal = this.modal;
    if (!modal || modal.type !== 'choice') return;
    const choice = modal.rows[modal.index].choice;
    const cb = modal.onChoose;
    audio.uiSelect();
    this.destroyModal();
    if (cb) cb(choice.id);
  }

  // --- CONFIRM --------------------------------------------------------------
  showConfirm(text, onYes, onCancel) {
    this.destroyModal();
    const root = this.add.container(0, 0).setDepth(120);
    const dim = this.add.rectangle(0, 0, 512, 288, 0x02040a, 0.82).setOrigin(0).setInteractive();
    root.add(dim);
    root.add(panel(this, 96, 92, 320, 108, { depth: 121, accent: 0xf2c069 }));
    root.add(
      this.add.text(256, 102, 'CONFIRM', {
        fontFamily: FONT_UI,
        fontSize: '8px',
        color: '#f2c069',
      }).setOrigin(0.5),
    );
    root.add(
      this.add.text(256, 118, text, {
        fontFamily: FONT_BODY,
        fontSize: '10px',
        color: '#c8d4e0',
        align: 'center',
        wordWrap: { width: 288 },
      }).setOrigin(0.5, 0),
    );
    const yes = this.add.text(150, 178, '> YES', {
      fontFamily: FONT_UI,
      fontSize: '9px',
      color: '#f2c069',
    });
    const no = this.add.text(310, 178, '  CANCEL', {
      fontFamily: FONT_UI,
      fontSize: '9px',
      color: '#9fb3c4',
    });
    root.add([yes, no]);
    const cancel = () => {
      this.destroyModal();
      if (onCancel) onCancel();
      else if (this.station) this.station.setControlsEnabled(true);
    };
    const choose = (index) => {
      this.modal.index = index;
      yes.setText(index === 0 ? '> YES' : '  YES');
      no.setText(index === 1 ? '> CANCEL' : '  CANCEL');
      yes.setColor(index === 0 ? '#f2c069' : '#9fb3c4');
      no.setColor(index === 1 ? '#f2c069' : '#9fb3c4');
    };
    yes.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
      choose(0);
      this.destroyModal();
      onYes();
    });
    no.setInteractive({ useHandCursor: true }).on('pointerdown', cancel);
    this.modal = {
      type: 'confirm',
      root,
      index: 0,
      onBack: cancel,
      handleKey: (key) => {
        if (key === 'ArrowLeft' || key === 'ArrowRight' || key === 'a' || key === 'd') {
          choose(this.modal.index === 0 ? 1 : 0);
          audio.uiMove();
        } else if (key === 'Enter' || key === ' ' || key === 'e' || key === 'E') {
          if (this.modal.index === 0) {
            audio.uiSelect();
            this.destroyModal();
            onYes();
          } else {
            audio.uiBack();
            cancel();
          }
        } else if (key === 'Escape') {
          audio.uiBack();
          cancel();
        }
      },
    };
    choose(0);
    audio.uiSelect();
  }

  // --- MODAL LIFECYCLE ------------------------------------------------------
  isModalOpen() {
    return !!this.modal;
  }

  destroyModal() {
    const m = this.modal;
    if (!m) return;
    if (m.typeEvent) m.typeEvent.remove();
    if (m.rowRoot) m.rowRoot.destroy(true);
    if (m.root) m.root.destroy(true);
    if (this.station && this.station.pip) this.station.pip.stopTalking();
    this.modal = null;
  }

  closeModal() {
    const m = this.modal;
    if (!m) return;
    const cb = m.onComplete;
    this.destroyModal();
    if (cb) cb();
  }

  closeAll() {
    if (this.settingsPanel) {
      this.settingsPanel.destroy();
      this.settingsPanel = null;
    }
    this.destroyModal();
    this.setPrompt(null);
  }

  handleBack() {
    if (!this.modal) return;
    if (this.modal.onBack) this.modal.onBack();
    else this.destroyModal();
  }

  onKey(event) {
    const key = event.key;
    if (this.settingsPanel) {
      this.settingsPanel.handleKey(key);
      return;
    }
    if (!this.modal) {
      if (!this.station || this.station.scene.isPaused() || !this.station.controlsEnabled) return;
      if (key === 'Tab') {
        event.preventDefault?.();
        this.openArchive();
      } else if (key === 'Escape') {
        event.preventDefault?.();
        this.openPause();
      }
      return;
    }
    if (key === 'Tab' || key === ' ') event.preventDefault?.();
    if (this.modal.handleKey) this.modal.handleKey(key);
  }

  update(time, delta) {
    if (this.modal) {
      if (this.hints) this.hints.setVisible(false);
      if (this.promptRoot) this.promptRoot.setVisible(false);
      return;
    }
    if (this.hintFaded) return;
    if (this.hints) this.hints.setVisible(true);
    if (this.hintTimer > 0) {
      this.hintTimer -= delta;
      if (this.hintTimer <= 0) {
        this.hintFaded = true;
        this.tweens.add({
          targets: this.hints,
          alpha: 0,
          duration: 700,
          onComplete: () => this.hints.setVisible(false),
        });
      }
    }
  }
}
