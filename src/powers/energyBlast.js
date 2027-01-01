// Energy Blast — Directional Charged Plasma Projectile
// States: 'idle' | 'charging' | 'firing' | 'impact'

import { createProjectile, updateProjectile, renderProjectile } from '../core/projectileUtils.js';

export class EnergyBlastEffect {
  constructor() {
    this.state = 'idle';
    this.time = 0;
    this.stateTimer = 0;
    this.charge = 0;
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.smoothedPos = null;
    this.smoothedRadius = 46;
    this.handVelocity = { x: 0, y: -560 };
    this.projectile = null;
    this.particles = [];
    this.shockwaves = [];
  }

  reset() {
    this.state = 'idle';
    this.stateTimer = 0;
    this.charge = 0;
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.projectile = null;
    this.particles = [];
    this.shockwaves = [];
    this.smoothedPos = null;
  }

  setState(nextState, options = {}) {
    if (this.state === nextState) return;
    const intensity = Math.max(1, Math.min(5, options.globalIntensity || 3));
    const reducedFlashing = Boolean(options.reducedFlashing);

    this.state = nextState;
    this.stateTimer = 0;

    if (nextState === 'firing') {
      const origin = this.smoothedPos || { x: 640, y: 360 };
      this.projectile = createProjectile({
        x: origin.x,
        y: origin.y,
        vx: this.handVelocity.x,
        vy: this.handVelocity.y,
        radius: this.smoothedRadius * (0.85 + intensity * 0.1),
        colorPrimary: '34, 211, 238',
        colorSecondary: '255, 255, 255',
        maxDistance: 620 + intensity * 65,
        intensity,
        type: 'energy-blast',
      });
      this.flashAlpha = reducedFlashing ? 0.16 : 0.34 + intensity * 0.05;
      this.shakeAmount = reducedFlashing ? 1.5 : 3 + intensity * 2;
    } else if (nextState === 'idle') {
      this.charge = 0;
      this.projectile = null;
      this.flashAlpha = 0;
      this.shakeAmount = 0;
    }
  }

