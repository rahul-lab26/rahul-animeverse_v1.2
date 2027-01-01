// Dual-Hand Tracking Manager — Maintains independent, smoothed leftHand & rightHand state
// Prevents hand swapping, handles temporary tracking loss, and classifies each hand's gesture.

import { getPalmMetrics, GESTURE_DETECTORS } from './gestureEngine.js';
import { mapLandmarkToCanvas } from './vfxRenderer.js';

const GESTURE_PRIORITY = [
  'thumb_index_pinch',
  'two_finger_seal',
  'pointing',
  'closed_fist',
  'open_palm',
];

function classifyBestGesture(landmarks, metrics) {
  if (!landmarks || !metrics) return { gesture: 'none', confidence: 0 };
  let best = { gesture: 'neutral', confidence: 0 };
  for (const gId of GESTURE_PRIORITY) {
    const res = GESTURE_DETECTORS[gId](landmarks, metrics);
    if (res.matched && res.confidence >= best.confidence) {
      return { gesture: gId, confidence: res.confidence };
    }
    if (res.confidence > best.confidence) {
      best = { gesture: gId, confidence: res.confidence };
    }
  }
  return best;
}

function createEmptyHandState() {
  return {
    landmarks: null,
    palmPosition: null,
    wristPosition: null,
    fingerPositions: [],
    palmSize: 80,
    rawPalmSize: 0.08,
    handAngle: 0,
    handTilt: 0,
    velocity: { x: 0, y: 0 },
    scaleVelocity: 0,
    gesture: 'none',
    confidence: 0,
    isDetected: false,
    lostTimer: 0,
  };
}

export class DualHandTracker {
  constructor() {
    this.leftHand = createEmptyHandState();
    this.rightHand = createEmptyHandState();
  }

  reset() {
    this.leftHand = createEmptyHandState();
    this.rightHand = createEmptyHandState();
  }

  updateHandSlot(slot, rawLandmarks, transform, dt) {
    if (!rawLandmarks) {
      slot.lostTimer += dt;
      slot.isDetected = false;
      slot.confidence = 0;
      slot.gesture = 'none';
      slot.velocity = { x: 0, y: 0 };
      slot.scaleVelocity = 0;
      if (slot.lostTimer > 0.6) {
        slot.landmarks = null;
      }
      return;
    }

    const metrics = getPalmMetrics(rawLandmarks);
    if (!metrics) return;

    const mappedPalm = mapLandmarkToCanvas(metrics.palmCenter, transform);
    const mappedWrist = mapLandmarkToCanvas(metrics.wrist, transform);
    const mappedFingers = (metrics.fingertips || []).map((t) => mapLandmarkToCanvas(t, transform));
    const mappedSize = metrics.palmSize * transform.drawW;

    const alpha = 1 - Math.exp(-dt * 20);
    if (!slot.palmPosition || slot.lostTimer > 0.4) {
      slot.palmPosition = { ...mappedPalm };
      slot.wristPosition = { ...mappedWrist };
      slot.palmSize = mappedSize;
      slot.rawPalmSize = metrics.palmSize;
      slot.velocity = { x: 0, y: 0 };
      slot.scaleVelocity = 0;
    } else {
      const safeDt = Math.max(0.008, dt);
      const vx = (mappedPalm.x - slot.palmPosition.x) / safeDt;
      const vy = (mappedPalm.y - slot.palmPosition.y) / safeDt;
      slot.velocity = {
        x: slot.velocity.x * 0.5 + vx * 0.5,
        y: slot.velocity.y * 0.5 + vy * 0.5,
      };
      slot.scaleVelocity = (metrics.palmSize - slot.rawPalmSize) / safeDt;
      slot.rawPalmSize = metrics.palmSize;

      slot.palmPosition.x += (mappedPalm.x - slot.palmPosition.x) * alpha;
      slot.palmPosition.y += (mappedPalm.y - slot.palmPosition.y) * alpha;
      slot.wristPosition.x += (mappedWrist.x - slot.wristPosition.x) * alpha;
      slot.wristPosition.y += (mappedWrist.y - slot.wristPosition.y) * alpha;
      slot.palmSize += (mappedSize - slot.palmSize) * alpha;
    }

    slot.landmarks = rawLandmarks;
    slot.fingerPositions = mappedFingers;
    slot.handAngle = metrics.handAngle;
    slot.handTilt = metrics.handTilt;
    slot.isDetected = true;
    slot.lostTimer = 0;

    const { gesture, confidence } = classifyBestGesture(rawLandmarks, metrics);
    slot.gesture = gesture;
    slot.confidence = confidence;
  }

  /**
   * Assigns MediaPipe detections to leftHand / rightHand using handedness + spatial continuity
   * so the two hands never overwrite or swap with each other.
   */
  update(detectedHands = [], handednesses = [], transform, dt) {
    let leftLm = null;
    let rightLm = null;
    const unassigned = [];

    for (let i = 0; i < detectedHands.length; i++) {
      const lm = detectedHands[i];
      const rawLabel = handednesses[i]?.[0]?.categoryName?.toLowerCase() || '';
      // Mirrored webcam: MediaPipe 'Left' = user's physical Right hand; 'Right' = user's physical Left hand
      const userSide = rawLabel === 'left' ? 'right' : rawLabel === 'right' ? 'left' : '';

      if (userSide === 'left' && !leftLm) {
        leftLm = lm;
      } else if (userSide === 'right' && !rightLm) {
        rightLm = lm;
      } else {
        unassigned.push(lm);
      }
    }

    // Spatial continuity fallback for any unassigned detection (prevents accidental swapping)
    for (const lm of unassigned) {
      const m = getPalmMetrics(lm);
      if (!m) continue;
      const pos = mapLandmarkToCanvas(m.palmCenter, transform);
      const distL = this.leftHand.palmPosition
        ? Math.hypot(pos.x - this.leftHand.palmPosition.x, pos.y - this.leftHand.palmPosition.y)
        : Infinity;
      const distR = this.rightHand.palmPosition
        ? Math.hypot(pos.x - this.rightHand.palmPosition.x, pos.y - this.rightHand.palmPosition.y)
        : Infinity;

      if (!leftLm && (distL <= distR || rightLm)) {
        leftLm = lm;
      } else if (!rightLm) {
        rightLm = lm;
      }
    }

    this.updateHandSlot(this.leftHand, leftLm, transform, dt);
    this.updateHandSlot(this.rightHand, rightLm, transform, dt);

    return {
      leftHand: this.leftHand,
      rightHand: this.rightHand,
    };
  }
}
