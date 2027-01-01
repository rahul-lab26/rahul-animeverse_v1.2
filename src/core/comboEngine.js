// Genuine Two-Hand Interactive Combo Mode Engine
// Stages: FORMATION | INTERACTION | FUSION | COMBINED_CONTROL | RELEASE | IMPACT | COOLDOWN

import { createProjectile, updateProjectile, renderProjectile } from './projectileUtils.js';
import { EnergyShieldEffect } from '../powers/energyShield.js';

export const COMBO_PRESETS = [
  {
    id: 'rasengan-chidori',
    name: 'Rasengan + Chidori',
    subtitle: 'Lightning Spiral Fusion',
    abilityA: 'Rasengan',
    abilityB: 'Chidori',
    description: 'Left hand forms Rasengan, right hand channels Chidori. Bring hands together to fuse into an electrified sphere, then push forward to launch.',
    colorA: '56, 189, 248',
    colorB: '224, 242, 254',
    blendColor: '96, 165, 250',
    interactionThreshold: 3.8,
    fusionThreshold: 2.15,
    unfuseThreshold: 3.9,
    canUnfuse: true,
  },
  {
    id: 'rasengan-hollow-purple',
    name: 'Rasengan + Hollow Purple',
    subtitle: 'Unstable Singularity Sphere',
    abilityA: 'Rasengan',
    abilityB: 'Hollow Purple',
    description: 'Purple particles are drawn into the rotating Rasengan core, destabilizing its hue before launching a larger combined orb.',
    colorA: '56, 189, 248',
    colorB: '168, 85, 247',
    blendColor: '192, 132, 252',
    interactionThreshold: 3.9,
    fusionThreshold: 2.2,
    unfuseThreshold: 4.0,
    canUnfuse: true,
  },
  {
    id: 'chidori-energy-shield',
    name: 'Chidori + Energy Shield',
    subtitle: 'Electrified Mandala Aegis',
    abilityA: 'Chidori',
    abilityB: 'Energy Shield',
    description: 'Electrical arcs travel across the orange-gold mandala shield rings while maintaining two-hand scale and tilt control.',
    colorA: '56, 189, 248',
    colorB: '245, 158, 11',
    blendColor: '251, 191, 36',
    interactionThreshold: 4.0,
    fusionThreshold: 2.35,
    unfuseThreshold: 4.5,
    canUnfuse: false,
  },
  {
    id: 'hollow-purple-energy-blast',
    name: 'Hollow Purple + Energy Blast',
    subtitle: 'Singularity Plasma Cannon',
    abilityA: 'Hollow Purple',
    abilityB: 'Energy Blast',
    description: 'Purple energy concentrates inside a dense plasma blast core with red & blue surrounding particles before launching.',
    colorA: '168, 85, 247',
    colorB: '34, 211, 238',
    blendColor: '216, 180, 254',
    interactionThreshold: 3.9,
    fusionThreshold: 2.2,
    unfuseThreshold: 4.0,
    canUnfuse: true,
  },
];

function drawJaggedBolt(ctx, x1, y1, x2, y2, disp, color, alpha, width = 2) {
  let pts = [{ x: x1, y: y1 }, { x: x2, y: y2 }];
  let d = disp;
  for (let s = 0; s < 3; s++) {
    const next = [pts[0]];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      next.push(
        { x: (a.x + b.x) * 0.5 + (Math.random() - 0.5) * d, y: (a.y + b.y) * 0.5 + (Math.random() - 0.5) * d },
        b
      );
    }
    pts = next;
    d *= 0.55;
  }
  ctx.save();
  ctx.strokeStyle = `rgba(${color}, ${alpha})`;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.stroke();
  ctx.restore();
}

function isActiveHandGesture(hand) {
  if (!hand || !hand.isDetected) return false;
  return hand.confidence >= 0.55 && hand.gesture !== 'none';
}

export class ComboEffect {
  constructor(presetId = 'rasengan-chidori') {
    this.presetId = presetId;
    this.preset = COMBO_PRESETS.find((c) => c.id === presetId) || COMBO_PRESETS[0];
    this.state = 'FORMATION';
    this.time = 0;
    this.stateTimer = 0;

    // Independent hand charge levels (0..1)
    this.chargeA = 0;
    this.chargeB = 0;
    this.fusionHoldMs = 0;
    this.fusionProgress = 0;
    this.fusionReadiness = 0;
    this.handDistanceRatio = 99;

    this.posA = null;
    this.posB = null;
    this.tipsA = [];
    this.tipsB = [];
    this.centerPos = null;
    this.radiusA = 52;
    this.radiusB = 52;
    this.combinedVelocity = { x: 0, y: -580 };
    this.pushHoldMs = 0;

    this.projectile = null;
    this.particles = [];
    this.shockwaves = [];
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.pushHoldMs = 0;

    this.shieldHelper = new EnergyShieldEffect();
    this.shieldHelper.setState('active');
  }

