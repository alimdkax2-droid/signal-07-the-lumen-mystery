// Player controller: 8-direction movement, proper animation state, footsteps,
// interaction poses and a small dust trail. No sliding sprites.
import { audio } from '../core/audio.js';

const DIRS = new Set(['down', 'up', 'left', 'right']);

export class Player {
  constructor(scene, x, y) {
    this.scene = scene;
    this.enabled = true;
    this.facing = 'up';
    this.stepTimer = 0;
    this.stepSide = 0;
    this.walkTime = 0;
    this.sprite = scene.physics.add.sprite(x, y, 'player', 0);
    this.sprite.setOrigin(0.5, 1);
    this.sprite.body.setSize(10, 8);
    this.sprite.body.setOffset(3, 15);
    this.sprite.setCollideWorldBounds(true);
    this.sprite.setDepth(y + 1);
    this.sprite.play('player-idle-up');
    this.keys = scene.input.keyboard.addKeys({
      up: 'W',
      down: 'S',
      left: 'A',
      right: 'D',
      up2: 'UP',
      down2: 'DOWN',
      left2: 'LEFT',
      right2: 'RIGHT',
      interact: 'E',
      scan: 'SPACE',
      hint: 'H',
    });
    this.lastAnim = 'player-idle-up';

    if (!scene.registry.get('reducedMotion')) {
      this.dust = scene.add.particles(0, 0, 'dust', {
        lifespan: 420,
        speed: { min: 3, max: 12 },
        angle: { min: 200, max: 340 },
        scale: { start: 0.9, end: 0 },
        alpha: { start: 0.22, end: 0 },
        frequency: 140,
        emitting: false,
      });
      this.dust.setDepth(5);
    }
  }

  get x() {
    return this.sprite.x;
  }

  get y() {
    return this.sprite.y;
  }

  get body() {
    return this.sprite.body;
  }

  setEnabled(on) {
    this.enabled = on;
    if (!on) {
      this.sprite.setVelocity(0, 0);
      this.playIdle();
      if (this.dust) this.dust.stop();
    }
  }

  playIdle() {
    const key = `player-idle-${this.facing}`;
    if (this.lastAnim !== key) {
      this.sprite.play(key, true);
      this.lastAnim = key;
    }
  }

  faceTo(dir) {
    if (!DIRS.has(dir)) return;
    this.facing = dir;
    this.playIdle();
  }

  /** Quick reach pose used for interactions; returns after a beat. */
  interactPose(duration = 280) {
    this.sprite.play(`player-interact-${this.facing}`, true);
    this.lastAnim = `player-interact-${this.facing}`;
    this.scene.time.delayedCall(duration, () => {
      if (this.enabled) this.playIdle();
    });
  }

  update(dt) {
    if (!this.sprite.body) return;
    this.sprite.setDepth(this.sprite.y + 1);
    if (!this.enabled) {
      this.sprite.setVelocity(0, 0);
      return;
    }

    const k = this.keys;
    const left = k.left.isDown || k.left2.isDown;
    const right = k.right.isDown || k.right2.isDown;
    const up = k.up.isDown || k.up2.isDown;
    const down = k.down.isDown || k.down2.isDown;
    let vx = (right ? 1 : 0) - (left ? 1 : 0);
    let vy = (down ? 1 : 0) - (up ? 1 : 0);
    const moving = vx !== 0 || vy !== 0;

    if (!moving) {
      this.sprite.setVelocity(0, 0);
      this.stepTimer = 0;
      if (this.dust) this.dust.stop();
      this.playIdle();
      return;
    }

    const len = Math.hypot(vx, vy) || 1;
    vx /= len;
    vy /= len;
    const speed = 82;
    this.sprite.setVelocity(vx * speed, vy * speed);

    if (Math.abs(vx) > Math.abs(vy)) this.facing = vx > 0 ? 'right' : 'left';
    else this.facing = vy > 0 ? 'down' : 'up';

    const anim = `player-walk-${this.facing}`;
    if (this.lastAnim !== anim) {
      this.sprite.play(anim, true);
      this.lastAnim = anim;
    }
    this.sprite.anims.timeScale = 1;

    this.stepTimer -= dt;
    this.walkTime += dt;
    if (this.stepTimer <= 0) {
      this.stepTimer = 0.28;
      this.stepSide = 1 - this.stepSide;
      audio.step();
      if (this.dust) {
        this.dust.emitParticleAt(this.sprite.x + (this.stepSide ? -3 : 3), this.sprite.y - 2, 1);
      }
    }
  }

  destroy() {
    if (this.dust) this.dust.destroy();
    this.sprite.destroy();
  }
}
