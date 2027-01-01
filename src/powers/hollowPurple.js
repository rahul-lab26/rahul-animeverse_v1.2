// Hollow Purple — Complete 10-State Sequence
// States: IDLE | BLUE_FORMATION | RED_FORMATION | ENERGY_CONVERGENCE | FUSION |
//         STABILIZATION | READY_TO_THROW | PROJECTILE_FLIGHT | IMPACT | COOLDOWN

const QUALITY_MULT = {
  high: 1,
  balanced: 0.65,
  performance: 0.4,
};

function getFingertipAnchor(handData, fallbackPos) {
  if (!handData) return fallbackPos;
  const tips = handData.fingertips;
  const size = handData.palmSize || 80;
  if (tips && tips.length >= 3) {
    // Index (1) & Middle (2) fingertips midpoint, floating slightly above
    return {
      x: (tips[1].x + tips[2].x) * 0.5,
      y: (tips[1].y + tips[2].y) * 0.5 - size * 0.28,
    };
  }
  return handData.palmPos || fallbackPos;
}

export class HollowPurpleEffect {
  constructor() {
    this.state = 'IDLE';
    this.time = 0;
    this.stateTimer = 0;
    this.bluePos = null;
    this.redPos = null;
    this.centerPos = null;
    this.radius = 52;
    this.launchVelocity = { x: 0, y: -620 };
    this.projectile = null;
    this.particles = [];
    this.shockwaves = [];
    this.radialStreaks = [];
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.fusionProgress = 0; // 0..1
  }

  reset() {
    this.state = 'IDLE';
    this.stateTimer = 0;
    this.fusionProgress = 0;
    this.projectile = null;
    this.particles = [];
    this.shockwaves = [];
    this.radialStreaks = [];
    this.flashAlpha = 0;
    this.shakeAmount = 0;
  }

  setState(nextState, options = {}) {
    if (this.state === nextState) return;
    const intensity = Math.max(1, Math.min(5, options.globalIntensity || 3));
    const reducedFlashing = Boolean(options.reducedFlashing);

    this.state = nextState;
    this.stateTimer = 0;

    if (nextState === 'FUSION') {
      this.fusionProgress = 0;
      this.flashAlpha = reducedFlashing ? 0.14 : 0.28;
    } else if (nextState === 'PROJECTILE_FLIGHT') {
      const origin = this.centerPos || this.bluePos || this.redPos || { x: 640, y: 360 };
      const vx = this.launchVelocity.x;
      const vy = this.launchVelocity.y;
      const spd = Math.hypot(vx, vy);
      const dirX = spd > 40 ? vx / spd : 0;
      const dirY = spd > 40 ? vy / spd : -1;
      const flightSpeed = Math.max(520, Math.min(1050, spd > 40 ? spd * 1.4 : 640)) * (0.85 + intensity * 0.1);

      this.projectile = {
        x: origin.x,
        y: origin.y,
        vx: dirX * flightSpeed,
        vy: dirY * flightSpeed,
        radius: this.radius * (0.95 + intensity * 0.14),
        traveled: 0,
        maxDistance: 600 + intensity * 70,
        trail: [],
        time: 0,
        brightnessBoost: 1,
      };
      this.flashAlpha = reducedFlashing ? 0.12 : 0.24;
    } else if (nextState === 'IMPACT') {
      const origin = this.projectile
        ? { x: this.projectile.x, y: this.projectile.y }
        : this.centerPos || { x: 640, y: 360 };
      this.projectile = null;
      this.triggerImpact(origin, intensity, reducedFlashing);
    } else if (nextState === 'IDLE') {
      this.projectile = null;
      this.flashAlpha = 0;
      this.shakeAmount = 0;
      this.fusionProgress = 0;
    }
  }

