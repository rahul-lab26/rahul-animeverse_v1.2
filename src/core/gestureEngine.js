// Pure geometric single-hand & two-hand gesture recognition from MediaPipe 21-point landmarks

const LM = {
  WRIST: 0,
  THUMB_CMC: 1,
  THUMB_MCP: 2,
  THUMB_IP: 3,
  THUMB_TIP: 4,
  INDEX_MCP: 5,
  INDEX_PIP: 6,
  INDEX_DIP: 7,
  INDEX_TIP: 8,
  MIDDLE_MCP: 9,
  MIDDLE_PIP: 10,
  MIDDLE_DIP: 11,
  MIDDLE_TIP: 12,
  RING_MCP: 13,
  RING_PIP: 14,
  RING_DIP: 15,
  RING_TIP: 16,
  PINKY_MCP: 17,
  PINKY_PIP: 18,
  PINKY_DIP: 19,
  PINKY_TIP: 20,
};

export function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Computes palm center, scale-invariant palm size, fingertips, rotation angle, and tilt.
 */
export function getPalmMetrics(landmarks) {
  if (!landmarks || landmarks.length < 21) return null;

  const anchorIndices = [LM.WRIST, LM.INDEX_MCP, LM.MIDDLE_MCP, LM.RING_MCP, LM.PINKY_MCP];
  let cx = 0;
  let cy = 0;
  let cz = 0;
  for (const idx of anchorIndices) {
    cx += landmarks[idx].x;
    cy += landmarks[idx].y;
    cz += landmarks[idx].z || 0;
  }
  const n = anchorIndices.length;
  const palmCenter = { x: cx / n, y: cy / n, z: cz / n };
  const palmSize = Math.max(dist2D(landmarks[LM.WRIST], landmarks[LM.MIDDLE_MCP]), 0.04);

  // Hand roll angle (wrist -> middle MCP) and tilt (index MCP vs pinky MCP depth/y)
  const dx = landmarks[LM.MIDDLE_MCP].x - landmarks[LM.WRIST].x;
  const dy = landmarks[LM.MIDDLE_MCP].y - landmarks[LM.WRIST].y;
  const handAngle = Math.atan2(dy, dx) + Math.PI / 2;

  const knuckleWidth = Math.max(0.01, dist2D(landmarks[LM.INDEX_MCP], landmarks[LM.PINKY_MCP]));
  const handTilt = Math.max(-0.7, Math.min(0.7, (landmarks[LM.INDEX_MCP].z - landmarks[LM.PINKY_MCP].z) / knuckleWidth));

  return {
    palmCenter,
    palmSize,
    handAngle,
    handTilt,
    wrist: landmarks[LM.WRIST],
    thumbTip: landmarks[LM.THUMB_TIP],
    indexTip: landmarks[LM.INDEX_TIP],
    fingertips: [
      landmarks[LM.THUMB_TIP],
      landmarks[LM.INDEX_TIP],
      landmarks[LM.MIDDLE_TIP],
      landmarks[LM.RING_TIP],
      landmarks[LM.PINKY_TIP],
    ],
  };
}

function isFingerExtended(landmarks, mcpIdx, pipIdx, tipIdx, palmSize) {
  const wrist = landmarks[LM.WRIST];
  const tipToWrist = dist2D(landmarks[tipIdx], wrist);
  const pipToWrist = dist2D(landmarks[pipIdx], wrist);
  const tipToMcp = dist2D(landmarks[tipIdx], landmarks[mcpIdx]);
  return tipToWrist > pipToWrist * 1.1 && tipToMcp > palmSize * 0.48;
}

function isFingerCurled(landmarks, mcpIdx, pipIdx, tipIdx, palmCenter, palmSize) {
  const wrist = landmarks[LM.WRIST];
  const tipToWrist = dist2D(landmarks[tipIdx], wrist);
  const pipToWrist = dist2D(landmarks[pipIdx], wrist);
  const tipToPalm = dist2D(landmarks[tipIdx], palmCenter);
  return tipToWrist < pipToWrist * 1.08 || tipToPalm < palmSize * 0.72;
}

