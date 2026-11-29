// Modal settings panel shared by the title screen and the pause menu.
import { saveManager } from '../core/save.js';
import { audio } from '../core/audio.js';
import { UI, FONT_UI, FONT_BODY, panel, label } from './theme.js';

export class SettingsPanel {
  constructor(scene, { x, y, w, h, onClose }) {
    this.scene = scene;
    this.x = x;
    this.y = y;
    this.w = w;
    this.h = h;
    this.onClose = onClose;
    this.index = 0;
    this.items = [
      { id: 'music', kind: 'range', label: 'MUSIC' },
      { id: 'sfx', kind: 'range', label: 'SOUND FX' },
      { id: 'muted', kind: 'toggle', label: 'MUTE AUDIO' },
      { id: 'reducedMotion', kind: 'toggle', label: 'REDUCED MOTION' },
      { id: 'scanlines', kind: 'toggle', label: 'SCANLINES' },
      { id: 'fullscreen', kind: 'toggle', label: 'FULLSCREEN' },
      { id: 'back', kind: 'action', label: 'BACK' },
    ];
    this.build();
  }

  build() {
    const s = this.scene;
    const { x, y, w, h } = this;
    this.root = s.add.container(0, 0).setDepth(120);
    const dim = s.add.rectangle(0, 0, s.scale.width, s.scale.height, 0x02040a, 0.72).setOrigin(0);
    dim.setInteractive();
    this.root.add(dim);
    this.root.add(panel(s, x, y, w, h, { depth: 121 }));
    this.root.add(label(s, x + 12, y + 10, 'SETTINGS', { size: 11, color: UI.cyan, depth: 122 }));
    this.root.add(
      label(s, x + w - 12, y + 12, 'ESC  CLOSE', {
        size: 6,
        color: UI.textDim,
        origin: [1, 0],
        depth: 122,
      }),
    );

    this.rows = [];
    const startY = y + 32;
    this.items.forEach((item, i) => {
      const rowY = startY + i * 17;
      const caret = s.add
        .text(x + 12, rowY, '>', { fontFamily: FONT_UI, fontSize: '9px', color: UI.amber })
        .setVisible(false);
      const name = label(s, x + 24, rowY, item.label, { size: 7, color: UI.text, depth: 123 });
      const value = label(s, x + w - 14, rowY, '', {
        size: 7,
        color: UI.cyan,
        origin: [1, 0],
        depth: 123,
      });
      const zone = s.add.rectangle(x + 8, rowY - 2, w - 16, 15, 0xffffff, 0.001).setOrigin(0);
      zone.setInteractive({ useHandCursor: true });
      zone.on('pointerover', () => {
        if (this.index !== i) {
          this.index = i;
          audio.uiMove();
          this.render();
        }
      });
      zone.on('pointerdown', () => {
        this.index = i;
        this.activate(item, 0.75);
      });
      this.root.add([caret, name, value, zone]);
      this.rows.push({ item, rowY, caret, name, value, zone });
    });
    this.root.add(
      label(s, x + 12, y + h - 18, 'Settings save automatically.', {
        size: 7,
        family: FONT_BODY,
        color: UI.textDim,
        depth: 123,
      }),
    );
    this.render();
  }

  get current() {
    return this.items[this.index];
  }

  handleKey(key) {
    if (key === 'Escape') {
      this.close();
      return true;
    }
    if (key === 'ArrowUp' || key === 'w' || key === 'W') {
      this.index = (this.index - 1 + this.items.length) % this.items.length;
      audio.uiMove();
      this.render();
      return true;
    }
    if (key === 'ArrowDown' || key === 's' || key === 'S') {
      this.index = (this.index + 1) % this.items.length;
      audio.uiMove();
      this.render();
      return true;
    }
    if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
      this.activate(this.current, -0.1);
      return true;
    }
    if (key === 'ArrowRight' || key === 'd' || key === 'D') {
      this.activate(this.current, 0.1);
      return true;
    }
    if (key === 'Enter' || key === ' ') {
      this.activate(this.current, 0.1);
      return true;
    }
    return false;
  }

  activate(item, delta = 0) {
    const settings = saveManager.settings;
    if (item.id === 'back') {
      audio.uiBack();
      this.close();
      return;
    }
    if (item.kind === 'range') {
      const next = Math.max(0, Math.min(1, Math.round((settings[item.id] + delta) * 20) / 20));
      saveManager.saveSettings({ [item.id]: next });
      audio.setVolumes({ music: saveManager.settings.music, sfx: saveManager.settings.sfx, muted: saveManager.settings.muted });
      audio.uiMove();
    } else if (item.kind === 'toggle') {
      if (item.id === 'fullscreen') {
        this.toggleFullscreen();
      } else {
        const next = !settings[item.id];
        saveManager.saveSettings({ [item.id]: next });
        if (item.id === 'muted') {
          audio.setVolumes({
            muted: next,
            music: saveManager.settings.music,
            sfx: saveManager.settings.sfx,
          });
        }
        if (item.id === 'reducedMotion') this.scene.registry.set('reducedMotion', next);
        if (item.id === 'scanlines') this.scene.registry.set('scanlines', next);
        audio.uiSelect();
      }
    }
    this.render();
  }

  toggleFullscreen() {
    const scale = this.scene.scale;
    try {
      if (scale.isFullscreen) scale.stopFullscreen();
      else scale.startFullscreen();
      saveManager.saveSettings({ fullscreen: !scale.isFullscreen });
    } catch (err) {
      console.warn('[SIGNAL07] fullscreen unavailable', err);
    }
    audio.uiSelect();
  }

  render() {
    const settings = saveManager.settings;
    this.rows.forEach((row, i) => {
      const selected = i === this.index;
      row.caret.setVisible(selected);
      row.name.setColor(selected ? UI.amber : UI.text);
      row.value.setColor(selected ? UI.cyan : UI.textDim);
      const item = row.item;
      if (item.kind === 'range') {
        const v = Math.round((settings[item.id] ?? 0) * 10) * 10;
        row.value.setText(`${v}%`);
      } else if (item.kind === 'toggle') {
        if (item.id === 'fullscreen') row.value.setText(this.scene.scale.isFullscreen ? 'ON' : 'OFF');
        else {
          row.value.setText(settings[item.id] ? 'ON' : 'OFF');
          if (settings[item.id]) row.value.setColor(UI.green);
        }
      } else {
        row.value.setText('');
      }
    });
  }

  close() {
    this.destroy();
    if (this.onClose) this.onClose();
  }

  destroy() {
    if (this.root) this.root.destroy(true);
    this.root = null;
  }
}