  triggerImpact(origin, intensity, reducedFlashing) {
    this.state = 'IMPACT';
    this.stateTimer = 0;
    this.flashAlpha = reducedFlashing ? 0.25 + intensity * 0.04 : 0.55 + intensity * 0.1;
    this.shakeAmount = reducedFlashing ? intensity * 1.5 : 5 + intensity * 3.8;

    const ringCount = 2 + intensity;
    for (let r = 0; r < ringCount; r++) {
      this.shockwaves.push({
        x: origin.x,
        y: origin.y,
        r: this.radius * (0.4 + r * 0.22),
        maxR: this.radius * (3.6 + intensity * 1.6 + r * 1.1),
        alpha: 0.96 - r * 0.09,
        lineWidth: Math.max(2, 6 - r * 0.7 + intensity * 0.5),
      });
    }

    this.radialStreaks = [];
    const streakCount = 10 + intensity * 4;
    for (let s = 0; s < streakCount; s++) {
      this.radialStreaks.push({
        x: origin.x,
        y: origin.y,
        angle: (s / streakCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.18,
        length: this.radius * (2.5 + intensity * 1.1 + Math.random() * 1.2),
        alpha: 0.95,
      });
    }

    const burstCount = 45 + intensity * 24;
    for (let i = 0; i < burstCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = (180 + Math.random() * 420) * (0.8 + intensity * 0.18);
      this.particles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.4,
        size: 2.2 + Math.random() * (2.5 + intensity * 0.5),
        color: i % 3 === 0 ? '250, 232, 255' : i % 3 === 1 ? '168, 85, 247' : '192, 132, 252',
      });
    }
  }

  update(dt, trackingData, settings = {}) {
    this.time += dt;
    this.stateTimer += dt;

    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));
    const qualityMult = QUALITY_MULT[settings.quality || 'high'] || 1;
    const reducedFlashing = Boolean(settings.reducedFlashing);
    const maxParticles = Math.round((70 + intensity * 24) * qualityMult);

    const leftAnchor = getFingertipAnchor(trackingData?.leftHand, trackingData?.palmPos || null);
    const rightAnchor = getFingertipAnchor(trackingData?.rightHand, trackingData?.secondaryPalmPos || null);

    if (leftAnchor) {
      this.bluePos = this.bluePos
        ? {
            x: this.bluePos.x + (leftAnchor.x - this.bluePos.x) * (1 - Math.exp(-dt * 18)),
            y: this.bluePos.y + (leftAnchor.y - this.bluePos.y) * (1 - Math.exp(-dt * 18)),
          }
        : { ...leftAnchor };
    }
    if (rightAnchor) {
      this.redPos = this.redPos
        ? {
            x: this.redPos.x + (rightAnchor.x - this.redPos.x) * (1 - Math.exp(-dt * 18)),
            y: this.redPos.y + (rightAnchor.y - this.redPos.y) * (1 - Math.exp(-dt * 18)),
          }
        : { ...rightAnchor };
    }

    if (this.bluePos && this.redPos) {
      this.centerPos = {
        x: (this.bluePos.x + this.redPos.x) * 0.5,
        y: (this.bluePos.y + this.redPos.y) * 0.5,
      };
    } else if (this.bluePos || this.redPos) {
      this.centerPos = { ...(this.bluePos || this.redPos) };
    }

    if (trackingData?.handVelocity) {
      this.launchVelocity = trackingData.handVelocity;
    }

    const palmSize = trackingData?.palmSize || 80;
    this.radius = Math.max(36, Math.min(125, palmSize * (0.55 + intensity * 0.09)));

    // State transitions & particle emission
    if (this.state === 'BLUE_FORMATION' && this.bluePos && this.particles.length < maxParticles) {
      const a = Math.random() * Math.PI * 2;
      const d = this.radius * 0.9;
      this.particles.push({
        x: this.bluePos.x + Math.cos(a) * d,
        y: this.bluePos.y + Math.sin(a) * d,
        vx: Math.sin(a) * 65 - Math.cos(a) * 25,
        vy: -Math.cos(a) * 65 - Math.sin(a) * 25,
        life: 0,
        maxLife: 0.45,
        size: 2.2,
        color: '56, 189, 248',
      });
    } else if (this.state === 'RED_FORMATION') {
      if (this.bluePos && this.particles.length < maxParticles) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({
          x: this.bluePos.x + Math.cos(a) * this.radius * 0.8,
          y: this.bluePos.y + Math.sin(a) * this.radius * 0.8,
          vx: Math.sin(a) * 60,
          vy: -Math.cos(a) * 60,
          life: 0,
          maxLife: 0.4,
          size: 2.1,
          color: '56, 189, 248',
        });
      }
      if (this.redPos && this.particles.length < maxParticles) {
        const a = Math.random() * Math.PI * 2;
        this.particles.push({
          x: this.redPos.x + Math.cos(a) * this.radius * 0.8,
          y: this.redPos.y + Math.sin(a) * this.radius * 0.8,
          vx: -Math.sin(a) * 65,
          vy: Math.cos(a) * 65,
          life: 0,
          maxLife: 0.4,
          size: 2.1,
          color: '244, 63, 94',
        });
      }
    } else if (this.state === 'ENERGY_CONVERGENCE') {
      if (this.bluePos && this.redPos && this.centerPos && this.particles.length < maxParticles) {
        // Stream particles from Blue & Red toward center
        const fromBlue = Math.random() > 0.5;
        const src = fromBlue ? this.bluePos : this.redPos;
        const dx = this.centerPos.x - src.x;
        const dy = this.centerPos.y - src.y;
        this.particles.push({
          x: src.x + (Math.random() - 0.5) * 20,
          y: src.y + (Math.random() - 0.5) * 20,
          vx: dx * 2.4 + (Math.random() - 0.5) * 60,
          vy: dy * 2.4 + (Math.random() - 0.5) * 60,
          life: 0,
          maxLife: 0.42,
          size: 2.4,
          color: fromBlue ? '56, 189, 248' : '244, 63, 94',
        });
      }
      if (this.stateTimer >= 0.45) {
        this.setState('FUSION', settings);
      }
    } else if (this.state === 'FUSION') {
      this.fusionProgress = Math.min(1, this.stateTimer / 0.65);
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 0.5);
      if (this.centerPos && this.particles.length < maxParticles) {
        const a = Math.random() * Math.PI * 2;
        const d = this.radius * (1.8 - this.fusionProgress);
        this.particles.push({
          x: this.centerPos.x + Math.cos(a) * d,
          y: this.centerPos.y + Math.sin(a) * d,
          vx: -Math.cos(a) * 140 + Math.sin(a) * 90,
          vy: -Math.sin(a) * 140 - Math.cos(a) * 90,
          life: 0,
          maxLife: 0.4,
          size: 2.5,
          color: this.fusionProgress > 0.5 ? '168, 85, 247' : Math.random() > 0.5 ? '56, 189, 248' : '244, 63, 94',
        });
      }
      if (this.fusionProgress >= 1) {
        this.setState('STABILIZATION', settings);
      }
    } else if (this.state === 'STABILIZATION' || this.state === 'READY_TO_THROW') {
      if (this.state === 'STABILIZATION' && this.stateTimer >= 0.45) {
        this.state = 'READY_TO_THROW';
      }
      if (this.centerPos && this.particles.length < maxParticles) {
        const a = Math.random() * Math.PI * 2;
        const d = this.radius * (0.9 + Math.random() * 0.9);
        this.particles.push({
          x: this.centerPos.x + Math.cos(a) * d,
          y: this.centerPos.y + Math.sin(a) * d,
          vx: Math.sin(a) * 110 - Math.cos(a) * 35,
          vy: -Math.cos(a) * 110 - Math.sin(a) * 35,
          life: 0,
          maxLife: 0.45,
          size: 2.2 + intensity * 0.25,
          color: Math.random() > 0.3 ? '168, 85, 247' : '232, 121, 249',
        });
      }
    } else if (this.state === 'PROJECTILE_FLIGHT' && this.projectile) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.1);
      const p = this.projectile;
      p.time += dt;
      p.brightnessBoost = Math.min(1.5, 1 + (p.traveled / p.maxDistance) * 0.5);
      p.trail.unshift({ x: p.x, y: p.y, r: p.radius });
      const maxTrail = 16 + intensity * 5;
      if (p.trail.length > maxTrail) p.trail.pop();

      const sx = p.vx * dt;
      const sy = p.vy * dt;
      p.x += sx;
      p.y += sy;
      p.traveled += Math.hypot(sx, sy);

      // Streaming particles behind projectile
      if (this.particles.length < maxParticles) {
        this.particles.push({
          x: p.x + (Math.random() - 0.5) * p.radius,
          y: p.y + (Math.random() - 0.5) * p.radius,
          vx: -p.vx * 0.25 + (Math.random() - 0.5) * 90,
          vy: -p.vy * 0.25 + (Math.random() - 0.5) * 90,
          life: 0,
          maxLife: 0.45,
          size: 2.5,
          color: '192, 132, 252',
        });
      }

      const cw = trackingData?.canvasWidth || 1280;
      const ch = trackingData?.canvasHeight || 720;
      const out = p.x < -p.radius || p.x > cw + p.radius || p.y < -p.radius || p.y > ch + p.radius;
      if (p.traveled >= p.maxDistance || out) {
        this.triggerImpact({ x: p.x, y: p.y }, intensity, reducedFlashing);
        this.projectile = null;
      }
    } else if (this.state === 'IMPACT') {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.15);
      this.shakeAmount = Math.max(0, this.shakeAmount * Math.exp(-dt * 6));
      for (const st of this.radialStreaks) {
        st.alpha = Math.max(0, st.alpha - dt * 1.8);
      }
      if (this.stateTimer >= 0.85) {
        this.state = 'COOLDOWN';
        this.stateTimer = 0;
      }
    } else if (this.state === 'COOLDOWN') {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 2);
      if (this.stateTimer >= 0.5 && this.shockwaves.length === 0 && this.particles.length === 0) {
        this.setState('IDLE');
      } else if (this.stateTimer >= 1.0) {
        this.setState('IDLE');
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
      s.r += (s.maxR - s.r) * (1 - Math.exp(-dt * 6.5));
      s.alpha -= dt * 1.25;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }
  }

  getScreenEffects(settings = {}) {
    if (this.shakeAmount < 0.15) return { shakeX: 0, shakeY: 0, brightnessBoost: 1 };
    const reduced = Boolean(settings.reducedFlashing);
    return {
      shakeX: (Math.random() * 2 - 1) * this.shakeAmount,
      shakeY: (Math.random() * 2 - 1) * this.shakeAmount,
      brightnessBoost: reduced ? 1 + this.flashAlpha * 0.25 : 1 + this.flashAlpha * 0.65,
    };
  }

  drawSmallOrb(ctx, x, y, r, inner, mid, outer, rotDir) {
    const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r * 2.1);
    g.addColorStop(0, `rgba(${inner}, 0.96)`);
    g.addColorStop(0.35, `rgba(${mid}, 0.82)`);
    g.addColorStop(0.75, `rgba(${outer}, 0.35)`);
    g.addColorStop(1, `rgba(${outer}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(this.time * 5 * rotDir + i * 1.05);
      ctx.strokeStyle = `rgba(${inner}, 0.85)`;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(0, 0, r * 0.9, r * 0.3, 0, 0, Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawPurpleCore(ctx, x, y, r, intensity, brightnessBoost = 1) {
    const pulse = 1 + Math.sin(this.time * 12) * 0.04;
    const pr = r * pulse;

    // Multi-layered translucent purple bloom
    const outer = ctx.createRadialGradient(x, y, pr * 0.1, x, y, pr * (2.4 + intensity * 0.2));
    outer.addColorStop(0, `rgba(255, 245, 255, ${Math.min(1, 0.98 * brightnessBoost)})`);
    outer.addColorStop(0.24, `rgba(216, 180, 254, ${Math.min(1, 0.88 * brightnessBoost)})`);
    outer.addColorStop(0.52, 'rgba(147, 51, 234, 0.65)');
    outer.addColorStop(0.8, 'rgba(88, 28, 135, 0.28)');
    outer.addColorStop(1, 'rgba(88, 28, 135, 0)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.arc(x, y, pr * (2.4 + intensity * 0.2), 0, Math.PI * 2);
    ctx.fill();

    // Rotating outer energy rings & fragments
    const ringCount = 3 + intensity;
    for (let i = 0; i < ringCount; i++) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(this.time * (2.5 + i * 0.7) * (i % 2 === 0 ? 1 : -1) + i);
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(232, 121, 249, 0.85)' : 'rgba(168, 85, 247, 0.82)';
      ctx.lineWidth = 2 + intensity * 0.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, pr * (0.85 + (i % 3) * 0.18), pr * 0.34, 0, 0, Math.PI * 1.38);
      ctx.stroke();
      ctx.restore();
    }

    // Radial energy streaks
    const streakCount = 4 + intensity * 2;
    for (let s = 0; s < streakCount; s++) {
      const a = this.time * 1.6 + (s / streakCount) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(243, 232, 255, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * pr * 0.55, y + Math.sin(a) * pr * 0.55);
      ctx.lineTo(x + Math.cos(a) * pr * 1.45, y + Math.sin(a) * pr * 1.45);
      ctx.stroke();
    }
  }

  render(ctx, visualMode, settings = {}) {
    if (
      this.state === 'IDLE' &&
      !this.projectile &&
      this.particles.length === 0 &&
      this.shockwaves.length === 0 &&
      this.flashAlpha <= 0.01
    ) {
      return;
    }

    const { width, height } = ctx.canvas;
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));
    const isCinematic = visualMode === 'cinematic';

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // Purple-white screen illumination
    if (this.flashAlpha > 0.01) {
      const grad = ctx.createRadialGradient(width * 0.5, height * 0.5, 10, width * 0.5, height * 0.5, Math.hypot(width, height) * 0.8);
      grad.addColorStop(0, `rgba(250, 232, 255, ${this.flashAlpha * 0.85})`);
      grad.addColorStop(0.5, `rgba(168, 85, 247, ${this.flashAlpha * 0.55})`);
      grad.addColorStop(1, `rgba(88, 28, 135, ${this.flashAlpha * 0.25})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    const r = this.radius * (isCinematic ? 1.15 : 1);
    const c = this.centerPos || { x: width * 0.5, y: height * 0.5 };

    if (this.state === 'BLUE_FORMATION' && this.bluePos) {
      this.drawSmallOrb(ctx, this.bluePos.x, this.bluePos.y, r * 0.58, '224, 247, 255', '56, 189, 248', '37, 99, 235', 1);
    } else if (this.state === 'RED_FORMATION') {
      if (this.bluePos) this.drawSmallOrb(ctx, this.bluePos.x, this.bluePos.y, r * 0.58, '224, 247, 255', '56, 189, 248', '37, 99, 235', 1);
      if (this.redPos) this.drawSmallOrb(ctx, this.redPos.x, this.redPos.y, r * 0.58, '255, 228, 230', '244, 63, 94', '190, 18, 60', -1);
    } else if (this.state === 'ENERGY_CONVERGENCE') {
      const bp = this.bluePos || { x: c.x - 100, y: c.y };
      const rp = this.redPos || { x: c.x + 100, y: c.y };
      this.drawSmallOrb(ctx, bp.x, bp.y, r * 0.62, '224, 247, 255', '56, 189, 248', '37, 99, 235', 1.4);
      this.drawSmallOrb(ctx, rp.x, rp.y, r * 0.62, '255, 228, 230', '244, 63, 94', '190, 18, 60', -1.4);

      // Curved swirling energy streams toward fusion center
      for (let s = 0; s < 2 + intensity; s++) {
        const wave = Math.sin(this.time * 8 + s) * 32;
        ctx.lineWidth = 1.8 + intensity * 0.5;
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.beginPath();
        ctx.moveTo(bp.x, bp.y);
        ctx.quadraticCurveTo((bp.x + c.x) * 0.5, (bp.y + c.y) * 0.5 + wave, c.x, c.y);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
        ctx.beginPath();
        ctx.moveTo(rp.x, rp.y);
        ctx.quadraticCurveTo((rp.x + c.x) * 0.5, (rp.y + c.y) * 0.5 - wave, c.x, c.y);
        ctx.stroke();
      }
    } else if (this.state === 'FUSION') {
      const sep = r * 1.1 * (1 - this.fusionProgress);
      this.drawSmallOrb(ctx, c.x - sep, c.y, r * 0.52 * (1 - this.fusionProgress * 0.5), '224, 247, 255', '56, 189, 248', '37, 99, 235', 1.8);
      this.drawSmallOrb(ctx, c.x + sep, c.y, r * 0.52 * (1 - this.fusionProgress * 0.5), '255, 228, 230', '244, 63, 94', '190, 18, 60', -1.8);
      this.drawPurpleCore(ctx, c.x, c.y, r * (0.4 + 0.75 * this.fusionProgress), intensity, 1.2);
    } else if (this.state === 'STABILIZATION' || this.state === 'READY_TO_THROW') {
      this.drawPurpleCore(ctx, c.x, c.y, r * 1.15, intensity, 1.05);
    } else if (this.state === 'PROJECTILE_FLIGHT' && this.projectile) {
      const p = this.projectile;
      // Long purple energy trail
      for (let i = 1; i < p.trail.length; i++) {
        const prev = p.trail[i - 1];
        const curr = p.trail[i];
        const falloff = 1 - i / p.trail.length;
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.lineTo(curr.x, curr.y);
        ctx.strokeStyle = `rgba(168, 85, 247, ${falloff * 0.58})`;
        ctx.lineWidth = curr.r * 1.3 * falloff;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
      this.drawPurpleCore(ctx, p.x, p.y, p.radius, intensity, p.brightnessBoost);
    }

    for (const st of this.radialStreaks) {
      if (st.alpha <= 0.02) continue;
      ctx.strokeStyle = `rgba(232, 121, 249, ${st.alpha})`;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x + Math.cos(st.angle) * st.length, st.y + Math.sin(st.angle) * st.length);
      ctx.stroke();
    }

    for (const p of this.particles) {
      const a = 1 - p.life / p.maxLife;
      ctx.fillStyle = `rgba(${p.color}, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const s of this.shockwaves) {
      ctx.strokeStyle = `rgba(232, 121, 249, ${Math.max(0, s.alpha)})`;
      ctx.lineWidth = s.lineWidth;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}

export const hollowPurplePower = {
  id: 'hollow-purple',
  name: 'Hollow Purple',
  subtitle: 'Blue + Red Singularity',
  anime: 'Jujutsu Kaisen',
  description:
    'Form Blue above your left fingertips and Red above your right, converge them into a violet singularity, and push forward to launch.',
  accentColor: '#a855f7',
  secondaryColor: '#ec4899',
  status: 'ready',
  gestures: [
    {
      id: 'left_open_palm',
      title: 'Step 1 · Blue Formation',
      instruction: 'Raise your Left Open Hand to form the rotating Blue orb above your index & middle fingers.',
      holdMs: 480,
      targetState: 'BLUE_FORMATION',
    },
    {
      id: 'right_open_palm',
      title: 'Step 2 · Red Formation',
      instruction: 'Raise your Right Open Hand to form the opposing Red orb above your fingertips.',
      holdMs: 480,
      targetState: 'RED_FORMATION',
    },
    {
      id: 'hands_together',
      title: 'Step 3 · Converge & Fuse',
      instruction: 'Bring both hands together to stream Blue & Red into the Hollow Purple core!',
      holdMs: 420,
      targetState: 'ENERGY_CONVERGENCE',
    },
    {
      id: 'both_hands_push',
      title: 'Step 4 · Launch Projectile',
      instruction: 'Purple Core stabilized! Push both hands forward to launch Hollow Purple!',
      holdMs: 360,
      targetState: 'PROJECTILE_FLIGHT',
      isDeactivation: true,
    },
  ],
  createEffect: () => new HollowPurpleEffect(),
};