export function detectOpenPalm(landmarks, metrics) {
  const { palmSize } = metrics;
  const indexExt = isFingerExtended(landmarks, LM.INDEX_MCP, LM.INDEX_PIP, LM.INDEX_TIP, palmSize);
  const middleExt = isFingerExtended(landmarks, LM.MIDDLE_MCP, LM.MIDDLE_PIP, LM.MIDDLE_TIP, palmSize);
  const ringExt = isFingerExtended(landmarks, LM.RING_MCP, LM.RING_PIP, LM.RING_TIP, palmSize);
  const pinkyExt = isFingerExtended(landmarks, LM.PINKY_MCP, LM.PINKY_PIP, LM.PINKY_TIP, palmSize);
  const thumbExt = dist2D(landmarks[LM.THUMB_TIP], landmarks[LM.PINKY_MCP]) / palmSize > 0.78;
  const count = [indexExt, middleExt, ringExt, pinkyExt, thumbExt].filter(Boolean).length;
  return { matched: count === 5, confidence: count / 5 };
}

export function detectThumbIndexPinch(landmarks, metrics) {
  const { palmSize, thumbTip, indexTip } = metrics;
  const ratio = dist2D(thumbTip, indexTip) / palmSize;
  return {
    matched: ratio < 0.42,
    confidence: Math.max(0, Math.min(1, 1 - (ratio - 0.15) / 0.45)),
    pinchPoint: { x: (thumbTip.x + indexTip.x) * 0.5, y: (thumbTip.y + indexTip.y) * 0.5 },
  };
}

export function detectClosedFist(landmarks, metrics) {
  const { palmCenter, palmSize } = metrics;
  const i = isFingerCurled(landmarks, LM.INDEX_MCP, LM.INDEX_PIP, LM.INDEX_TIP, palmCenter, palmSize);
  const m = isFingerCurled(landmarks, LM.MIDDLE_MCP, LM.MIDDLE_PIP, LM.MIDDLE_TIP, palmCenter, palmSize);
  const r = isFingerCurled(landmarks, LM.RING_MCP, LM.RING_PIP, LM.RING_TIP, palmCenter, palmSize);
  const p = isFingerCurled(landmarks, LM.PINKY_MCP, LM.PINKY_PIP, LM.PINKY_TIP, palmCenter, palmSize);
  const count = [i, m, r, p].filter(Boolean).length;
  return { matched: count === 4, confidence: count / 4 };
}

export function detectTwoFingerSeal(landmarks, metrics) {
  const { palmCenter, palmSize } = metrics;
  const i = isFingerExtended(landmarks, LM.INDEX_MCP, LM.INDEX_PIP, LM.INDEX_TIP, palmSize);
  const m = isFingerExtended(landmarks, LM.MIDDLE_MCP, LM.MIDDLE_PIP, LM.MIDDLE_TIP, palmSize);
  const r = isFingerCurled(landmarks, LM.RING_MCP, LM.RING_PIP, LM.RING_TIP, palmCenter, palmSize);
  const p = isFingerCurled(landmarks, LM.PINKY_MCP, LM.PINKY_PIP, LM.PINKY_TIP, palmCenter, palmSize);
  const score = [i, m, r, p].filter(Boolean).length;
  return { matched: score === 4, confidence: score / 4 };
}

export function detectPointing(landmarks, metrics) {
  const { palmCenter, palmSize } = metrics;
  const i = isFingerExtended(landmarks, LM.INDEX_MCP, LM.INDEX_PIP, LM.INDEX_TIP, palmSize);
  const m = isFingerCurled(landmarks, LM.MIDDLE_MCP, LM.MIDDLE_PIP, LM.MIDDLE_TIP, palmCenter, palmSize);
  const r = isFingerCurled(landmarks, LM.RING_MCP, LM.RING_PIP, LM.RING_TIP, palmCenter, palmSize);
  const p = isFingerCurled(landmarks, LM.PINKY_MCP, LM.PINKY_PIP, LM.PINKY_TIP, palmCenter, palmSize);
  const score = [i, m, r, p].filter(Boolean).length;
  return { matched: score === 4, confidence: score / 4 };
}

