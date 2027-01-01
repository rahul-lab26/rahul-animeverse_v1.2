// Energy Shield — Doctor Strange-Inspired Two-Hand Orange-Gold Magical Constructs
// States: 'idle' | 'forming' | 'active' | 'dismissing'

export class EnergyShieldEffect {
  constructor() {
    this.state = 'idle';
    this.time = 0;
    this.deploy = 0; // 0..1
    this.hand1 = null;
    this.hand2 = null;
    this.angle = 0;
    this.tilt = 0;
    this.baseRadius = 92;
    this.pulseTimer = 0;
    this.sparks = [];
    this.pulses = [];
  }

  reset() {
    this.state = 'idle';
    this.deploy = 0;
    this.hand1 = null;
    this.hand2 = null;
    this.sparks = [];
    this.pulses = [];
  }

  setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    if (nextState === 'idle') {
      this.deploy = 0;
      this.sparks = [];
      this.pulses = [];
    }
  }

  update(dt, trackingData, settings = {}) {
    this.time += dt;
    this.pulseTimer += dt;
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));

    if (trackingData?.palmPos) {
      const p1 = trackingData.palmPos;
      this.hand1 = this.hand1
        ? {
            x: this.hand1.x + (p1.x - this.hand1.x) * (1 - Math.exp(-dt * 18)),
            y: this.hand1.y + (p1.y - this.hand1.y) * (1 - Math.exp(-dt * 18)),
          }
        : { ...p1 };
    }

    if (trackingData?.secondaryPalmPos) {
      const p2 = trackingData.secondaryPalmPos;
      this.hand2 = this.hand2
        ? {
            x: this.hand2.x + (p2.x - this.hand2.x) * (1 - Math.exp(-dt * 18)),
            y: this.hand2.y + (p2.y - this.hand2.y) * (1 - Math.exp(-dt * 18)),
          }
        : { ...p2 };
    } else if (!trackingData?.secondaryPalmPos && this.hand1) {
      this.hand2 = null;
    }

    if (typeof trackingData?.handAngle === 'number') {
      this.angle += (trackingData.handAngle - this.angle) * (1 - Math.exp(-dt * 12));
    }
    if (typeof trackingData?.handTilt === 'number') {
      this.tilt += (trackingData.handTilt - this.tilt) * (1 - Math.exp(-dt * 12));
    }

    const palmSize = trackingData?.palmSize || 80;
    this.baseRadius = Math.max(68, Math.min(180, palmSize * (1.1 + intensity * 0.1)));

    if (this.state === 'forming') {
      this.deploy = Math.min(0.65, this.deploy + dt * 1.5);
    } else if (this.state === 'active') {
      this.deploy = Math.min(1, this.deploy + dt * 2.2);
      if (this.pulseTimer > 1.15 - intensity * 0.12 && this.hand1) {
        this.pulseTimer = 0;
        const center =
          this.hand2
            ? { x: (this.hand1.x + this.hand2.x) * 0.5, y: (this.hand1.y + this.hand2.y) * 0.5 }
            : this.hand1;
        this.pulses.push({ x: center.x, y: center.y, r: this.baseRadius * 0.4, maxR: this.baseRadius * 2.1, alpha: 0.75 });
      }

      if (this.hand1 && this.sparks.length < 30 + intensity * 14) {
        const a = Math.random() * Math.PI * 2;
        const r = this.baseRadius * (0.7 + Math.random() * 0.45);
        this.sparks.push({
          x: this.hand1.x + Math.cos(a) * r,
          y: this.hand1.y + Math.sin(a) * r,
          vx: (Math.random() - 0.5) * 70,
          vy: (Math.random() - 0.5) * 70 - 20,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.25,
          size: 1.5 + Math.random() * 2,
        });
      }
    } else if (this.state === 'dismissing') {
      this.deploy = Math.max(0, this.deploy - dt * 2.1);
      if (this.deploy <= 0.01) this.setState('idle');
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }

    for (let i = this.pulses.length - 1; i >= 0; i--) {
      const p = this.pulses[i];
      p.r += (p.maxR - p.r) * (1 - Math.exp(-dt * 5.5));
      p.alpha -= dt * 1.1;
      if (p.alpha <= 0) this.pulses.splice(i, 1);
    }
  }

  getScreenEffects() {
    return { shakeX: 0, shakeY: 0, brightnessBoost: 1 };
  }

  drawMandala(ctx, cx, cy, r, intensity, rotOffset = 0, extraAngle = 0) {
    ctx.save();
    ctx.translate(cx, cy);
    // Tilt plane to match hand orientation
    const tiltScale = Math.max(0.45, Math.cos(this.tilt * 0.85));
    ctx.scale(1, tiltScale);
    ctx.rotate(this.angle * 0.65 + extraAngle);

    // Outer ambient orange-gold glow
    const glow = ctx.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.25);
    glow.addColorStop(0, `rgba(251, 146, 60, ${0.14 * this.deploy})`);
    glow.addColorStop(0.7, `rgba(245, 158, 11, ${0.32 * this.deploy})`);
    glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.25, 0, Math.PI * 2);
    ctx.fill();

    // Outer glowing circumference
    ctx.strokeStyle = `rgba(254, 243, 199, ${0.92 * this.deploy})`;
    ctx.lineWidth = 2.4 + intensity * 0.35;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.stroke();

    // Segmented rotating energy ring
    ctx.save();
    ctx.rotate(this.time * 1.3 + rotOffset);
    ctx.strokeStyle = `rgba(251, 146, 60, ${0.88 * this.deploy})`;
    ctx.lineWidth = 2.2;
    ctx.setLineDash([16, 10]);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Inscribed counter-rotating squares (mandala octagram)
    const squareCount = intensity >= 3 ? 2 : 1;
    for (let s = 0; s < squareCount; s++) {
      ctx.save();
      ctx.rotate(this.time * (s % 2 === 0 ? 0.9 : -0.9) + (s * Math.PI) / 4);
      const side = r * 0.62 * Math.SQRT2;
      ctx.strokeStyle = `rgba(245, 158, 11, ${0.78 * this.deploy})`;
      ctx.lineWidth = 1.7;
      ctx.strokeRect(-side * 0.5, -side * 0.5, side, side);
      ctx.restore();
    }

    // Radial spokes & runic ticks
    const spokeCount = 6 + intensity * 2;
    ctx.save();
    ctx.rotate(-this.time * 0.7);
    ctx.strokeStyle = `rgba(253, 224, 71, ${0.65 * this.deploy})`;
    ctx.lineWidth = 1.3;
    for (let i = 0; i < spokeCount; i++) {
      const a = (i / spokeCount) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35);
      ctx.lineTo(Math.cos(a) * r * 0.96, Math.sin(a) * r * 0.96);
      ctx.stroke();
    }
    ctx.restore();

    // Inner concentric ring
    ctx.strokeStyle = `rgba(254, 243, 199, ${0.85 * this.deploy})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.36, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  render(ctx, visualMode, settings = {}) {
    if (this.state === 'idle' && this.deploy <= 0.01) return;
    if (!this.hand1) return;

    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));
    const scaleMult = (0.4 + 0.6 * this.deploy) * (visualMode === 'cinematic' ? 1.15 : 1);

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    if (this.hand2) {
      const dist = Math.hypot(this.hand2.x - this.hand1.x, this.hand2.y - this.hand1.y);
      const mergeThreshold = this.baseRadius * 2.1;

      if (dist < mergeThreshold) {
        // Combined large two-hand barrier
        const cx = (this.hand1.x + this.hand2.x) * 0.5;
        const cy = (this.hand1.y + this.hand2.y) * 0.5;
        const combinedR = (this.baseRadius * 1.45 + dist * 0.25) * scaleMult;
        this.drawMandala(ctx, cx, cy, combinedR, intensity, 0);
      } else {
        // Dual independent shields + expanding energy bridge
        const expandedR = Math.min(this.baseRadius * 1.5, this.baseRadius * 0.85 + dist * 0.14) * scaleMult;
        this.drawMandala(ctx, this.hand1.x, this.hand1.y, expandedR, intensity, 0);
        this.drawMandala(ctx, this.hand2.x, this.hand2.y, expandedR, intensity, 1.2);
      }
    } else {
      this.drawMandala(ctx, this.hand1.x, this.hand1.y, this.baseRadius * scaleMult, intensity, 0);
    }

    for (const p of this.pulses) {
      ctx.strokeStyle = `rgba(251, 191, 36, ${Math.max(0, p.alpha)})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (const s of this.sparks) {
      const a = 1 - s.life / s.maxLife;
      ctx.fillStyle = `rgba(253, 224, 71, ${a})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export const energyShieldPower = {
  id: 'energy-shield',
  name: 'Energy Shield',
  subtitle: 'Mystic Mandala Aegis',
  anime: 'Mystic Arts',
  description:
    'Conjure two orange-gold rotating mandala shields with both palms. Move hands together to merge, apart to expand, and tilt to orient.',
  accentColor: '#f59e0b',
  secondaryColor: '#ea580c',
  status: 'ready',
  gestures: [
    {
      id: 'both_palms_forward',
      title: 'Step 1 · Conjure Dual Shields',
      instruction: 'Raise both Open Palms forward to form concentric orange-gold shields.',
      holdMs: 500,
      targetState: 'active',
    },
    {
      id: 'hands_lowered',
      title: 'Step 2 · Dismiss Barrier',
      instruction: 'Move hands closer/apart or tilt to shape the shield. Lower both hands to dismiss.',
      holdMs: 450,
      targetState: 'dismissing',
      isDeactivation: true,
    },
  ],
  createEffect: () => new EnergyShieldEffect(),
};
