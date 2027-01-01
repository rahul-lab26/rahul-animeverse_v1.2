// Shared projectile, trail, and shockwave utilities for throwable abilities & Combo Mode

export function createProjectile({
  x,
  y,
  vx,
  vy,
  radius = 44,
  colorPrimary = '56, 189, 248',
  colorSecondary = '255, 255, 255',
  maxDistance = 680,
  intensity = 3,
  type = 'rasengan',
}) {
  const speed = Math.hypot(vx, vy);
  const normVx = speed > 40 ? vx : 0;
  const normVy = speed > 40 ? vy : -520;
  const finalSpeed = Math.max(480, Math.min(1100, speed > 40 ? speed * 1.45 : 620)) * (0.85 + intensity * 0.12);
  const dirX = normVx / (Math.hypot(normVx, normVy) || 1);
  const dirY = normVy / (Math.hypot(normVx, normVy) || 1);

  return {
    type,
    x,
    y,
    vx: dirX * finalSpeed,
    vy: dirY * finalSpeed,
    radius,
    colorPrimary,
    colorSecondary,
    intensity,
    traveled: 0,
    maxDistance: maxDistance * (0.85 + intensity * 0.12),
    time: 0,
    trail: [],
    alive: true,
    impacted: false,
  };
}

export function updateProjectile(proj, dt, canvasWidth, canvasHeight) {
  if (!proj.alive) return false;
  proj.time += dt;
  proj.trail.unshift({ x: proj.x, y: proj.y, r: proj.radius });
  if (proj.trail.length > 22) proj.trail.pop();

  const stepX = proj.vx * dt;
  const stepY = proj.vy * dt;
  proj.x += stepX;
  proj.y += stepY;
  proj.traveled += Math.hypot(stepX, stepY);

  const outOfBounds =
    proj.x < -proj.radius ||
    proj.x > canvasWidth + proj.radius ||
    proj.y < -proj.radius ||
    proj.y > canvasHeight + proj.radius;

  if (proj.traveled >= proj.maxDistance || outOfBounds) {
    proj.alive = false;
    proj.impacted = true;
    return true; // triggered impact
  }
  return false;
}

export function renderProjectile(ctx, proj, isCinematic = false) {
  if (!proj.alive) return;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  // Motion-blur energy trail
  for (let i = 1; i < proj.trail.length; i++) {
    const prev = proj.trail[i - 1];
    const curr = proj.trail[i];
    const falloff = 1 - i / proj.trail.length;
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(curr.x, curr.y);
    ctx.strokeStyle = `rgba(${proj.colorPrimary}, ${falloff * (isCinematic ? 0.6 : 0.42)})`;
    ctx.lineWidth = curr.r * 1.15 * falloff;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  // Outer glow
  const outerR = proj.radius * (2.2 + proj.intensity * 0.22);
  const grad = ctx.createRadialGradient(proj.x, proj.y, proj.radius * 0.1, proj.x, proj.y, outerR);
  grad.addColorStop(0, `rgba(${proj.colorSecondary}, 0.98)`);
  grad.addColorStop(0.35, `rgba(${proj.colorPrimary}, 0.85)`);
  grad.addColorStop(1, `rgba(${proj.colorPrimary}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(proj.x, proj.y, outerR, 0, Math.PI * 2);
  ctx.fill();

  // Rotating core rings
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.translate(proj.x, proj.y);
    ctx.rotate(proj.time * (9 + i * 2.5) + i * 0.8);
    ctx.strokeStyle = `rgba(${proj.colorSecondary}, 0.85)`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(0, 0, proj.radius * 0.95, proj.radius * 0.35, 0, 0, Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  ctx.restore();
}