function getUserSide(handednessEntry) {
  const raw = handednessEntry?.[0]?.categoryName?.toLowerCase() || '';
  if (raw === 'left') return 'right';
  if (raw === 'right') return 'left';
  return raw;
}

function findHandBySide(allLandmarks, handednesses, side) {
  if (!allLandmarks?.length) return null;
  if (!handednesses?.length) return allLandmarks[0];
  for (let i = 0; i < allLandmarks.length; i++) {
    if (getUserSide(handednesses[i]) === side) return allLandmarks[i];
  }
  return null;
}

export const GESTURE_DETECTORS = {
  open_palm: detectOpenPalm,
  thumb_index_pinch: detectThumbIndexPinch,
  closed_fist: detectClosedFist,
  two_finger_seal: detectTwoFingerSeal,
  pointing: detectPointing,
};

export const GESTURE_CATALOG = [
  { id: 'open_palm', label: 'Open Palm', description: 'Spread all five fingers toward the camera' },
  { id: 'thumb_index_pinch', label: 'Thumb-Index Pinch', description: 'Pinch thumb and index fingertips together' },
  { id: 'pointing', label: 'Index Point', description: 'Extend index finger with other fingers curled' },
  { id: 'two_finger_seal', label: 'Two-Finger Seal', description: 'Extend index and middle fingers together' },
  { id: 'closed_fist', label: 'Closed Fist', description: 'Curl all fingers into a closed fist' },
  { id: 'left_open_palm', label: 'Left Open Palm', description: 'Show an open left hand' },
  { id: 'right_open_palm', label: 'Right Open Palm', description: 'Show an open right hand' },
  { id: 'hands_together', label: 'Hands Together', description: 'Bring both hands close together' },
  { id: 'hands_apart', label: 'Hands Apart', description: 'Pull both hands wide apart' },
  { id: 'both_palms_forward', label: 'Both Palms Forward', description: 'Raise both open palms facing forward' },
  { id: 'both_hands_push', label: 'Forward Push', description: 'Push open hands forward toward camera' },
  { id: 'hands_lowered', label: 'Lower Both Hands', description: 'Lower both hands toward the bottom of frame' },
];

export function selectPreferredHand(landmarksList, handednesses, preference = 'any') {
  if (!landmarksList || landmarksList.length === 0) {
    return { primary: null, secondary: null, index: -1 };
  }
  if (preference === 'any' || !handednesses || handednesses.length === 0) {
    return { primary: landmarksList[0], secondary: landmarksList[1] || null, index: 0 };
  }
  const target = preference.toLowerCase();
  let chosenIdx = 0;
  for (let i = 0; i < handednesses.length; i++) {
    if (getUserSide(handednesses[i]) === target) {
      chosenIdx = i;
      break;
    }
  }
  const secondaryIdx = landmarksList.length > 1 ? (chosenIdx === 0 ? 1 : 0) : -1;
  return {
    primary: landmarksList[chosenIdx],
    secondary: secondaryIdx >= 0 ? landmarksList[secondaryIdx] : null,
    index: chosenIdx,
  };
}

/**
 * Evaluates single-hand, handedness-specific, two-hand, or motion gestures.
 */
