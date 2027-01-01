// Domain Expansion — 5-Stage Cinematic Environment Transformation
// Stages: 'idle' | 'activation' | 'expansion' | 'complete' | 'sustained' | 'dismissal'

export class DomainExpansionEffect {
  constructor() {
    this.state = 'idle';
    this.time = 0;
    this.stateTimer = 0;
    this.expansion = 0;
    this.smoothedPos = null;
    this.particles = [];
    this.pulseTimer = 0;
  }

  reset() {
    this.state = 'idle';
    this.stateTimer = 0;
    this.expansion = 0;
    this.particles = [];
    this.smoothedPos = null;
  }

  setState(nextState) {
    if (this.state === nextState) return;
    this.state = nextState;
    this.stateTimer = 0;
    if (nextState === 'idle') {
      this.expansion = 0;
      this.particles = [];
    }
  }

  update(dt, trackingData, settings = {}) {
    this.time += dt;
    this.stateTimer += dt;
    this.pulseTimer += dt;
    const palmPos = trackingData?.palmPos || null;
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));

    if (palmPos) {
      this.smoothedPos = this.smoothedPos
        ? {
            x: this.smoothedPos.x + (palmPos.x - this.smoothedPos.x) * (1 - Math.exp(-dt * 12)),
            y: this.smoothedPos.y + (palmPos.y - this.smoothedPos.y) * (1 - Math.exp(-dt * 12)),
          }
        : { ...palmPos };
    }

    if (this.state === 'activation') {
      this.expansion = Math.min(0.28, this.expansion + dt * 0.65);
    } else if (this.state === 'expansion') {
      this.expansion = Math.min(0.72, Math.max(0.28, this.expansion + dt * 0.9));
    } else if (this.state === 'complete' || this.state === 'sustained') {
      this.expansion = Math.min(1, this.expansion + dt * 1.4);
      if (this.state === 'complete' && this.expansion >= 0.98) {
        this.state = 'sustained';
      }
      if (this.particles.length < 60 + intensity * 18) {
        this.particles.push({
          x: Math.random() * 1600,
          y: 820 + Math.random() * 60,
          vy: -(45 + Math.random() * 115),
          vx: (Math.random() - 0.5) * 35,
          life: 0,
          maxLife: 1.5 + Math.random() * 1.2,
          size: 1.8 + Math.random() * 3.2,
        });
      }
    } else if (this.state === 'dismissal') {
      this.expansion = Math.max(0, this.expansion - dt * 1.55);
      if (this.expansion <= 0.01) this.setState('idle');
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
  }

  getScreenEffects() {
    return { shakeX: 0, shakeY: 0, brightnessBoost: 1 };
  }

  render(ctx, visualMode, settings = {}) {
    if (this.state === 'idle' && this.expansion <= 0.01) return;

    const { width, height } = ctx.canvas;
    const origin = this.smoothedPos || { x: width * 0.5, y: height * 0.5 };
    const maxR = Math.hypot(width, height) * 0.95;
    const barrierR = maxR * this.expansion;
    const intensity = Math.max(1, Math.min(5, settings.globalIntensity || 3));
    const isCinematic = visualMode === 'cinematic';

    ctx.save();

    // Supernatural environment overlay (keeps live webcam visible underneath)
    const bgGrad = ctx.createRadialGradient(origin.x, origin.y, 10, origin.x, origin.y, Math.max(20, barrierR));
    bgGrad.addColorStop(0, `rgba(76, 29, 149, ${0.22 * this.expansion})`);
    bgGrad.addColorStop(0.65, `rgba(12, 8, 36, ${0.56 * this.expansion * (isCinematic ? 1.2 : 1)})`);
    bgGrad.addColorStop(0.95, `rgba(139, 92, 246, ${0.46 * this.expansion})`);
    bgGrad.addColorStop(1, 'rgba(139, 92, 246, 0)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'lighter';

    // Layered rotating geometric domain structures
    const layers = 1 + Math.floor(intensity * 0.6);
    for (let l = 0; l < layers; l++) {
      const sigilR = (65 + l * 55) + this.expansion * (95 + l * 35);
      ctx.save();
      ctx.translate(origin.x, origin.y);
      ctx.rotate(this.time * (l % 2 === 0 ? 0.45 : -0.35));
      ctx.strokeStyle = `rgba(167, 139, 250, ${(0.68 - l * 0.12) * this.expansion})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, sigilR, 0, Math.PI * 2);
      ctx.stroke();

      for (let t = 0; t < 2; t++) {
        ctx.rotate(Math.PI / 3);
        ctx.beginPath();
        for (let i = 0; i <= 3; i++) {
          const a = (i * Math.PI * 2) / 3;
          const px = Math.cos(a) * sigilR * 0.86;
          const py = Math.sin(a) * sigilR * 0.86;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const p of this.particles) {
      const a = Math.sin((p.life / p.maxLife) * Math.PI) * this.expansion;
      ctx.fillStyle = `rgba(196, 181, 253, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x % width, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

export const domainExpansionPower = {
  id: 'domain-expansion',
  name: 'Domain Expansion',
  subtitle: 'Innate Barrier',
  anime: 'Jujutsu Kaisen',
  description:
    'Raise both open hands, bring them together to charge, spread outward to expand the domain, and close both fists to dismiss.',
  accentColor: '#8b5cf6',
  secondaryColor: '#312e81',
  status: 'ready',
  gestures: [
    {
      id: 'both_hands_open_raised',
      title: 'Stage 1 · Activation',
      instruction: 'Raise both Open Hands to begin domain formation.',
      holdMs: 500,
      targetState: 'activation',
    },
    {
      id: 'hands_together',
      title: 'Stage 2 · Expansion',
      instruction: 'Bring both hands together to charge the domain boundary.',
      holdMs: 450,
      targetState: 'expansion',
    },
    {
      id: 'hands_apart',
      title: 'Stage 3 · Complete Domain',
      instruction: 'Spread both hands outward and hold to unleash the full Domain!',
      holdMs: 500,
      targetState: 'complete',
    },
    {
      id: 'both_hands_closed',
      title: 'Stage 4 · Dismissal',
      instruction: 'Domain sustained! Close both Fists to collapse the domain.',
      holdMs: 450,
      targetState: 'dismissal',
      isDeactivation: true,
    },
  ],
  createEffect: () => new DomainExpansionEffect(),
};
