// Sharingan — Complete procedural Canvas 2D ocular overlay with FaceLandmarker eye tracking + hand fallback
// States: 'idle' | 'awakening' | 'active' | 'cooldown'

export class SharinganEffect {
  constructor() {
    this.state = 'idle';
    this.time = 0;
    this.intensity = 0; // 0..1
    this.stateTimer = 0;
    this.smoothedEyes = null;
    this.fallbackPos = null;
    this.embers = [];
  }

  reset() {
    this.state = 'idle';
    this.intensity = 0;
    this.stateTimer = 0;
    this.smoothedEyes = null;
    this.fallbackPos = null;
    this.embers = [];
  }

  setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    this.stateTimer = 0;
    if (nextState === 'idle') {
      this.intensity = 0;
      this.embers = [];
    }
  }

  update(dt, trackingData, settings = {}) {
    this.time += dt;
    this.stateTimer += dt;
    const scale = 0.6 + (settings.globalIntensity || 3) * 0.15;

    if (trackingData?.eyes) {
      const { leftEye, rightEye } = trackingData.eyes;
      if (!this.smoothedEyes) {
        this.smoothedEyes = {
          left: { ...leftEye },
          right: { ...rightEye },
        };
      } else {
        const a = 1 - Math.exp(-dt * 22);
        this.smoothedEyes.left.x += (leftEye.x - this.smoothedEyes.left.x) * a;
        this.smoothedEyes.left.y += (leftEye.y - this.smoothedEyes.left.y) * a;
        this.smoothedEyes.left.radius += (leftEye.radius - this.smoothedEyes.left.radius) * a;
        this.smoothedEyes.right.x += (rightEye.x - this.smoothedEyes.right.x) * a;
        this.smoothedEyes.right.y += (rightEye.y - this.smoothedEyes.right.y) * a;
        this.smoothedEyes.right.radius += (rightEye.radius - this.smoothedEyes.right.radius) * a;
      }
    } else if (trackingData?.palmPos) {
      this.fallbackPos = trackingData.palmPos;
    }

    if (this.state === 'awakening') {
      this.intensity = Math.min(0.6, this.intensity + dt * 1.2);
    } else if (this.state === 'active') {
      this.intensity = Math.min(1, this.intensity + dt * 1.8);
      const anchor = this.smoothedEyes ? this.smoothedEyes.left : this.fallbackPos;
      if (anchor && this.embers.length < 45 * scale) {
        this.embers.push({
          x: anchor.x + (Math.random() - 0.5) * 180,
          y: anchor.y + 40 + (Math.random() - 0.5) * 80,
          vy: -(35 + Math.random() * 60),
          vx: (Math.random() - 0.5) * 24,
          life: 0,
          maxLife: 0.7 + Math.random() * 0.6,
          size: 2 + Math.random() * 2.5,
        });
      }
    } else if (this.state === 'cooldown') {
      this.intensity = Math.max(0, this.intensity - dt * 1.5);
      if (this.intensity <= 0.01) {
        this.setState('idle');
      }
    }

    for (let i = this.embers.length - 1; i >= 0; i--) {
      const e = this.embers[i];
      e.life += dt;
      if (e.life >= e.maxLife) {
        this.embers.splice(i, 1);
        continue;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
  }

  getScreenEffects() {
    return { shakeX: 0, shakeY: 0, brightnessBoost: 1 };
  }

  drawSharinganEye(ctx, x, y, radius, alpha, rotSpeed) {
    const r = Math.max(12, radius);
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = alpha;

    // Crimson iris glow
    const grad = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.45);
    grad.addColorStop(0, 'rgba(239, 68, 68, 0.9)');
    grad.addColorStop(0.55, 'rgba(185, 28, 28, 0.72)');
    grad.addColorStop(1, 'rgba(127, 29, 29, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Outer & inner rings
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(1.5, r * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(17, 24, 39, 0.85)';
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, 0, Math.PI * 2);
    ctx.stroke();

    // Central pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
    ctx.fill();

    // 3 rotating tomoe
    ctx.rotate(this.time * rotSpeed);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const tx = Math.cos(a) * r * 0.6;
      const ty = Math.sin(a) * r * 0.6;
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(tx, ty, Math.max(2.5, r * 0.14), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  render(ctx, visualMode) {
    if (this.state === 'idle' && this.intensity <= 0.01) return;

    const { width, height } = ctx.canvas;
    const isCinematic = visualMode === 'cinematic';
    const rotSpeed = this.state === 'active' ? 3.8 : 1.6;

    ctx.save();

    // Crimson genjutsu edge vignette
    const vig = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.3,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.72
    );
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, `rgba(153, 27, 27, ${this.intensity * (isCinematic ? 0.55 : 0.34)})`);
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, width, height);

    if (this.smoothedEyes) {
      this.drawSharinganEye(
        ctx,
        this.smoothedEyes.left.x,
        this.smoothedEyes.left.y,
        this.smoothedEyes.left.radius * 1.15,
        this.intensity * 0.9,
        rotSpeed
      );
      this.drawSharinganEye(
        ctx,
        this.smoothedEyes.right.x,
        this.smoothedEyes.right.y,
        this.smoothedEyes.right.radius * 1.15,
        this.intensity * 0.9,
        rotSpeed
      );
    } else {
      const target = this.fallbackPos || { x: width * 0.5, y: height * 0.42 };
      this.drawSharinganEye(ctx, target.x, target.y, 44, this.intensity * 0.85, rotSpeed);
    }

    ctx.globalCompositeOperation = 'lighter';
    for (const e of this.embers) {
      const a = (1 - e.life / e.maxLife) * this.intensity;
      ctx.fillStyle = `rgba(248, 113, 113, ${a})`;
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export const sharinganPower = {
  id: 'sharingan',
  name: 'Sharingan',
  subtitle: 'Copy Wheel Eye',
  anime: 'Naruto',
  description:
    'Crimson ocular overlay with real-time face & eye tracking, rotating 3-tomoe iris rings, and genjutsu aura.',
  accentColor: '#ef4444',
  secondaryColor: '#991b1b',
  status: 'ready',
  requiresFaceTracking: true,
  gestures: [
    {
      id: 'two_finger_seal',
      title: 'Step 1 · Deliberate Activation',
      instruction: 'Hold a deliberate Two-Finger Seal to awaken the Sharingan over your tracked eyes.',
      holdMs: 650,
      targetState: 'active',
    },
    {
      id: 'two_finger_seal',
      title: 'Step 2 · Deactivate Overlay',
      instruction: 'Sharingan active! Hold the Two-Finger Seal again to deactivate.',
      holdMs: 600,
      targetState: 'cooldown',
      isDeactivation: true,
    },
  ],
  createEffect: () => new SharinganEffect(),
};
