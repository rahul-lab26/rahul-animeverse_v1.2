// Rasengan — Throwable Spiral Chakra Sphere with 5 Explosion Intensity Levels
// States: 'idle' | 'charging' | 'compression' | 'thrown' | 'explosion'

import { createProjectile, updateProjectile, renderProjectile } from '../core/projectileUtils.js';

export class RasenganEffect {
  constructor() {
    this.state = 'idle';
    this.chargeLevel = 0;
    this.explosionProgress = 0;
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.time = 0;
    this.smoothedPos = null;
    this.explosionOrigin = null;
    this.smoothedRadius = 48;
    this.handVelocity = { x: 0, y: -500 };
    this.projectile = null;
    this.trail = [];
    this.particles = [];
    this.shockwaveRings = [];
  }

  reset() {
    this.state = 'idle';
    this.chargeLevel = 0;
    this.explosionProgress = 0;
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.projectile = null;
    this.trail = [];
    this.particles = [];
    this.shockwaveRings = [];
    this.smoothedPos = null;
    this.explosionOrigin = null;
  }

  triggerImpact(origin, intensity, reducedFlashing) {
    this.state = 'explosion';
    this.explosionProgress = 0;
    this.explosionOrigin = { x: origin.x, y: origin.y };
    this.flashAlpha = reducedFlashing ? 0.22 + intensity * 0.04 : 0.48 + intensity * 0.1;
    this.shakeAmount = reducedFlashing ? intensity * 1.4 : 4 + intensity * 3.8;

    const ringCount = 2 + intensity;
    for (let r = 0; r < ringCount; r++) {
      this.shockwaveRings.push({
        x: origin.x,
        y: origin.y,
        radius: this.smoothedRadius * (0.4 + r * 0.18),
        maxRadius: this.smoothedRadius * (3.2 + intensity * 1.5 + r * 1.1),
        alpha: 0.96 - r * 0.1,
        lineWidth: Math.max(2, 6 - r * 0.8 + intensity * 0.5),
        delay: r * 0.05,
        elapsed: 0,
      });
    }

    const burstCount = 35 + intensity * 26;
    for (let i = 0; i < burstCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = (180 + Math.random() * 380) * (0.75 + intensity * 0.22);
      this.particles.push({
        x: origin.x,
        y: origin.y,
        prevX: origin.x,
        prevY: origin.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0,
        maxLife: 0.55 + Math.random() * (0.35 + intensity * 0.08),
        size: 2 + Math.random() * (2.5 + intensity * 0.6),
        hue: 188 + Math.random() * 32,
        mode: 'burst',
      });
    }
  }

  setState(nextState, options = {}) {
    if (this.state === nextState) return;
    const intensity = Math.max(1, Math.min(5, options.explosionIntensity || 3));
    const reducedFlashing = Boolean(options.reducedFlashing);

    if (nextState === 'thrown') {
      const origin = this.smoothedPos || { x: 640, y: 360 };
      this.projectile = createProjectile({
        x: origin.x,
        y: origin.y,
        vx: this.handVelocity.x,
        vy: this.handVelocity.y,
        radius: this.smoothedRadius * (0.9 + intensity * 0.08),
        colorPrimary: '56, 189, 248',
        colorSecondary: '224, 247, 255',
        maxDistance: 560 + intensity * 60,
        intensity,
        type: 'rasengan',
      });
      this.trail = [];
      this.state = 'thrown';
      return;
    }

    if (nextState === 'explosion') {
      const origin = this.projectile
        ? { x: this.projectile.x, y: this.projectile.y }
        : this.smoothedPos || { x: 640, y: 360 };
      this.projectile = null;
      this.triggerImpact(origin, intensity, reducedFlashing);
      return;
    }

    if (nextState === 'idle') {
      this.chargeLevel = 0;
      this.trail = [];
      this.projectile = null;
      this.explosionOrigin = null;
      this.flashAlpha = 0;
      this.shakeAmount = 0;
    }

    this.state = nextState;
  }

