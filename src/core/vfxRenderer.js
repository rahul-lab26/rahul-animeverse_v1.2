// Canvas 2D coordinate mapping & hand skeleton / mode overlay renderer

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

/**
 * Computes object-fit: cover mapping from video dimensions to canvas dimensions.
 */
export function getCoverTransform(videoWidth, videoHeight, canvasWidth, canvasHeight) {
  if (!videoWidth || !videoHeight || !canvasWidth || !canvasHeight) {
    return { scale: 1, drawW: canvasWidth, drawH: canvasHeight, offsetX: 0, offsetY: 0 };
  }
  const scale = Math.max(canvasWidth / videoWidth, canvasHeight / videoHeight);
  const drawW = videoWidth * scale;
  const drawH = videoHeight * scale;
  const offsetX = (canvasWidth - drawW) * 0.5;
  const offsetY = (canvasHeight - drawH) * 0.5;
  return { scale, drawW, drawH, offsetX, offsetY };
}

/**
 * Maps a normalized MediaPipe landmark (0..1) to mirrored Canvas 2D screen coordinates.
 */
export function mapLandmarkToCanvas(lm, transform) {
  const mirroredX = 1 - lm.x;
  return {
    x: transform.offsetX + mirroredX * transform.drawW,
    y: transform.offsetY + lm.y * transform.drawH,
  };
}

export function drawMixedRealityHandHUD(ctx, landmarks, metrics, transform, accentColor = '#38bdf8') {
  if (!landmarks || !metrics) return;

  ctx.save();

  // Skeleton connections
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.48)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (const [a, b] of HAND_CONNECTIONS) {
    const pA = mapLandmarkToCanvas(landmarks[a], transform);
    const pB = mapLandmarkToCanvas(landmarks[b], transform);
    ctx.moveTo(pA.x, pA.y);
    ctx.lineTo(pB.x, pB.y);
  }
  ctx.stroke();

  // Landmark nodes
  for (let i = 0; i < landmarks.length; i++) {
    const pt = mapLandmarkToCanvas(landmarks[i], transform);
    const isTip = i === 4 || i === 8 || i === 12 || i === 16 || i === 20;
    ctx.fillStyle = isTip ? '#a855f7' : '#22d3ee';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, isTip ? 3.5 : 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Palm reticle
  const palm = mapLandmarkToCanvas(metrics.palmCenter, transform);
  const palmPxSize = metrics.palmSize * transform.drawW;
  const reticleR = Math.max(18, palmPxSize * 0.35);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 1.4;
  ctx.setLineDash([6, 5]);
  ctx.beginPath();
  ctx.arc(palm.x, palm.y, reticleR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Corner brackets around palm
  ctx.fillStyle = 'rgba(224, 242, 254, 0.85)';
  ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText(
    `PALM [${Math.round(palm.x)}, ${Math.round(palm.y)}]`,
    palm.x + reticleR + 8,
    palm.y - 4
  );

  ctx.restore();
}

export function drawCinematicOverlay(ctx, width, height, isActive) {
  ctx.save();
  // Dramatic vignette
  const vignette = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    Math.min(width, height) * 0.28,
    width * 0.5,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, isActive ? 'rgba(4, 9, 26, 0.72)' : 'rgba(4, 7, 18, 0.55)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Subtle letterbox bars
  const barH = Math.round(height * 0.065);
  ctx.fillStyle = 'rgba(3, 6, 16, 0.88)';
  ctx.fillRect(0, 0, width, barH);
  ctx.fillRect(0, height - barH, width, barH);
  ctx.restore();
}
