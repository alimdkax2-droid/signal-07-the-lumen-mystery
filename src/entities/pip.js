// PIP follows the player as a floating pixel drone, reacts to events and cycles
// through idle/blink/talk/think/surprise/scan states.
import Phaser from 'phaser';
import { audio } from '../core/audio.js';

const STATE_FRAME = {
  idle: 0,
  blink: 1,
  talk: 2,
  talkAlt: 3,
  think: 4,
  surprise: 5,
  scan: 6,
  low: 7,
};

export class Pip {
  constructor(scene, x, y) {
    this.scene = scene;
    this.sprite = scene.add.sprite(x, y, 'pip', 0);
    this.sprite.setOrigin(0.5, 0.5);
    this.sprite.setDepth(y + 40);
    this.sprite.play('pip-idle');
    this.glow = scene.add.image(x, y, 'glowSmall');
    this.glow.setTint(0x7fe3e0);
    this.glow.setBlendMode(Phaser.BlendModes.ADD);
    this.glow.setAlpha(0.3);
    this.glow.setScale(0.55);
    this.glow.setDepth(y + 39);
    this.baseY = y;
    this.t = 0;
    this.state = 'idle';
    this.stateTimer = 0;
    this.talkTimer = 0;
    this.talking = false;
    this.visible = true;
    this.followOffset = { x: -18, y: -34 };
    this.scene.time.addEvent({
      delay: 5200,
      loop: true,
      callback: () => {
        if (this.state === 'idle') this.flash('blink', 220);
      },
    });
  }

  setAlpha(a) {
    this.sprite.setAlpha(a);
    this.glow.setAlpha(0.3 * a);
  }

  setVisible(v) {
    this.visible = v;
    this.sprite.setVisible(v);
    this.glow.setVisible(v);
  }

  flash(state, ms = 900) {
    this.state = state;
    this.stateTimer = ms / 1000;
    const frame = STATE_FRAME[state] ?? 0;
    this.sprite.setFrame(frame);
    this.glow.setTint(
      state === 'surprise' ? 0xf2c069 : state === 'low' ? 0xa63f4a : 0x7fe3e0,
    );
    if (state === 'surprise') this.glow.setScale(0.8);
    else this.glow.setScale(0.55);
  }

  startTalking() {
    this.talking = true;
    this.talkTimer = 0;
    this.sprite.play('pip-talk', true);
    this.glow.setTint(0x7fe3e0);
  }

  stopTalking() {
    this.talking = false;
    this.sprite.play('pip-idle', true);
    this.glow.setTint(0x7fe3e0);
    this.glow.setScale(0.55);
  }

  chirp() {
    audio.pip();
    this.flash('surprise', 700);
  }

  update(dt, player) {
    this.t += dt;
    const targetX = player.x - (player.facing === 'left' ? -16 : 16);
    const targetY = player.y - 34;
    const lerp = 1 - Math.pow(0.001, dt);
    const nx = this.sprite.x + (targetX - this.sprite.x) * lerp * 0.9;
    const ny = this.sprite.y + (targetY - this.sprite.y) * lerp * 0.9;
    this.sprite.x = nx;
    this.sprite.y = ny + Math.sin(this.t * 2.6) * 1.6;
    this.sprite.setDepth(this.sprite.y + 42);
    this.sprite.setFlipX(player.facing === 'left');
    this.glow.x = this.sprite.x;
    this.glow.y = this.sprite.y + 2;
    this.glow.setDepth(this.sprite.y + 41);
    this.glow.setAlpha((0.24 + Math.sin(this.t * 3.1) * 0.06) * this.sprite.alpha);

    if (this.stateTimer > 0) {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0 && !this.talking) {
        this.state = 'idle';
        this.sprite.play('pip-idle', true);
        this.glow.setTint(0x7fe3e0);
        this.glow.setScale(0.55);
      }
    }

    if (this.talking) {
      this.talkTimer -= dt;
      if (this.talkTimer <= 0) {
        this.talkTimer = 0.14 + Math.random() * 0.12;
        this.sprite.setFrame(Math.random() > 0.5 ? STATE_FRAME.talk : STATE_FRAME.talkAlt);
      }
    }
  }

  destroy() {
    this.sprite.destroy();
    this.glow.destroy();
  }
}