  spawnParticle(cx, cy, baseRadius, mode, intensity) {
    const angle = Math.random() * Math.PI * 2;
    if (mode === 'charging') {
      const dist = baseRadius * (1.8 + Math.random() * 1.4);
      this.particles.push({
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        angle,
        dist,
        angularVel: 3.5 + Math.random() * 3,
        radialVel: -(baseRadius * 1.8 + Math.random() * 60),
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        size: 1.8 + Math.random() * 2.5,
        hue: 195 + Math.random() * 25,
        mode: 'inward',
      });
    } else if (mode === 'compression') {
      const dist = baseRadius * (0.25 + Math.random() * 0.85);
      this.particles.push({
        x: cx + Math.cos(angle) * dist,
        y: cy + Math.sin(angle) * dist,
        angle,
        dist,
        angularVel: (7 + Math.random() * 7 + intensity) * (Math.random() > 0.2 ? 1 : -1),
        radialVel: (Math.random() - 0.4) * 30,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.42,
        size: 1.6 + Math.random() * (2.6 + intensity * 0.3),
        hue: 185 + Math.random() * 35,
        mode: 'orbit',
      });
    }
  }

  update(dt, trackingData, settings = {}) {
    this.time += dt;
    const palmScreenPos = trackingData?.palmPos || null;
    const palmScreenSize = trackingData?.palmSize || 80;
    const intensity = Math.max(1, Math.min(5, settings.explosionIntensity || 3));
    const reducedFlashing = Boolean(settings.reducedFlashing);

    if (trackingData?.handVelocity) {
      this.handVelocity = trackingData.handVelocity;
    }

    if (palmScreenPos) {
      if (!this.smoothedPos) {
        this.smoothedPos = { x: palmScreenPos.x, y: palmScreenPos.y };
      } else {
        const alpha = 1 - Math.exp(-dt * 18);
        this.smoothedPos.x += (palmScreenPos.x - this.smoothedPos.x) * alpha;
        this.smoothedPos.y += (palmScreenPos.y - this.smoothedPos.y) * alpha;
      }
      const targetRadius = Math.max(30, Math.min(125, palmScreenSize * (0.52 + intensity * 0.05)));
      this.smoothedRadius += (targetRadius - this.smoothedRadius) * (1 - Math.exp(-dt * 12));
    }

    if (this.state === 'charging') {
      this.chargeLevel = Math.min(1, this.chargeLevel + dt * 1.45);
      if (this.smoothedPos && this.particles.length < 55 + intensity * 12) {
        for (let i = 0; i < 3; i++) {
          this.spawnParticle(this.smoothedPos.x, this.smoothedPos.y, this.smoothedRadius, 'charging', intensity);
        }
      }
    } else if (this.state === 'compression') {
      this.chargeLevel = 1;
      if (this.smoothedPos) {
        this.trail.unshift({ x: this.smoothedPos.x, y: this.smoothedPos.y, r: this.smoothedRadius });
        if (this.trail.length > 18) this.trail.pop();
        if (this.particles.length < 85 + intensity * 18) {
          for (let i = 0; i < 4 + intensity; i++) {
            this.spawnParticle(this.smoothedPos.x, this.smoothedPos.y, this.smoothedRadius, 'compression', intensity);
          }
        }
      }
    } else if (this.state === 'thrown' && this.projectile) {
      const cw = trackingData?.canvasWidth || 1280;
      const ch = trackingData?.canvasHeight || 720;
      const hit = updateProjectile(this.projectile, dt, cw, ch);
      if (hit) {
        this.triggerImpact({ x: this.projectile.x, y: this.projectile.y }, intensity, reducedFlashing);
        this.projectile = null;
      }
    } else if (this.state === 'explosion') {
      const duration = 0.85 + intensity * 0.14;
      this.explosionProgress += dt / duration;
      this.chargeLevel = Math.max(0, 1 - this.explosionProgress * 1.45);
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * (1.25 - intensity * 0.08));
      this.shakeAmount = Math.max(0, this.shakeAmount * Math.exp(-dt * 6.5));
      if (this.trail.length > 0) this.trail.pop();
      if (this.explosionProgress >= 1.2) {
        this.setState('idle');
      }
    }

