// Chidori — Complete procedural Canvas 2D lightning module
// States: 'idle' | 'charging' | 'forming' | 'active' | 'release' | 'cooldown'

function generateLightningPath(x1, y1, x2, y2, displacement, depth = 4) {
  let points = [
    { x: x1, y: y1 },
    { x: x2, y: y2 },
  ];
  let disp = displacement;
  for (let d = 0; d < depth; d++) {
    const next = [points[0]];
    for (let i = 0; i < points.length - 1; i++) {
      const a = points[i];
      const b = points[i + 1];
      const mx = (a.x + b.x) * 0.5;
      const my = (a.y + b.y) * 0.5;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const offset = (Math.random() - 0.5) * disp;
      next.push({ x: mx + nx * offset, y: my + ny * offset });
      next.push(b);
    }
    points = next;
    disp *= 0.55;
  }
  return points;
}

function drawBolt(ctx, points, lineWidth, alpha, glowColor = 'rgba(56, 189, 248, 0.85)') {
  if (points.length < 2) return;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer electric blue glow
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.strokeStyle = glowColor;
  ctx.globalAlpha = alpha * 0.75;
  ctx.lineWidth = lineWidth * 2.8;
  ctx.stroke();

  // Inner hot white core
  ctx.strokeStyle = '#ffffff';
  ctx.globalAlpha = Math.min(1, alpha * 1.1);
  ctx.lineWidth = Math.max(1, lineWidth);
  ctx.stroke();
  ctx.restore();
}

export class ChidoriEffect {
  constructor() {
    this.state = 'idle'; // idle | charging | forming | active | release | cooldown
    this.time = 0;
    this.stateTimer = 0;
    this.energyLevel = 0; // 0..1
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.smoothedPalm = null;
    this.smoothedRadius = 55;
    this.fingertips = [];
    this.prevFingertips = [];
    this.fingerMotion = 0;
    this.trail = [];
    this.particles = [];
    this.releaseBolts = [];
  }

  reset() {
    this.state = 'idle';
    this.stateTimer = 0;
    this.energyLevel = 0;
    this.flashAlpha = 0;
    this.shakeAmount = 0;
    this.smoothedPalm = null;
    this.fingertips = [];
    this.prevFingertips = [];
    this.trail = [];
    this.particles = [];
    this.releaseBolts = [];
  }

  setState(nextState, options = {}) {
    if (this.state === nextState) return;
    const intensity = Math.max(1, Math.min(5, options.lightningIntensity || 3));
    const reducedFlashing = Boolean(options.reducedFlashing);

    this.state = nextState;
    this.stateTimer = 0;

    if (nextState === 'active') {
      this.flashAlpha = reducedFlashing ? 0.14 : 0.28 + intensity * 0.04;
    } else if (nextState === 'release') {
      this.flashAlpha = reducedFlashing ? 0.22 + intensity * 0.04 : 0.42 + intensity * 0.1;
      this.shakeAmount = reducedFlashing ? intensity * 1.2 : 3 + intensity * 2.5;

      const origin = this.smoothedPalm || { x: 640, y: 360 };
      // Outward lightning burst bolts
      const boltCount = 8 + intensity * 4;
      this.releaseBolts = [];
      for (let i = 0; i < boltCount; i++) {
        const angle = (i / boltCount) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const dist = this.smoothedRadius * (3.0 + intensity * 1.1 + Math.random() * 1.6);
        const endX = origin.x + Math.cos(angle) * dist;
        const endY = origin.y + Math.sin(angle) * dist;
        this.releaseBolts.push({
          points: generateLightningPath(origin.x, origin.y, endX, endY, 34, 4),
          alpha: 1,
        });
      }

      // Electric burst particles
      const sparkCount = 30 + intensity * 18;
      for (let i = 0; i < sparkCount; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = (160 + Math.random() * 340) * (0.8 + intensity * 0.16);
        this.particles.push({
          x: origin.x,
          y: origin.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 0.35 + Math.random() * 0.35,
          size: 1.8 + Math.random() * 2.5,
        });
      }
    } else if (nextState === 'idle') {
      this.energyLevel = 0;
      this.trail = [];
    }
  }