  setPreset(presetId) {
    this.presetId = presetId;
    this.preset = COMBO_PRESETS.find((c) => c.id === presetId) || COMBO_PRESETS[0];
    this.reset();
  }

  reset() {
    this.state = 'FORMATION';
    this.stateTimer = 0;
    this.chargeA = 0;
    this.chargeB = 0;
    this.fusionHoldMs = 0;
    this.fusionProgress = 0;
    this.fusionReadiness = 0;
    this.projectile = null;
    this.particles = [];
    this.shockwaves = [];
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.shieldHelper.reset();
    this.shieldHelper.setState('active');
  }

  setState(nextState, settings = {}) {
    if (nextState === 'RESET' || nextState === 'FORMATION') {
      this.reset();
      return;
    }
    this.state = nextState;
    this.stateTimer = 0;
    if (nextState === 'RELEASE') {
      this.launchCombinedProjectile(settings);
    }
  }

  launchCombinedProjectile(settings = {}) {
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));
    const origin = this.centerPos || this.posA || this.posB || { x: 640, y: 360 };
    const isLarger =
      this.presetId === 'rasengan-hollow-purple' || this.presetId === 'hollow-purple-energy-blast';

    this.projectile = createProjectile({
      x: origin.x,
      y: origin.y,
      vx: this.combinedVelocity.x,
      vy: this.combinedVelocity.y,
      radius: ((this.radiusA + this.radiusB) * 0.5) * (isLarger ? 1.32 : 1.08),
      colorPrimary: this.preset.blendColor,
      colorSecondary: '255, 255, 255',
      maxDistance: 640 + intensity * 65,
      intensity,
      type: this.presetId,
    });
    this.flashAlpha = settings.reducedFlashing ? 0.16 : 0.34;
    this.shakeAmount = settings.reducedFlashing ? 1.5 : 4 + intensity * 1.5;
  }

  triggerImpact(origin, settings = {}) {
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));
    this.state = 'IMPACT';
    this.stateTimer = 0;
    this.flashAlpha = settings.reducedFlashing ? 0.24 : 0.5 + intensity * 0.09;
    this.shakeAmount = settings.reducedFlashing ? 2 : 5 + intensity * 3;

    for (let r = 0; r < 2 + intensity; r++) {
      this.shockwaves.push({
        x: origin.x,
        y: origin.y,
        r: 22 + r * 14,
        maxR: 220 + intensity * 55 + r * 45,
        alpha: 0.96 - r * 0.1,
        color: r % 2 === 0 ? this.preset.blendColor : this.preset.colorA,
      });
    }

    for (let i = 0; i < 42 + intensity * 16; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 160 + Math.random() * 380;
      this.particles.push({
        x: origin.x,
        y: origin.y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.3,
        size: 2.4 + Math.random() * 2.6,
        color: i % 2 === 0 ? this.preset.blendColor : this.preset.colorB,
      });
    }
  }

  update(dt, trackingData, settings = {}) {
    this.time += dt;
    this.stateTimer += dt;
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));
    const swap = Boolean(settings.swapComboHands);

    // Independent Left & Right hand inputs (never merged into a single hand!)
    const rawLeft = trackingData?.leftHand;
    const rawRight = trackingData?.rightHand;
    const handA = swap ? rawRight : rawLeft;
    const handB = swap ? rawLeft : rawRight;

    if (handA?.isDetected && handA.palmPosition) {
      this.posA = { ...handA.palmPosition };
      this.tipsA = handA.fingerPositions || [];
      this.radiusA = Math.max(36, Math.min(110, (handA.palmSize || 80) * (0.56 + intensity * 0.05)));
      this.chargeA = Math.min(1, this.chargeA + dt * (isActiveHandGesture(handA) ? 1.8 : 0.7));
    } else {
      this.chargeA = Math.max(0, this.chargeA - dt * 1.1);
    }

    if (handB?.isDetected && handB.palmPosition) {
      this.posB = { ...handB.palmPosition };
      this.tipsB = handB.fingerPositions || [];
      this.radiusB = Math.max(36, Math.min(110, (handB.palmSize || 80) * (0.56 + intensity * 0.05)));
      this.chargeB = Math.min(1, this.chargeB + dt * (isActiveHandGesture(handB) ? 1.8 : 0.7));
    } else {
      this.chargeB = Math.max(0, this.chargeB - dt * 1.1);
    }

    const bothDetected = Boolean(handA?.isDetected && handB?.isDetected && this.posA && this.posB);

    if (bothDetected) {
      this.centerPos = {
        x: (this.posA.x + this.posB.x) * 0.5,
        y: (this.posA.y + this.posB.y) * 0.5,
      };
      const avgSize = Math.max(30, (handA.palmSize + handB.palmSize) * 0.5);
      const distPx = Math.hypot(this.posA.x - this.posB.x, this.posA.y - this.posB.y);
      this.handDistanceRatio = distPx / avgSize;
      this.combinedVelocity = {
        x: (handA.velocity.x + handB.velocity.x) * 0.5,
        y: (handA.velocity.y + handB.velocity.y) * 0.5,
      };
    } else {
      this.handDistanceRatio = 99;
    }

    // 6-Stage Gesture-Controlled Sequence
    if (this.state === 'FORMATION' || this.state === 'INTERACTION') {
      if (bothDetected && this.chargeA > 0.45 && this.chargeB > 0.45) {
        if (this.handDistanceRatio < this.preset.interactionThreshold) {
          this.state = 'INTERACTION';
          this.fusionReadiness = Math.max(
            0,
            Math.min(
              1,
              (this.preset.interactionThreshold - this.handDistanceRatio) /
                Math.max(0.4, this.preset.interactionThreshold - this.preset.fusionThreshold)
            )
          );

          // Stream particles between the two hands
          if (this.particles.length < 75 + intensity * 12) {
            const fromA = Math.random() > 0.5;
            const src = fromA ? this.posA : this.posB;
            const dst = fromA ? this.posB : this.posA;
            this.particles.push({
              x: src.x + (Math.random() - 0.5) * 18,
              y: src.y + (Math.random() - 0.5) * 18,
              vx: (dst.x - src.x) * 2.2,
              vy: (dst.y - src.y) * 2.2,
              life: 0,
              maxLife: 0.42,
              size: 2.3,
              color: fromA ? this.preset.colorA : this.preset.colorB,
            });
          }

          const gesturesReady = isActiveHandGesture(handA) && isActiveHandGesture(handB);
          if (this.handDistanceRatio <= this.preset.fusionThreshold && gesturesReady) {
            this.fusionHoldMs += dt * 1000;
            if (this.fusionHoldMs >= 380) {
              this.fusionHoldMs = 0;
              this.state = 'FUSION';
              this.stateTimer = 0;
              this.fusionProgress = 0;
              this.flashAlpha = settings.reducedFlashing ? 0.14 : 0.28;
            }
          } else {
            this.fusionHoldMs = Math.max(0, this.fusionHoldMs - dt * 500);
          }
        } else {
          this.state = 'FORMATION';
          this.fusionReadiness = 0;
          this.fusionHoldMs = 0;
        }
      } else {
        this.state = 'FORMATION';
        this.fusionReadiness = 0;
      }
    } else if (this.state === 'FUSION') {
      this.fusionProgress = Math.min(1, this.stateTimer / 0.55);
      this.fusionReadiness = 1;
      if (this.fusionProgress >= 1) {
        this.state = 'COMBINED_CONTROL';
        this.stateTimer = 0;
      }
    } else if (this.state === 'COMBINED_CONTROL') {
      this.fusionReadiness = 1;

      if (this.presetId === 'chidori-energy-shield') {
        this.shieldHelper.update(
          dt,
          {
            palmPos: this.posA,
            secondaryPalmPos: this.posB,
            palmSize: handA?.palmSize || 80,
            handAngle: handA?.handAngle || 0,
            handTilt: handA?.handTilt || 0,
          },
          settings
        );
      }

      // Moving hands far apart destabilizes / separates fusion if combination supports it
      if (bothDetected && this.preset.canUnfuse && this.handDistanceRatio > this.preset.unfuseThreshold) {
        this.state = 'FORMATION';
        this.fusionProgress = 0;
        this.fusionReadiness = 0;
      }

      // Deliberate forward push with both hands launches the projectile. This is
      // temporal: both open palms must grow toward the camera for several frames,
      // which avoids firing from a single noisy landmark sample or lateral motion.
      if (bothDetected) {
        const pushing =
          handA.gesture === 'open_palm' &&
          handB.gesture === 'open_palm' &&
          handA.confidence >= 0.55 &&
          handB.confidence >= 0.55 &&
          handA.scaleVelocity > 0.032 &&
          handB.scaleVelocity > 0.032;
        this.pushHoldMs = pushing ? this.pushHoldMs + dt * 1000 : Math.max(0, this.pushHoldMs - dt * 700);

        if (this.pushHoldMs >= 120 && this.stateTimer > 0.35) {
          this.pushHoldMs = 0;
          this.state = 'RELEASE';
          this.stateTimer = 0;
          this.launchCombinedProjectile(settings);
        }
      } else {
        this.pushHoldMs = 0;
      }
    } else if (this.state === 'RELEASE' && this.projectile) {
      const cw = trackingData?.canvasWidth || 1280;
      const ch = trackingData?.canvasHeight || 720;
      const hit = updateProjectile(this.projectile, dt, cw, ch);
      if (hit) {
        const ix = this.projectile.x;
        const iy = this.projectile.y;
        this.projectile = null;
        this.triggerImpact({ x: ix, y: iy }, settings);
      }
    } else if (this.state === 'IMPACT') {
      if (this.stateTimer >= 0.7) {
        this.state = 'COOLDOWN';
        this.stateTimer = 0;
      }
    } else if (this.state === 'COOLDOWN') {
      this.chargeA = Math.max(0, this.chargeA - dt * 1.5);
      this.chargeB = Math.max(0, this.chargeB - dt * 1.5);
      if (this.stateTimer >= 0.65) {
        this.reset();
      }
    }

    this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.3);
    this.shakeAmount = Math.max(0, this.shakeAmount * Math.exp(-dt * 6));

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
      s.alpha -= dt * 1.35;
      if (s.alpha <= 0) this.shockwaves.splice(i, 1);
    }
  }

  getScreenEffects(settings = {}) {
    if (this.shakeAmount < 0.15) return { shakeX: 0, shakeY: 0, brightnessBoost: 1 };
    return {
      shakeX: (Math.random() * 2 - 1) * this.shakeAmount,
      shakeY: (Math.random() * 2 - 1) * this.shakeAmount,
      brightnessBoost: settings.reducedFlashing ? 1 + this.flashAlpha * 0.2 : 1 + this.flashAlpha * 0.5,
    };
  }

  drawHandOrb(ctx, pos, r, color, charge, rotDir) {
    if (!pos || charge <= 0.03) return;
    const rad = r * (0.45 + 0.55 * charge);
    const g = ctx.createRadialGradient(pos.x, pos.y, 2, pos.x, pos.y, rad * 2.1);
    g.addColorStop(0, `rgba(255, 255, 255, ${0.95 * charge})`);
    g.addColorStop(0.35, `rgba(${color}, ${0.8 * charge})`);
    g.addColorStop(1, `rgba(${color}, 0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, rad * 2.1, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.rotate(this.time * 5 * rotDir + i * 1.05);
      ctx.strokeStyle = `rgba(${color}, ${0.85 * charge})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rad * 0.9, rad * 0.32, 0, 0, Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();
    }
  }

  render(ctx, visualMode, settings = {}) {
    const { width, height } = ctx.canvas;
    const isCinematic = visualMode === 'cinematic';
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (this.flashAlpha > 0.01) {
      ctx.fillStyle = `rgba(${this.preset.blendColor}, ${this.flashAlpha * 0.48})`;
      ctx.fillRect(0, 0, width, height);
    }

    if (this.projectile) {
      renderProjectile(ctx, this.projectile, isCinematic);
    }

    // Stage 1 & 2: Render BOTH hands simultaneously & independently
    if (this.state === 'FORMATION' || this.state === 'INTERACTION' || this.state === 'FUSION') {
      const fade = this.state === 'FUSION' ? 1 - this.fusionProgress * 0.6 : 1;
      this.drawHandOrb(ctx, this.posA, this.radiusA, this.preset.colorA, this.chargeA * fade, 1);
      this.drawHandOrb(ctx, this.posB, this.radiusB, this.preset.colorB, this.chargeB * fade, -1);

      // Extra lightning arcs on Chidori hand
      if (this.preset.abilityB === 'Chidori' && this.posB && this.chargeB > 0.2) {
        for (let i = 0; i < 3 + intensity; i++) {
          const a = this.time * 7 + i * 1.3;
          drawJaggedBolt(
            ctx,
            this.posB.x,
            this.posB.y,
            this.posB.x + Math.cos(a) * this.radiusB * 1.3,
            this.posB.y + Math.sin(a) * this.radiusB * 1.3,
            15,
            this.preset.colorB,
            0.85 * this.chargeB
          );
        }
      }

      // Attraction bridge during INTERACTION
      if (this.state === 'INTERACTION' && this.posA && this.posB) {
        drawJaggedBolt(
          ctx,
          this.posA.x,
          this.posA.y,
          this.posB.x,
          this.posB.y,
          22 * (1 - this.fusionReadiness * 0.4),
          this.preset.blendColor,
          0.45 + this.fusionReadiness * 0.45,
          2.4
        );
      }
    }

    // Stage 3 & 4: Combined energy construct
    if ((this.state === 'FUSION' || this.state === 'COMBINED_CONTROL') && this.centerPos) {
      if (this.presetId === 'chidori-energy-shield') {
        this.shieldHelper.render(ctx, visualMode, settings);
        const cx = this.centerPos.x;
        const cy = this.centerPos.y;
        for (let i = 0; i < 4 + intensity * 2; i++) {
          const a = this.time * 2.8 + (i / (4 + intensity * 2)) * Math.PI * 2;
          const sr = this.shieldHelper.baseRadius * 0.92;
          drawJaggedBolt(
            ctx,
            cx + Math.cos(a) * sr,
            cy + Math.sin(a) * sr,
            cx + Math.cos(a + 0.55) * sr,
            cy + Math.sin(a + 0.55) * sr,
            16,
            '56, 189, 248',
            0.9
          );
        }
      } else {
        const scale = this.state === 'FUSION' ? 0.5 + 0.7 * this.fusionProgress : 1.2;
        const r = ((this.radiusA + this.radiusB) * 0.5) * scale;
        this.drawHandOrb(ctx, this.centerPos, r, this.preset.blendColor, 1, 1.8);

        if (this.presetId === 'rasengan-chidori') {
          for (let i = 0; i < 4 + intensity; i++) {
            const a = this.time * 6 + i * 1.1;
            drawJaggedBolt(
              ctx,
              this.centerPos.x + Math.cos(a) * r * 0.4,
              this.centerPos.y + Math.sin(a) * r * 0.4,
              this.centerPos.x + Math.cos(a + 0.85) * r * 1.45,
              this.centerPos.y + Math.sin(a + 0.85) * r * 1.45,
              18,
              '125, 211, 252',
              0.9
            );
          }
        } else if (this.presetId === 'rasengan-hollow-purple') {
          // Purple energy circulates around the blue Rasengan instead of being
          // flattened into the same generic blended orb.
          for (let i = 0; i < 3; i++) {
            ctx.save();
            ctx.translate(this.centerPos.x, this.centerPos.y);
            ctx.rotate(this.time * (1.8 + i * 0.45) + i * 2.1);
            ctx.strokeStyle = `rgba(${this.preset.colorB}, ${0.78 - i * 0.12})`;
            ctx.lineWidth = 3 - i * 0.45;
            ctx.beginPath();
            ctx.ellipse(0, 0, r * (1.2 + i * 0.16), r * (0.34 + i * 0.06), 0, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        } else if (this.presetId === 'hollow-purple-energy-blast') {
          // The blast keeps a dense purple core while red/blue plasma bands orbit
          // it, giving this preset its own silhouette and release identity.
          const core = ctx.createRadialGradient(this.centerPos.x, this.centerPos.y, 2, this.centerPos.x, this.centerPos.y, r * 1.1);
          core.addColorStop(0, 'rgba(255,255,255,0.95)');
          core.addColorStop(0.25, `rgba(${this.preset.blendColor},0.9)`);
          core.addColorStop(1, `rgba(${this.preset.colorA},0)`);
          ctx.fillStyle = core;
          ctx.beginPath();
          ctx.arc(this.centerPos.x, this.centerPos.y, r * 1.1, 0, Math.PI * 2);
          ctx.fill();
          for (let i = 0; i < 6; i++) {
            const a = this.time * (2.2 + i * 0.08) + i * (Math.PI / 3);
            drawJaggedBolt(
              ctx,
              this.centerPos.x + Math.cos(a) * r * 0.55,
              this.centerPos.y + Math.sin(a) * r * 0.55,
              this.centerPos.x + Math.cos(a + 0.7) * r * 1.45,
              this.centerPos.y + Math.sin(a + 0.7) * r * 1.45,
              12,
              i % 2 ? this.preset.colorB : this.preset.colorA,
              0.8,
              2.2
            );
          }
        }
      }
    }

    for (const p of this.particles) {
      const a = 1 - p.life / p.maxLife;
      ctx.fillStyle = `rgba(${p.color}, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const s of this.shockwaves) {
      ctx.strokeStyle = `rgba(${s.color}, ${Math.max(0, s.alpha)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.restore();
  }
}