    const cx = this.smoothedPos ? this.smoothedPos.x : 0;
    const cy = this.smoothedPos ? this.smoothedPos.y : 0;

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      if (p.mode === 'burst') {
        p.prevX = p.x;
        p.prevY = p.y;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= Math.pow(0.22, dt);
        p.vy *= Math.pow(0.22, dt);
      } else {
        p.angle += p.angularVel * dt;
        p.dist = Math.max(4, p.dist + p.radialVel * dt);
        p.x = cx + Math.cos(p.angle) * p.dist;
        p.y = cy + Math.sin(p.angle) * p.dist;
      }
    }

    for (let i = this.shockwaveRings.length - 1; i >= 0; i--) {
      const ring = this.shockwaveRings[i];
      ring.elapsed += dt;
      if (ring.elapsed < ring.delay) continue;
      ring.radius += (ring.maxRadius - ring.radius) * (1 - Math.exp(-dt * 6.5));
      ring.alpha -= dt * 1.25;
      if (ring.alpha <= 0) this.shockwaveRings.splice(i, 1);
    }
  }

  getScreenEffects(settings = {}) {
    if (this.state !== 'explosion' || this.shakeAmount < 0.15) {
      return { shakeX: 0, shakeY: 0, brightnessBoost: 1 };
    }
    const reduced = Boolean(settings.reducedFlashing);
    return {
      shakeX: (Math.random() * 2 - 1) * this.shakeAmount,
      shakeY: (Math.random() * 2 - 1) * this.shakeAmount,
      brightnessBoost: reduced ? 1 + this.flashAlpha * 0.25 : 1 + this.flashAlpha * 0.75,
    };
  }

  render(ctx, visualMode, settings = {}) {
    if (
      this.state === 'idle' &&
      !this.projectile &&
      this.particles.length === 0 &&
      this.shockwaveRings.length === 0 &&
      this.flashAlpha <= 0.01
    ) {
      return;
    }

    const { width, height } = ctx.canvas;
    const isCinematic = visualMode === 'cinematic';
    const intensity = Math.max(1, Math.min(5, settings.explosionIntensity || 3));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Full-screen blue-white illumination during explosion
    if (this.flashAlpha > 0.01) {
      const origin = this.explosionOrigin || this.smoothedPos || { x: width * 0.5, y: height * 0.5 };
      const maxDist = Math.hypot(width, height);
      const flashGrad = ctx.createRadialGradient(origin.x, origin.y, 10, origin.x, origin.y, maxDist * 0.9);
      flashGrad.addColorStop(0, `rgba(255, 255, 255, ${Math.min(0.95, this.flashAlpha * 1.15)})`);
      flashGrad.addColorStop(0.32, `rgba(125, 211, 252, ${this.flashAlpha * 0.88})`);
      flashGrad.addColorStop(0.7, `rgba(37, 99, 235, ${this.flashAlpha * 0.58})`);
      flashGrad.addColorStop(1, `rgba(14, 165, 233, ${this.flashAlpha * 0.22})`);
      ctx.fillStyle = flashGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // Thrown independent Rasengan projectile
    if (this.projectile) {
      renderProjectile(ctx, this.projectile, isCinematic);
    }

    // Hand-attached charging / compression Rasengan
    if ((this.state === 'charging' || this.state === 'compression') && this.smoothedPos && this.chargeLevel > 0.01) {
      if (this.trail.length > 1 && this.state === 'compression') {
        for (let i = 1; i < this.trail.length; i++) {
          const prev = this.trail[i - 1];
          const curr = this.trail[i];
          const falloff = 1 - i / this.trail.length;
          ctx.beginPath();
          ctx.moveTo(prev.x, prev.y);
          ctx.lineTo(curr.x, curr.y);
          ctx.strokeStyle = `rgba(34, 211, 238, ${falloff * (isCinematic ? 0.48 : 0.32)})`;
          ctx.lineWidth = curr.r * 0.65 * falloff;
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }

      const { x, y } = this.smoothedPos;
      const isCompressed = this.state === 'compression';
      const powerMult = (isCompressed ? 1.05 : 0.45 + this.chargeLevel * 0.45) * (0.85 + intensity * 0.08);
      const pulse = 1 + Math.sin(this.time * (isCompressed ? 18 : 12)) * 0.045;
      const r = this.smoothedRadius * (this.state === 'charging' ? 0.4 + 0.6 * this.chargeLevel : 1) * pulse;

      const outerRadius = r * (isCinematic ? 2.9 : 2.3);
      const outerGrad = ctx.createRadialGradient(x, y, r * 0.08, x, y, outerRadius);
      outerGrad.addColorStop(0, `rgba(224, 247, 255, ${0.92 * powerMult})`);
      outerGrad.addColorStop(0.28, `rgba(56, 189, 248, ${0.78 * powerMult})`);
      outerGrad.addColorStop(0.55, `rgba(37, 99, 235, ${0.42 * powerMult})`);
      outerGrad.addColorStop(1, 'rgba(14, 165, 233, 0)');
      ctx.fillStyle = outerGrad;
      ctx.beginPath();
      ctx.arc(x, y, outerRadius, 0, Math.PI * 2);
      ctx.fill();

      const ringCount = isCompressed ? 5 + Math.floor(intensity * 0.5) : 3;
      for (let i = 0; i < ringCount; i++) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate((i / ringCount) * Math.PI + this.time * (1.5 + i * 0.4));
        const rx = r * (0.72 + (i % 3) * 0.14);
        const ry = r * (0.26 + ((i + 1) % 3) * 0.12);
        const arcOffset = this.time * (7 + i * 2.2);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, arcOffset, arcOffset + Math.PI * 1.38);
        ctx.strokeStyle = i % 2 === 0 ? `rgba(186, 230, 253, ${0.88 * powerMult})` : `rgba(34, 211, 238, ${0.78 * powerMult})`;
        ctx.lineWidth = (isCompressed ? 2.8 : 1.8) * (isCinematic ? 1.25 : 1);
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
      }
    }

    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      const alpha = (p.mode === 'burst' ? 1 - progress : Math.sin(progress * Math.PI)) * (isCinematic ? 1 : 0.92);
      if (p.mode === 'burst') {
        ctx.strokeStyle = `hsla(${p.hue}, 100%, 78%, ${alpha})`;
        ctx.lineWidth = p.size * (1 - progress * 0.55);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(p.prevX, p.prevY);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      } else {
        ctx.fillStyle = `hsla(${p.hue}, 95%, 74%, ${alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 - progress * 0.4), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (const ring of this.shockwaveRings) {
      if (ring.elapsed < ring.delay) continue;
      ctx.beginPath();
      ctx.arc(ring.x, ring.y, ring.radius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(186, 230, 253, ${Math.max(0, ring.alpha)})`;
      ctx.lineWidth = ring.lineWidth * (0.7 + intensity * 0.12);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export const rasenganPower = {
  id: 'rasengan',
  name: 'Rasengan',
  subtitle: 'Throwable Spiral Sphere',
  anime: 'Naruto',
  description:
    'Gather rotating blue chakra on an open palm, compress it with a pinch, and throw it with a closed fist for an explosive impact.',
  accentColor: '#38bdf8',
  secondaryColor: '#2563eb',
  status: 'ready',
  gestures: [
    {
      id: 'open_palm',
      title: 'Step 1 · Gather Chakra',
      instruction: 'Show an Open Palm to gather swirling blue chakra around your palm.',
      holdMs: 550,
      targetState: 'charging',
    },
    {
      id: 'thumb_index_pinch',
      title: 'Step 2 · Compress Sphere',
      instruction: 'Pinch Thumb and Index finger to compress into a dense Rasengan.',
      holdMs: 500,
      targetState: 'compression',
    },
    {
      id: 'closed_fist',
      title: 'Step 3 · Release & Throw',
      instruction: 'Move your hand and close your Fist to throw the Rasengan projectile!',
      holdMs: 400,
      targetState: 'thrown',
      isDeactivation: true,
    },
  ],
  createEffect: () => new RasenganEffect(),
};