  update(dt, trackingData, settings = {}) {
    this.time += dt;
    this.stateTimer += dt;
    const intensity = Math.max(1, Math.min(5, settings.lightningIntensity || 3));
    const reducedFlashing = Boolean(settings.reducedFlashing);

    const palmPos = trackingData?.palmPos || null;
    const palmSize = trackingData?.palmSize || 80;
    const rawTips = trackingData?.fingertips || [];

    if (palmPos) {
      if (!this.smoothedPalm) {
        this.smoothedPalm = { x: palmPos.x, y: palmPos.y };
      } else {
        const alpha = 1 - Math.exp(-dt * 20);
        this.smoothedPalm.x += (palmPos.x - this.smoothedPalm.x) * alpha;
        this.smoothedPalm.y += (palmPos.y - this.smoothedPalm.y) * alpha;
      }
      const targetR = Math.max(32, Math.min(110, palmSize * 0.65));
      this.smoothedRadius += (targetR - this.smoothedRadius) * (1 - Math.exp(-dt * 14));
    }

    // Measure finger movement velocity so finger motion modulates electrical arcs
    if (rawTips.length === 5) {
      if (this.prevFingertips.length === 5) {
        let motionSum = 0;
        for (let i = 0; i < 5; i++) {
          motionSum += Math.hypot(
            rawTips[i].x - this.prevFingertips[i].x,
            rawTips[i].y - this.prevFingertips[i].y
          );
        }
        const instantMotion = Math.min(1.5, motionSum / (dt * 900 + 1));
        this.fingerMotion += (instantMotion - this.fingerMotion) * (1 - Math.exp(-dt * 10));
      }
      this.fingertips = rawTips;
      this.prevFingertips = rawTips.map((t) => ({ x: t.x, y: t.y }));
    }

    // State machine progression
    if (this.state === 'charging') {
      this.energyLevel = Math.min(0.4, this.energyLevel + dt * 0.9);
      if (this.smoothedPalm && Math.random() < 0.45) {
        this.spawnSpark(this.smoothedPalm.x, this.smoothedPalm.y, this.smoothedRadius * 0.7);
      }
    } else if (this.state === 'forming') {
      this.energyLevel = Math.min(0.78, Math.max(0.4, this.energyLevel + dt * 1.1));
      if (this.smoothedPalm && this.particles.length < 65) {
        for (let i = 0; i < 2; i++) {
          this.spawnSpark(this.smoothedPalm.x, this.smoothedPalm.y, this.smoothedRadius);
        }
      }
    } else if (this.state === 'active') {
      this.energyLevel = 1;
      if (this.smoothedPalm) {
        this.trail.unshift({ x: this.smoothedPalm.x, y: this.smoothedPalm.y });
        if (this.trail.length > 14) this.trail.pop();
        if (this.particles.length < 90 + intensity * 12) {
          for (let i = 0; i < 2 + Math.floor(intensity * 0.7); i++) {
            this.spawnSpark(this.smoothedPalm.x, this.smoothedPalm.y, this.smoothedRadius * 1.15);
          }
        }
      }
      // Subtle dynamic screen illumination during active Chidori
      const targetActiveFlash = reducedFlashing
        ? 0.06
        : 0.1 + intensity * 0.025 + Math.sin(this.time * 24) * 0.025;
      this.flashAlpha += (targetActiveFlash - this.flashAlpha) * (1 - Math.exp(-dt * 12));
    } else if (this.state === 'release') {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
      this.shakeAmount = Math.max(0, this.shakeAmount * Math.exp(-dt * 7));
      for (const b of this.releaseBolts) {
        b.alpha = Math.max(0, b.alpha - dt * 2.1);
      }
      if (this.stateTimer >= 0.45) {
        this.state = 'cooldown';
        this.stateTimer = 0;
      }
    } else if (this.state === 'cooldown') {
      this.energyLevel = Math.max(0, this.energyLevel - dt * 1.6);
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.8);
      if (this.trail.length > 0) this.trail.pop();
      if (this.energyLevel <= 0.01 && this.particles.length === 0) {
        this.setState('idle');
      } else if (this.stateTimer >= 0.9) {
        this.setState('idle');
      }
    }

