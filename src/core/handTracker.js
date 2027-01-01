import { FilesetResolver, HandLandmarker, FaceLandmarker } from '@mediapipe/tasks-vision';

// Local-first paths (bundled in public/mediapipe) with CDN fallback
const LOCAL_WASM_PATH = '/mediapipe/wasm';
const LOCAL_HAND_MODEL_PATH = '/mediapipe/models/hand_landmarker.task';
const LOCAL_FACE_MODEL_PATH = '/mediapipe/models/face_landmarker.task';

const CDN_WASM_PATH =
  'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.18/wasm';
const CDN_HAND_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task';
const CDN_FACE_MODEL_PATH =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task';

async function assetExists(url) {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function createLocalHandLandmarker() {
  const hasLocalWasm = await assetExists(`${LOCAL_WASM_PATH}/vision_wasm_internal.js`);
  const hasLocalModel = await assetExists(LOCAL_HAND_MODEL_PATH);

  const wasmRoot = hasLocalWasm ? LOCAL_WASM_PATH : CDN_WASM_PATH;
  const modelPath = hasLocalModel ? LOCAL_HAND_MODEL_PATH : CDN_HAND_MODEL_PATH;

  const vision = await FilesetResolver.forVisionTasks(wasmRoot);

  try {
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelPath,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    });
    return { landmarker, source: hasLocalModel ? 'local' : 'cdn', delegate: 'GPU' };
  } catch {
    const landmarker = await HandLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelPath,
        delegate: 'CPU',
      },
      runningMode: 'VIDEO',
      numHands: 2,
      minHandDetectionConfidence: 0.55,
      minHandPresenceConfidence: 0.55,
      minTrackingConfidence: 0.55,
    });
    return { landmarker, source: hasLocalModel ? 'local' : 'cdn', delegate: 'CPU' };
  }
}

export async function createLocalFaceLandmarker() {
  try {
    const hasLocalWasm = await assetExists(`${LOCAL_WASM_PATH}/vision_wasm_internal.js`);
    const hasLocalModel = await assetExists(LOCAL_FACE_MODEL_PATH);

    const wasmRoot = hasLocalWasm ? LOCAL_WASM_PATH : CDN_WASM_PATH;
    const modelPath = hasLocalModel ? LOCAL_FACE_MODEL_PATH : CDN_FACE_MODEL_PATH;

    const vision = await FilesetResolver.forVisionTasks(wasmRoot);
    const faceLandmarker = await FaceLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: modelPath,
        delegate: 'GPU',
      },
      runningMode: 'VIDEO',
      numFaces: 1,
      minFaceDetectionConfidence: 0.5,
      minFacePresenceConfidence: 0.5,
      minTrackingConfidence: 0.5,
    });
    return faceLandmarker;
  } catch {
    try {
      const hasLocalWasm = await assetExists(`${LOCAL_WASM_PATH}/vision_wasm_internal.js`);
      const hasLocalModel = await assetExists(LOCAL_FACE_MODEL_PATH);
      const wasmRoot = hasLocalWasm ? LOCAL_WASM_PATH : CDN_WASM_PATH;
      const modelPath = hasLocalModel ? LOCAL_FACE_MODEL_PATH : CDN_FACE_MODEL_PATH;
      const vision = await FilesetResolver.forVisionTasks(wasmRoot);
      return await FaceLandmarker.createFromOptions(vision, {
        baseOptions: { modelAssetPath: modelPath, delegate: 'CPU' },
        runningMode: 'VIDEO',
        numFaces: 1,
      });
    } catch {
      return null;
    }
  }
}

/**
 * Extracts approximate left & right eye centers from MediaPipe FaceLandmarker 468/478 landmarks.
 */
export function extractEyeCenters(faceLandmarks) {
  if (!faceLandmarks || faceLandmarks.length < 400) return null;
  // Left eye outer/inner corners: 33, 133; Right eye outer/inner corners: 362, 263
  const l1 = faceLandmarks[33];
  const l2 = faceLandmarks[133];
  const r1 = faceLandmarks[362];
  const r2 = faceLandmarks[263];
  if (!l1 || !l2 || !r1 || !r2) return null;

  const leftEye = {
    x: (l1.x + l2.x) * 0.5,
    y: (l1.y + l2.y) * 0.5,
    radius: Math.hypot(l1.x - l2.x, l1.y - l2.y) * 0.55,
  };
  const rightEye = {
    x: (r1.x + r2.x) * 0.5,
    y: (r1.y + r2.y) * 0.5,
    radius: Math.hypot(r1.x - r2.x, r1.y - r2.y) * 0.55,
  };
  return { leftEye, rightEye };
}