  triggerImpact(origin, intensity, reducedFlashing) {
    this.state = 'impact';
    this.stateTimer = 0;
    this.flashAlpha = reducedFlashing ? 0.2 : 0.42 + intensity * 0.08;
    this.shakeAmount = reducedFlashing ? 1.5 : 4 + intensity * 2.5;
    this.shockwaves.push({
      x: origin.x,
      y: origin.y,
      r: this.smoothedRadius * 0.5,
      maxR: this.smoothedRadius * (3.2 + intensity * 1.1),
      alpha: 0.95,
    });
    for (let i = 0; i < 30 + intensity * 14; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 160 + Math.random() * 340;
      this.particles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.5,
        size: 2.4 + Math.random() * 2.5,
      });
    }
  }

  update(dt, trackingData, settings = {}) {
    this.time += dt;
    this.stateTimer += dt;
    const palmPos = trackingData?.palmPos || null;
    const palmSize = trackingData?.palmSize || 80;
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));
    const reducedFlashing = Boolean(settings.reducedFlashing);

    if (trackingData?.handVelocity) this.handVelocity = trackingData.handVelocity;

    if (palmPos) {
      if (!this.smoothedPos) {
        this.smoothedPos = { x: palmPos.x, y: palmPos.y };
      } else {
        const a = 1 - Math.exp(-dt * 18);
        this.smoothedPos.x += (palmPos.x - this.smoothedPos.x) * a;
        this.smoothedPos.y += (palmPos.y - this.smoothedPos.y) * a;
      }
      this.smoothedRadius = Math.max(30, Math.min(105, palmSize * (0.54 + intensity * 0.04)));
    }

    if (this.state === 'charging') {
      this.charge = Math.min(1, this.charge + dt * 1.5);
      if (this.smoothedPos && this.particles.length < 50 + intensity * 12) {
        const a = Math.random() * Math.PI * 2;
        const dist = this.smoothedRadius * (1.9 + Math.random());
        this.particles.push({
          x: this.smoothedPos.x + Math.cos(a) * dist,
          y: this.smoothedPos.y + Math.sin(a) * dist,
          vx: -Math.cos(a) * 150,
          vy: -Math.sin(a) * 150,
          life: 0,
          maxLife: 0.35,
          size: 2.2 + intensity * 0.25,
        });
      }
    } else if (this.state === 'firing' && this.projectile) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.2);
      this.shakeAmount = Math.max(0, this.shakeAmount * Math.exp(-dt * 6));
      const cw = trackingData?.canvasWidth || 1280;
      const ch = trackingData?.canvasHeight || 720;
      const hit = updateProjectile(this.projectile, dt, cw, ch);
      if (hit) {
        this.triggerImpact({ x: this.projectile.x, y: this.projectile.y }, intensity, reducedFlashing);
        this.projectile = null;
      }
    } else if (this.state === 'impact') {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
      this.shakeAmount = Math.max(0, this.shakeAmount * Math.exp(-dt * 6));
      if (this.stateTimer >= 0.9 && this.shockwaves.length === 0) {
        this.setState('idle');
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const s = this.shockwaves[i];
      s.r += (s.maxR - s.r) * (1 - Math.exp(-dt * 7));
      s.alpha -= dt * 1.5;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }
  }

  getScreenEffects(settings = {}) {
    if (this.shakeAmount < 0.15) return { shakeX: 0, shakeY: 0, brightnessBoost: 1 };
    return {
      shakeX: (Math.random() * 2 - 1) * this.shakeAmount,
      shakeY: (Math.random() * 2 - 1) * this.shakeAmount,
      brightnessBoost: settings.reducedFlashing ? 1 + this.flashAlpha * 0.2 : 1 + this.flashAlpha * 0.55,
    };
  }

  render(ctx, visualMode, settings = {}) {
    if (this.state === 'idle' && !this.projectile && this.particles.length === 0 && this.shockwaves.length === 0) return;

    const { width, height } = ctx.canvas;
    const isCinematic = visualMode === 'cinematic';
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(125, 211, 252, ${this.flashAlpha * 0.42})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (this.projectile) {
      renderProjectile(ctx, this.projectile, isCinematic);
    }

    if (this.state === 'charging' && this.smoothedPos) {
      const { x, y } = this.smoothedPos;
      const r = this.smoothedRadius * (0.45 + 0.65 * this.charge);
      const grad = ctx.createRadialGradient(x, y, 2, x, y, r * 2.3);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.96)');
      grad.addColorStop(0.35, 'rgba(34, 211, 238, 0.85)');
      grad.addColorStop(0.7, 'rgba(99, 102, 241, 0.45)');
      grad.addColorStop(1, 'rgba(99, 102, 241, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.3, 0, Math.PI * 2);
      ctx.fill();

      for (let i = 0; i < 2 + Math.floor(intensity * 0.6); i++) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(this.time * (4 + i * 1.4));
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.82)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(0, 0, r * 1.15, r * 0.35, 0, 0, Math.PI * 1.35);
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const p of this.particles) {
      const a = 1 - p.life / p.maxLife;
      ctx.fillStyle = `rgba(186, 230, 253, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const s of this.shockwaves) {
      ctx.strokeStyle = `rgba(125, 211, 252, ${Math.max(0, s.alpha)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export const energyBlastPower = {
  id: 'energy-blast',
  name: 'Energy Blast',
  subtitle: 'Directional Plasma',
  anime: 'Dragon Ball',
  description:
    'Condense energy in a closed fist and thrust an open palm to fire an independent directional plasma projectile.',
  accentColor: '#38bdf8',
  secondaryColor: '#818cf8',
  status: 'ready',
  gestures: [
    {
      id: 'closed_fist',
      title: 'Step 1 · Gather Energy',
      instruction: 'Close your Fist to condense a concentrated plasma core.',
      holdMs: 500,
      targetState: 'charging',
    },
    {
      id: 'open_palm',
      title: 'Step 2 · Release Blast',
      instruction: 'Open your Palm while moving your hand to fire the Energy Blast!',
      holdMs: 400,
      targetState: 'firing',
      isDeactivation: true,
    },
  ],
  createEffect: () => new EnergyBlastEffect(),
};