    // Update electric particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
  }

  spawnSpark(cx, cy, radius) {
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * radius * 0.7;
    const speed = 70 + Math.random() * 190;
    this.particles.push({
      x: cx + Math.cos(angle) * dist,
      y: cy + Math.sin(angle) * dist,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      maxLife: 0.22 + Math.random() * 0.28,
      size: 1.5 + Math.random() * 2.4,
    });
  }

  getScreenEffects(settings = {}) {
    if ((this.state !== 'release' && this.state !== 'active') || this.shakeAmount < 0.15) {
      const boost = this.flashAlpha > 0.02 && !settings.reducedFlashing ? 1 + this.flashAlpha * 0.35 : 1;
      return { shakeX: 0, shakeY: 0, brightnessBoost: boost };
    }
    const shakeX = (Math.random() * 2 - 1) * this.shakeAmount;
    const shakeY = (Math.random() * 2 - 1) * this.shakeAmount;
    const brightnessBoost = settings.reducedFlashing ? 1 + this.flashAlpha * 0.2 : 1 + this.flashAlpha * 0.6;
    return { shakeX, shakeY, brightnessBoost };
  }

  render(ctx, visualMode, settings = {}) {
    if (
      this.state === 'idle' &&
      this.particles.length === 0 &&
      this.flashAlpha <= 0.01
    ) {
      return;
    }

    const { width, height } = ctx.canvas;
    const intensity = Math.max(1, Math.min(5, settings.lightningIntensity || 3));
    const isCinematic = visualMode === 'cinematic';
    const motionBoost = 1 + this.fingerMotion * 0.65;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    // 1. Dynamic blue-white screen illumination
    if (this.flashAlpha > 0.01) {
      const origin = this.smoothedPalm || { x: width * 0.5, y: height * 0.5 };
      const grad = ctx.createRadialGradient(
        origin.x,
        origin.y,
        15,
        origin.x,
        origin.y,
        Math.hypot(width, height) * 0.75
      );
      grad.addColorStop(0, `rgba(224, 242, 254, ${Math.min(0.85, this.flashAlpha)})`);
      grad.addColorStop(0.4, `rgba(56, 189, 248, ${this.flashAlpha * 0.55})`);
      grad.addColorStop(1, `rgba(37, 99, 235, ${this.flashAlpha * 0.15})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Animated lightning trail following hand movement
    if (this.trail.length > 2 && (this.state === 'active' || this.state === 'cooldown')) {
      for (let i = 1; i < this.trail.length; i++) {
        const a = this.trail[i - 1];
        const b = this.trail[i];
        const falloff = (1 - i / this.trail.length) * this.energyLevel;
        if (Math.random() < 0.7) {
          const pts = generateLightningPath(a.x, a.y, b.x, b.y, 14, 3);
          drawBolt(ctx, pts, 1.4, falloff * 0.7, 'rgba(96, 165, 250, 0.85)');
        }
      }
    }

    // 3. Palm core glow & fingertip energy nodes
    if (this.smoothedPalm && this.energyLevel > 0.02) {
      const { x, y } = this.smoothedPalm;
      const r = this.smoothedRadius * (0.55 + this.energyLevel * 0.65);

      const palmGlow = ctx.createRadialGradient(x, y, 2, x, y, r * (isCinematic ? 2.1 : 1.7));
      palmGlow.addColorStop(0, `rgba(255, 255, 255, ${0.95 * this.energyLevel})`);
      palmGlow.addColorStop(0.3, `rgba(125, 211, 252, ${0.75 * this.energyLevel})`);
      palmGlow.addColorStop(0.65, `rgba(59, 130, 246, ${0.35 * this.energyLevel})`);
      palmGlow.addColorStop(1, 'rgba(37, 99, 235, 0)');
      ctx.fillStyle = palmGlow;
      ctx.beginPath();
      ctx.arc(x, y, r * 2.1, 0, Math.PI * 2);
      ctx.fill();

      // Fingertip electric nodes & arcs between palm and fingertips
      if (this.fingertips.length === 5 && this.energyLevel > 0.25) {
        const arcCountPerTip = this.state === 'active' ? 1 + Math.floor(intensity * 0.5) : 1;
        for (let i = 0; i < this.fingertips.length; i++) {
          const tip = this.fingertips[i];
          const tipGlow = ctx.createRadialGradient(tip.x, tip.y, 1, tip.x, tip.y, 22 * this.energyLevel);
          tipGlow.addColorStop(0, `rgba(255, 255, 255, ${0.9 * this.energyLevel})`);
          tipGlow.addColorStop(0.5, `rgba(56, 189, 248, ${0.55 * this.energyLevel})`);
          tipGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = tipGlow;
          ctx.beginPath();
          ctx.arc(tip.x, tip.y, 22 * this.energyLevel, 0, Math.PI * 2);
          ctx.fill();

          if (this.state === 'forming' || this.state === 'active') {
            for (let a = 0; a < arcCountPerTip; a++) {
              const pts = generateLightningPath(
                x,
                y,
                tip.x,
                tip.y,
                16 * motionBoost,
                3
              );
              drawBolt(ctx, pts, 1.3 + intensity * 0.25, this.energyLevel * 0.9);
            }
            // Cross-arcs between adjacent fingertips
            if (this.state === 'active' && i < 4 && Math.random() < 0.65) {
              const nextTip = this.fingertips[i + 1];
              const crossPts = generateLightningPath(
                tip.x,
                tip.y,
                nextTip.x,
                nextTip.y,
                14 * motionBoost,
                3
              );
              drawBolt(ctx, crossPts, 1.1, this.energyLevel * 0.85);
            }
          }
        }
      }

      // Surrounding radial electrical arcs around the hand
      const surroundArcs =
        this.state === 'charging'
          ? 2
          : this.state === 'forming'
          ? 4 + intensity
          : (5 + intensity * 2) * (isCinematic ? 1.2 : 1);

      for (let i = 0; i < surroundArcs; i++) {
        const a1 = Math.random() * Math.PI * 2;
        const a2 = a1 + (Math.random() - 0.5) * 1.4;
        const r1 = this.smoothedRadius * (0.35 + Math.random() * 0.4);
        const r2 = this.smoothedRadius * (1.05 + Math.random() * 0.85 * motionBoost);
        const pts = generateLightningPath(
          x + Math.cos(a1) * r1,
          y + Math.sin(a1) * r1,
          x + Math.cos(a2) * r2,
          y + Math.sin(a2) * r2,
          18 * motionBoost,
          3
        );
        drawBolt(
          ctx,
          pts,
          1.2 + intensity * 0.28,
          this.energyLevel * 0.92,
          i % 2 === 0 ? 'rgba(56, 189, 248, 0.9)' : 'rgba(96, 165, 250, 0.9)'
        );
      }
    }

    // 4. Release burst bolts
    for (const b of this.releaseBolts) {
      if (b.alpha > 0.02) {
        drawBolt(ctx, b.points, 2.2 + intensity * 0.35, b.alpha, 'rgba(125, 211, 252, 0.95)');
      }
    }

    // 5. Glowing electric particles
    for (const p of this.particles) {
      const progress = p.life / p.maxLife;
      const alpha = (1 - progress) * 0.95;
      ctx.fillStyle = `rgba(186, 230, 253, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * (1 - progress * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export const chidoriPower = {
  id: 'chidori',
  name: 'Chidori',
  subtitle: 'One Thousand Birds',
  anime: 'Naruto',
  description:
    'Crackling electric blue and white lightning anchored to your palm and fingertips with dynamic arcs and burst release.',
  accentColor: '#60a5fa',
  secondaryColor: '#38bdf8',
  status: 'ready',
  gestures: [
    {
      id: 'pointing',
      title: 'Step 1 · Electric Spark',
      instruction: 'Point your Index Finger to begin electrical charging.',
      holdMs: 500,
      targetState: 'charging',
    },
    {
      id: 'closed_fist',
      title: 'Step 2 · Concentrate Lightning',
      instruction: 'Close your Fist to concentrate lightning around your hand.',
      holdMs: 500,
      targetState: 'active',
    },
    {
      id: 'open_palm_forward',
      title: 'Step 3 · Forward Burst',
      instruction: 'Chidori active! Push an Open Palm forward to release an electrical burst.',
      holdMs: 380,
      targetState: 'release',
      isDeactivation: true,
    },
  ],
  createEffect: () => new ChidoriEffect(),
};