export function evaluateGesture(gestureId, landmarks, context = {}) {
  const metrics = getPalmMetrics(landmarks);
  if (!metrics) {
    return { matched: false, confidence: 0, metrics: null };
  }

  const { allLandmarks = [], handednesses = [], secondaryLandmarks = null, palmScaleVelocity = 0, handSpeed = 0 } = context;

  // 1. Standard single-hand gestures
  if (GESTURE_DETECTORS[gestureId]) {
    const res = GESTURE_DETECTORS[gestureId](landmarks, metrics);
    return { ...res, metrics };
  }

  // 2. Left / Right Open Palm
  if (gestureId === 'left_open_palm' || gestureId === 'right_open_palm') {
    const side = gestureId === 'left_open_palm' ? 'left' : 'right';
    const sideLm = findHandBySide(allLandmarks, handednesses, side) || landmarks;
    const m = getPalmMetrics(sideLm);
    const res = m ? detectOpenPalm(sideLm, m) : { matched: false, confidence: 0 };
    return { ...res, metrics: m || metrics };
  }

  // 3. Forward surge / push (open palm + forward movement or rapid palm scale increase)
  if (gestureId === 'open_palm_forward') {
    const palm = detectOpenPalm(landmarks, metrics);
    const movingForward = palmScaleVelocity > 0.04 || handSpeed > 180;
    const matched = palm.matched && movingForward;
    return {
      matched,
      confidence: palm.matched ? (movingForward ? 1 : 0.65) : palm.confidence * 0.5,
      metrics,
    };
  }

  // 4. Two-hand spatial gestures
  const secondLm = secondaryLandmarks || (allLandmarks.length > 1 ? allLandmarks[1] : null);
  const m2 = secondLm ? getPalmMetrics(secondLm) : null;

  if (gestureId === 'hands_together') {
    if (!m2) return { matched: false, confidence: 0, metrics };
    const d = dist2D(metrics.palmCenter, m2.palmCenter);
    const avgSize = (metrics.palmSize + m2.palmSize) * 0.5;
    const ratio = d / avgSize;
    return {
      matched: ratio < 1.9,
      confidence: Math.max(0, Math.min(1, 1 - (ratio - 1.2) / 1.8)),
      metrics,
    };
  }

  if (gestureId === 'hands_apart') {
    if (!m2) return { matched: false, confidence: 0, metrics };
    const d = dist2D(metrics.palmCenter, m2.palmCenter);
    const avgSize = (metrics.palmSize + m2.palmSize) * 0.5;
    const ratio = d / avgSize;
    return {
      matched: ratio > 2.8,
      confidence: Math.max(0, Math.min(1, (ratio - 1.5) / 1.6)),
      metrics,
    };
  }

  if (gestureId === 'both_palms_forward' || gestureId === 'both_hands_open_raised') {
    if (!m2) return { matched: false, confidence: 0.25, metrics };
    const p1 = detectOpenPalm(landmarks, metrics);
    const p2 = detectOpenPalm(secondLm, m2);
    const raised =
      gestureId === 'both_hands_open_raised'
        ? metrics.palmCenter.y < 0.72 && m2.palmCenter.y < 0.72
        : true;
    const matched = p1.matched && p2.matched && raised;
    return {
      matched,
      confidence: ((p1.confidence + p2.confidence) * 0.5) * (raised ? 1 : 0.6),
      metrics,
    };
  }

  if (gestureId === 'both_hands_push') {
    if (!m2) return { matched: false, confidence: 0, metrics };
    const p1 = detectOpenPalm(landmarks, metrics);
    const p2 = detectOpenPalm(secondLm, m2);
    const pushing = palmScaleVelocity > 0.035 || handSpeed > 150;
    return {
      matched: p1.matched && p2.matched && pushing,
      confidence: p1.matched && p2.matched ? (pushing ? 1 : 0.7) : 0.35,
      metrics,
    };
  }

  if (gestureId === 'both_hands_closed') {
    if (!m2) {
      const f1 = detectClosedFist(landmarks, metrics);
      return { ...f1, metrics };
    }
    const f1 = detectClosedFist(landmarks, metrics);
    const f2 = detectClosedFist(secondLm, m2);
    return {
      matched: f1.matched && f2.matched,
      confidence: (f1.confidence + f2.confidence) * 0.5,
      metrics,
    };
  }

  if (gestureId === 'hands_lowered') {
    const low1 = metrics.palmCenter.y > 0.74;
    const low2 = m2 ? m2.palmCenter.y > 0.74 : true;
    return {
      matched: low1 && low2,
      confidence: low1 && low2 ? 1 : 0.3,
      metrics,
    };
  }

  return { matched: false, confidence: 0, metrics };
}
