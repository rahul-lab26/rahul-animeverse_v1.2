import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { POWERS } from './core/powerRegistry';
import {
  createLocalHandLandmarker,
  createLocalFaceLandmarker,
  extractEyeCenters,
} from './core/handTracker';
import {
  evaluateGesture,
  getPalmMetrics,
  selectPreferredHand,
} from './core/gestureEngine';
import {
  getCoverTransform,
  mapLandmarkToCanvas,
  drawMixedRealityHandHUD,
  drawCinematicOverlay,
} from './core/vfxRenderer';
import { soundEngine } from './core/soundEngine';
import { ComboEffect, COMBO_PRESETS } from './core/comboEngine';
import { DualHandTracker } from './core/dualHandTracker';

import { HeaderHUD } from './components/HeaderHUD';
import { PowerDashboard } from './components/PowerDashboard';
import { GuidedTutorial } from './components/GuidedTutorial';
import { SettingsPanel } from './components/SettingsPanel';
import { LandingScreen } from './components/LandingScreen';
import { HelpModal } from './components/HelpModal';
import { AbilityInfoModal } from './components/AbilityInfoModal';
import { CustomBuilderModal } from './components/CustomBuilderModal';
import { PauseMenu } from './components/PauseMenu';
import { DualHandHUD } from './components/DualHandHUD';
import { CameraOff, RefreshCw } from 'lucide-react';

const SETTINGS_STORAGE_KEY = 'animeverse.settings.v1';

const DEFAULT_SETTINGS = {
  globalIntensity: 3,
  explosionIntensity: 3,
  lightningIntensity: 3,
  quality: 'high', // 'high' | 'balanced' | 'performance'
  handPreference: 'any', // 'any' | 'right' | 'left'
  cameraDeviceId: '',
  soundEnabled: false,
  reducedFlashing: false,
  skipTutorialDefault: false,
  swapComboHands: false,
};

function loadSavedSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export default function App() {
  const [screen, setScreen] = useState('landing'); // 'landing' | 'experience'
  const [customPowers, setCustomPowers] = useState([]);
  const allPowers = useMemo(() => [...POWERS, ...customPowers], [customPowers]);

  const [selectedPowerId, setSelectedPowerId] = useState('rasengan');
  const [visualMode, setVisualMode] = useState('mixed'); // 'reality' | 'mixed' | 'cinematic'
  const [experienceMode, setExperienceMode] = useState('guided'); // 'guided' | 'freeplay' | 'training' | 'combo'

  const [cameraStatus, setCameraStatus] = useState('starting');
  const [cameraError, setCameraError] = useState('');
  const [cameras, setCameras] = useState([]);
  const [trackingStatus, setTrackingStatus] = useState('loading');
  const [handsCount, setHandsCount] = useState(0);
  const [fps, setFps] = useState(0);

  const [stepIndex, setStepIndex] = useState(0);
  const [holdProgress, setHoldProgress] = useState(0);
  const [powerState, setPowerState] = useState('idle');
  const [recognitionStatus, setRecognitionStatus] = useState('Waiting for gesture...');
  const [isPaused, setIsPaused] = useState(false);

  const [settings, setSettings] = useState(loadSavedSettings);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [builderOpen, setBuilderOpen] = useState(false);

  const [trainingStats, setTrainingStats] = useState({ completions: 0, streak: 0 });
  const [comboPresetId, setComboPresetId] = useState(COMBO_PRESETS[0].id);
  const [dualHandStatus, setDualHandStatus] = useState(null);
  const [isRecording, setIsRecording] = useState(false);

  const stageRef = useRef(null);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const landmarkerRef = useRef(null);
  const faceLandmarkerRef = useRef(null);
  const effectRef = useRef(null);
  const dualTrackerRef = useRef(new DualHandTracker());
  const streamRef = useRef(null);
  const recorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const prevPalmTrackerRef = useRef({ x: 0, y: 0, size: 0 });

  const settingsRef = useRef(settings);
  const allPowersRef = useRef(allPowers);

  const loopStateRef = useRef({
    screen: 'landing',
    selectedPowerId: 'rasengan',
    visualMode: 'mixed',
    experienceMode: 'guided',
    isPaused: false,
    stepIndex: 0,
    holdMsAccum: 0,
    lastPowerState: 'idle',
    lastTriggerTime: 0,
  });

  const currentPower = useMemo(
    () => allPowers.find((p) => p.id === selectedPowerId) || allPowers[0],
    [allPowers, selectedPowerId]
  );

  useEffect(() => {
    allPowersRef.current = allPowers;
  }, [allPowers]);

  // Persist settings & sync sound engine
  useEffect(() => {
    settingsRef.current = settings;
    soundEngine.setEnabled(settings.soundEnabled);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  // Sync mode/screen refs
  useEffect(() => {
    loopStateRef.current.screen = screen;
    loopStateRef.current.visualMode = visualMode;
    loopStateRef.current.experienceMode = experienceMode;
    loopStateRef.current.isPaused = isPaused;
  }, [screen, visualMode, experienceMode, isPaused]);

  // Initialize power effect when selectedPowerId or experienceMode changes
  useEffect(() => {
    loopStateRef.current.selectedPowerId = selectedPowerId;
    loopStateRef.current.holdMsAccum = 0;
    setHoldProgress(0);

    if (experienceMode === 'combo') {
      effectRef.current = new ComboEffect(comboPresetId);
      setStepIndex(0);
      loopStateRef.current.stepIndex = 0;
      setPowerState('active');
      loopStateRef.current.lastPowerState = 'active';
      return;
    }

    const power = allPowers.find((p) => p.id === selectedPowerId) || allPowers[0];
    if (power.createEffect) {
      effectRef.current = power.createEffect();
      if (settings.skipTutorialDefault && power.gestures.length > 1) {
        const activeStepIdx = Math.max(0, power.gestures.length - 2);
        const activeTarget = power.gestures[activeStepIdx]?.targetState || 'active';
        effectRef.current.setState(activeTarget, settingsRef.current);
        loopStateRef.current.stepIndex = power.gestures.length - 1;
        setStepIndex(power.gestures.length - 1);
        setPowerState(activeTarget);
        loopStateRef.current.lastPowerState = activeTarget;
      } else {
        loopStateRef.current.stepIndex = 0;
        setStepIndex(0);
        setPowerState('idle');
        loopStateRef.current.lastPowerState = 'idle';
      }
      setRecognitionStatus(`Perform: ${power.gestures[0]?.title || 'Gesture'}`);
    }
  }, [selectedPowerId, experienceMode, comboPresetId, allPowers, settings.skipTutorialDefault]);

  const handleRetry = useCallback(() => {
    loopStateRef.current.stepIndex = 0;
    loopStateRef.current.holdMsAccum = 0;
    setStepIndex(0);
    setHoldProgress(0);
    if (effectRef.current) effectRef.current.reset();
    if (loopStateRef.current.experienceMode !== 'combo') {
      setPowerState('idle');
      loopStateRef.current.lastPowerState = 'idle';
    }
    setRecognitionStatus('Sequence reset — show starting gesture');
  }, []);

  const handleSkipTutorial = useCallback(() => {
    const power = currentPower;
    if (!effectRef.current || !power.gestures.length) return;
    const lastIdx = power.gestures.length - 1;
    const activeTarget = power.gestures[Math.max(0, lastIdx - 1)]?.targetState || 'active';
    effectRef.current.setState(activeTarget, settingsRef.current);
    loopStateRef.current.stepIndex = lastIdx;
    loopStateRef.current.holdMsAccum = 0;
    setStepIndex(lastIdx);
    setHoldProgress(0);
    setPowerState(activeTarget);
    soundEngine.playActivate();
  }, [currentPower]);

  const handleQuickTrigger = useCallback(
    (targetState, idx) => {
      if (loopStateRef.current.experienceMode === 'combo') {
        effectRef.current?.setState(targetState || 'release', settingsRef.current);
        soundEngine.playActivate();
        return;
      }
      if (!effectRef.current || !targetState) return;
      effectRef.current.setState(targetState, settingsRef.current);
      if (typeof idx === 'number') {
        const nextIdx = idx >= currentPower.gestures.length - 1 ? 0 : idx + 1;
        loopStateRef.current.stepIndex = nextIdx;
        setStepIndex(nextIdx);
      }
      if (targetState === 'explosion') soundEngine.playExplosion();
      else if (targetState === 'active' || targetState === 'compression') soundEngine.playActivate();
      else soundEngine.playCharge();
    },
    [currentPower]
  );

  const handleToggleRecord = useCallback(() => {
    if (isRecording && recorderRef.current) {
      recorderRef.current.stop();
      setIsRecording(false);
      return;
    }
    const canvas = canvasRef.current;
    if (!canvas || typeof MediaRecorder === 'undefined' || !canvas.captureStream) {
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const recorder = new MediaRecorder(stream, { mimeType: 'video/webm' });
      recordedChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) recordedChunksRef.current.push(e.data);
      };
      recorder.onstop = () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `animeverse-${Date.now()}.webm`;
        a.click();
        URL.revokeObjectURL(url);
      };
      recorder.start();
      recorderRef.current = recorder;
      setIsRecording(true);
    } catch {
      setIsRecording(false);
    }
  }, [isRecording]);

  const startCamera = useCallback(async (deviceId = '') => {
    setCameraStatus('starting');
    setCameraError('');
    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam API (getUserMedia) is unavailable in this browser.');
      }
      const videoConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: 'user' }),
      };
      const stream = await navigator.mediaDevices.getUserMedia({
        video: videoConstraints,
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraStatus('live');

      if (navigator.mediaDevices.enumerateDevices) {
        const devs = await navigator.mediaDevices.enumerateDevices();
        setCameras(devs.filter((d) => d.kind === 'videoinput'));
      }
    } catch (err) {
      const denied = err && (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError');
      setCameraStatus(denied ? 'denied' : 'error');
      setCameraError(err?.message || 'Unable to access webcam.');
    }
  }, []);

  // Start camera & MediaPipe trackers
  useEffect(() => {
    let cancelled = false;
    startCamera(settings.cameraDeviceId);

    createLocalHandLandmarker()
      .then(({ landmarker }) => {
        if (cancelled) {
          landmarker.close();
          return;
        }
        landmarkerRef.current = landmarker;
        setTrackingStatus('ready');
      })
      .catch(() => {
        if (!cancelled) setTrackingStatus('error');
      });

    createLocalFaceLandmarker().then((faceLandmarker) => {
      if (cancelled) {
        faceLandmarker?.close();
        return;
      }
      faceLandmarkerRef.current = faceLandmarker;
    });

    return () => {
      cancelled = true;
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
      if (landmarkerRef.current) landmarkerRef.current.close();
      if (faceLandmarkerRef.current) faceLandmarkerRef.current.close();
    };
  }, [startCamera, settings.cameraDeviceId]);

  // Main 60fps tracking & Canvas 2D render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastVideoTime = -1;
    let fpsFrames = 0;
    let fpsTimer = 0;
    let uiSyncTimer = 0;
    let lastReportedHands = -1;
    let frameSkip = 0;
    // MediaPipe is intentionally sampled only when the video frame advances. Keep
    // the last valid result for intervening RAF ticks; otherwise the tracker would
    // receive an empty array 1-2 times between every camera frame and flicker hands
    // in/out of existence.
    let lastDetectedHands = [];
    let lastDetectedHandedness = [];

    const tick = (now) => {
      rafId = requestAnimationFrame(tick);

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      fpsFrames += 1;
      fpsTimer += dt;
      if (fpsTimer >= 0.5) {
        setFps(Math.round(fpsFrames / fpsTimer));
        fpsFrames = 0;
        fpsTimer = 0;
      }

      const state = loopStateRef.current;
      if (state.isPaused) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (width > 0 && height > 0 && (canvas.width !== width || canvas.height !== height)) {
        canvas.width = width;
        canvas.height = height;
      }

      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const curSettings = settingsRef.current;
      frameSkip = (frameSkip + 1) % (curSettings.quality === 'performance' ? 2 : 1);

      const power =
        allPowersRef.current.find((p) => p.id === state.selectedPowerId) ||
        allPowersRef.current[0];
      const effect = effectRef.current;
      const landmarker = landmarkerRef.current;
      const faceLandmarker = faceLandmarkerRef.current;

      let detectedHands = [];
      let detectedHandedness = [];
      let eyeCenters = null;

      if (video && video.readyState >= 2 && video.currentTime !== lastVideoTime && frameSkip === 0) {
        lastVideoTime = video.currentTime;
        if (landmarker) {
          try {
            const result = landmarker.detectForVideo(video, now);
            lastDetectedHands = result?.landmarks || [];
            lastDetectedHandedness = result?.handednesses || [];
          } catch {
            // Preserve the last good frame during a transient MediaPipe error.
          }
        }
        if (faceLandmarker && power?.requiresFaceTracking) {
          try {
            const faceRes = faceLandmarker.detectForVideo(video, now);
            if (faceRes?.faceLandmarks?.[0]) {
              eyeCenters = extractEyeCenters(faceRes.faceLandmarks[0]);
            }
          } catch {
            eyeCenters = null;
          }
        }
      }

      detectedHands = lastDetectedHands;
      detectedHandedness = lastDetectedHandedness;

      if (detectedHands.length !== lastReportedHands) {
        lastReportedHands = detectedHands.length;
        setHandsCount(detectedHands.length);
      }

      const transform = getCoverTransform(
        video?.videoWidth || 1280,
        video?.videoHeight || 720,
        canvas.width,
        canvas.height
      );

      // Update independent dual-hand tracker every frame
      const { leftHand: dualLeft, rightHand: dualRight } = dualTrackerRef.current.update(
        detectedHands,
        detectedHandedness,
        transform,
        dt
      );

      const { primary: primaryLandmarks, secondary: secondaryLandmarks } = selectPreferredHand(
        detectedHands,
        detectedHandedness,
        curSettings.handPreference
      );

      let primaryPalmPos = null;
      let primaryPalmSize = 80;
      let primaryFingertips = [];
      let primaryAngle = 0;
      let primaryTilt = 0;
      let handVelocity = { x: 0, y: -500 };
      let handSpeed = 0;
      let palmScaleVelocity = 0;
      let secondaryPalmPos = null;
      let secondaryPalmSize = 80;
      let secondaryFingertips = [];
      let leftHand = null;
      let rightHand = null;

      for (let hi = 0; hi < detectedHands.length; hi++) {
        const lm = detectedHands[hi];
        const m = getPalmMetrics(lm);
        if (!m) continue;
        const mappedHand = {
          palmPos: mapLandmarkToCanvas(m.palmCenter, transform),
          palmSize: m.palmSize * transform.drawW,
          fingertips: (m.fingertips || []).map((t) => mapLandmarkToCanvas(t, transform)),
        };
        const rawSide = detectedHandedness[hi]?.[0]?.categoryName?.toLowerCase() || '';
        // Mirrored webcam: MediaPipe 'Left' = user's Right hand; 'Right' = user's Left hand
        const userSide = rawSide === 'left' ? 'right' : rawSide === 'right' ? 'left' : '';
        if (userSide === 'left' && !leftHand) leftHand = mappedHand;
        else if (userSide === 'right' && !rightHand) rightHand = mappedHand;
        else if (!leftHand) leftHand = mappedHand;
        else if (!rightHand) rightHand = mappedHand;
      }

      if (primaryLandmarks) {
        const metrics = getPalmMetrics(primaryLandmarks);
        if (metrics) {
          primaryPalmPos = mapLandmarkToCanvas(metrics.palmCenter, transform);
          primaryPalmSize = metrics.palmSize * transform.drawW;
          primaryAngle = metrics.handAngle;
          primaryTilt = metrics.handTilt;
          primaryFingertips = (metrics.fingertips || []).map((t) =>
            mapLandmarkToCanvas(t, transform)
          );

          const prev = prevPalmTrackerRef.current;
          if (prev.size > 0 && dt > 0) {
            const vx = (primaryPalmPos.x - prev.x) / dt;
            const vy = (primaryPalmPos.y - prev.y) / dt;
            handSpeed = Math.hypot(vx, vy);
            handVelocity = { x: vx, y: vy };
            palmScaleVelocity = (metrics.palmSize - prev.size) / dt;
          }
          prevPalmTrackerRef.current = { x: primaryPalmPos.x, y: primaryPalmPos.y, size: metrics.palmSize };
        }
      }

      if (secondaryLandmarks) {
        const m2 = getPalmMetrics(secondaryLandmarks);
        if (m2) {
          secondaryPalmPos = mapLandmarkToCanvas(m2.palmCenter, transform);
          secondaryPalmSize = m2.palmSize * transform.drawW;
          secondaryFingertips = (m2.fingertips || []).map((t) =>
            mapLandmarkToCanvas(t, transform)
          );
        }
      }

      const mappedEyes = eyeCenters
        ? {
            leftEye: {
              ...mapLandmarkToCanvas(eyeCenters.leftEye, transform),
              radius: eyeCenters.leftEye.radius * transform.drawW,
            },
            rightEye: {
              ...mapLandmarkToCanvas(eyeCenters.rightEye, transform),
              radius: eyeCenters.rightEye.radius * transform.drawW,
            },
          }
        : null;

      if (state.screen === 'experience') {
        if (state.visualMode === 'mixed') {
          for (const lm of detectedHands) {
            const m = getPalmMetrics(lm);
            drawMixedRealityHandHUD(ctx, lm, m, transform, power.accentColor);
          }
        }

        // Gesture recognition (with 350ms anti-accidental-repeat cooldown)
        if (
          state.experienceMode !== 'combo' &&
          primaryLandmarks &&
          effect &&
          power.gestures.length > 0 &&
          now - state.lastTriggerTime > 350
        ) {
          const currentStep = power.gestures[state.stepIndex];
          if (currentStep) {
            const evalRes = evaluateGesture(currentStep.id, primaryLandmarks, {
              allLandmarks: detectedHands,
              handednesses: detectedHandedness,
              secondaryLandmarks,
              palmScaleVelocity,
              handSpeed,
            });
            if (evalRes.matched) {
              state.holdMsAccum = Math.min(currentStep.holdMs, state.holdMsAccum + dt * 1000);
            } else {
              state.holdMsAccum = Math.max(0, state.holdMsAccum - dt * 650);
            }

            if (state.holdMsAccum >= currentStep.holdMs) {
              state.holdMsAccum = 0;
              state.lastTriggerTime = now;

              if (currentStep.targetState) {
                effect.setState(currentStep.targetState, curSettings);
                if (
                  currentStep.targetState === 'explosion' ||
                  currentStep.targetState === 'release' ||
                  currentStep.targetState === 'PROJECTILE_FLIGHT'
                ) {
                  soundEngine.playExplosion();
                } else if (
                  currentStep.targetState === 'active' ||
                  currentStep.targetState === 'compression' ||
                  currentStep.targetState === 'ENERGY_CONVERGENCE'
                ) {
                  soundEngine.playActivate();
                } else {
                  soundEngine.playCharge();
                }
              }

              if (currentStep.isDeactivation) {
                state.stepIndex = 0;
                setStepIndex(0);
                if (state.experienceMode === 'training') {
                  setTrainingStats((prev) => ({
                    completions: prev.completions + 1,
                    streak: prev.streak + 1,
                  }));
                }
              } else if (state.stepIndex < power.gestures.length - 1) {
                state.stepIndex += 1;
                setStepIndex(state.stepIndex);
              }
            }

            uiSyncTimer += dt;
            if (uiSyncTimer >= 0.06) {
              uiSyncTimer = 0;
              setHoldProgress(state.holdMsAccum / currentStep.holdMs);
              if (!evalRes.matched) {
                setRecognitionStatus(
                  evalRes.confidence > 0.45
                    ? `Almost there — adjust ${currentStep.title}`
                    : `Perform: ${currentStep.title}`
                );
              }
            }
          }
        } else if (!primaryLandmarks && state.holdMsAccum > 0) {
          state.holdMsAccum = Math.max(0, state.holdMsAccum - dt * 900);
          setHoldProgress(0);
        }

        // Update & render primary effect
        const stageEl = stageRef.current;
        if (effect) {
          effect.update(
            dt,
            {
              palmPos: primaryPalmPos,
              palmSize: primaryPalmSize,
              fingertips: primaryFingertips,
              secondaryPalmPos,
              secondaryPalmSize,
              secondaryFingertips,
              leftHand: dualLeft.isDetected
                ? { ...dualLeft, palmPos: dualLeft.palmPosition, fingertips: dualLeft.fingerPositions }
                : leftHand,
              rightHand: dualRight.isDetected
                ? { ...dualRight, palmPos: dualRight.palmPosition, fingertips: dualRight.fingerPositions }
                : rightHand,
              handAngle: primaryAngle,
              handTilt: primaryTilt,
              handVelocity,
              canvasWidth: canvas.width,
              canvasHeight: canvas.height,
              eyes: mappedEyes,
            },
            curSettings
          );
          effect.render(ctx, state.visualMode, curSettings);

          if (state.experienceMode === 'combo') {
            uiSyncTimer += dt;
            if (uiSyncTimer >= 0.08) {
              uiSyncTimer = 0;
              setDualHandStatus({
                leftDetected: dualLeft.isDetected,
                rightDetected: dualRight.isDetected,
                leftGesture: dualLeft.gesture,
                rightGesture: dualRight.gesture,
                distanceRatio: effect.handDistanceRatio ?? 99,
                fusionReadiness: effect.fusionReadiness ?? 0,
                comboState: effect.state || 'FORMATION',
              });
            }
          }

          if (stageEl && effect.getScreenEffects) {
            const { shakeX, shakeY, brightnessBoost } = effect.getScreenEffects(curSettings);
            stageEl.style.transform =
              shakeX !== 0 || shakeY !== 0
                ? `translate(${shakeX.toFixed(1)}px, ${shakeY.toFixed(1)}px)`
                : '';
            stageEl.style.filter =
              brightnessBoost > 1.01 ? `brightness(${brightnessBoost.toFixed(2)})` : '';
          }

          if (effect.state !== state.lastPowerState) {
            state.lastPowerState = effect.state;
            setPowerState(effect.state);
          }
        } else if (stageEl) {
          stageEl.style.transform = '';
          stageEl.style.filter = '';
        }

        if (state.visualMode === 'cinematic') {
          drawCinematicOverlay(
            ctx,
            canvas.width,
            canvas.height,
            effect?.state === 'active' || effect?.state === 'compression'
          );
        }
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const hideSidePanels = visualMode === 'reality' || visualMode === 'cinematic';

  return (
    <div className={`app-shell mode-${visualMode}`}>
      <div className="stage-container" ref={stageRef}>
        <video ref={videoRef} className="webcam-video" playsInline muted autoPlay />
        <canvas ref={canvasRef} className="vfx-canvas" />

        {(cameraStatus === 'denied' || cameraStatus === 'error') && (
          <div className="camera-fallback">
            <CameraOff size={36} />
            <h3>Webcam Access Required</h3>
            <p>{cameraError || 'Please allow camera access in your browser to enable hand tracking.'}</p>
            <button type="button" className="retry-cam-btn" onClick={() => startCamera(settings.cameraDeviceId)}>
              <RefreshCw size={15} /> Retry Camera
            </button>
          </div>
        )}
      </div>

      {screen === 'landing' ? (
        <LandingScreen
          powers={allPowers}
          selectedPowerId={selectedPowerId}
          onSelectPower={setSelectedPowerId}
          visualMode={visualMode}
          onSelectVisualMode={setVisualMode}
          experienceMode={experienceMode}
          onSelectExperienceMode={setExperienceMode}
          onStart={() => setScreen('experience')}
          onOpenSettings={() => setSettingsOpen((p) => !p)}
          onOpenHelp={() => setHelpOpen(true)}
          onOpenCustomBuilder={() => setBuilderOpen(true)}
        />
      ) : (
        <>
          <HeaderHUD
            currentPower={currentPower}
            powerState={powerState}
            cameraStatus={cameraStatus}
            trackingStatus={trackingStatus}
            handsCount={handsCount}
            fps={fps}
            visualMode={visualMode}
            onModeChange={setVisualMode}
            experienceMode={experienceMode}
            isPaused={isPaused}
            onTogglePause={() => setIsPaused((p) => !p)}
            onBackToSelection={() => setScreen('landing')}
            settingsOpen={settingsOpen}
            onToggleSettings={() => setSettingsOpen((p) => !p)}
            onOpenHelp={() => setHelpOpen(true)}
            onOpenInfo={() => setInfoOpen(true)}
            isRecording={isRecording}
            onToggleRecord={handleToggleRecord}
          />

          {experienceMode === 'combo' && (
            <DualHandHUD
              status={dualHandStatus}
              preset={COMBO_PRESETS.find((c) => c.id === comboPresetId)}
              swapHands={settings.swapComboHands}
            />
          )}

          {!hideSidePanels ? (
            <main className="hud-workspace">
              <PowerDashboard
                powers={allPowers}
                selectedId={selectedPowerId}
                onSelect={(id) => {
                  setSelectedPowerId(id);
                  if (experienceMode === 'combo') setExperienceMode('guided');
                }}
              />
              <GuidedTutorial
                power={currentPower}
                stepIndex={stepIndex}
                holdProgress={holdProgress}
                recognitionStatus={recognitionStatus}
                handsCount={handsCount}
                powerState={powerState}
                experienceMode={experienceMode}
                trainingStats={trainingStats}
                comboPresetId={comboPresetId}
                onSelectComboPreset={setComboPresetId}
                intensityLevel={settings.globalIntensity}
                onChangeIntensity={(val) =>
                  setSettings((prev) => ({
                    ...prev,
                    globalIntensity: val,
                    explosionIntensity: val,
                    lightningIntensity: val,
                  }))
                }
                onRetry={handleRetry}
                onSkipTutorial={handleSkipTutorial}
                onQuickTrigger={handleQuickTrigger}
              />
            </main>
          ) : (
            <div className="floating-minimal-bar">
              <span className="minimal-step">
                <strong>{experienceMode === 'combo' ? 'Rasengan + Chidori' : currentPower.name}</strong>
                {experienceMode !== 'combo' && currentPower.gestures[stepIndex]
                  ? ` · Step ${stepIndex + 1}/${currentPower.gestures.length}: ${currentPower.gestures[stepIndex].instruction}`
                  : ''}
              </span>
              <button type="button" className="retry-btn" onClick={handleRetry}>
                Retry
              </button>
            </div>
          )}
        </>
      )}

      {settingsOpen && (
        <SettingsPanel
          settings={settings}
          cameras={cameras}
          onChange={setSettings}
          onReset={() => setSettings(DEFAULT_SETTINGS)}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {isPaused && screen === 'experience' && (
        <PauseMenu
          currentPower={currentPower}
          onResume={() => setIsPaused(false)}
          onChangePower={() => {
            setIsPaused(false);
            setScreen('landing');
          }}
          onOpenSettings={() => setSettingsOpen(true)}
          onExit={() => {
            setIsPaused(false);
            setScreen('landing');
          }}
        />
      )}

      {helpOpen && <HelpModal onClose={() => setHelpOpen(false)} />}
      {infoOpen && <AbilityInfoModal power={currentPower} onClose={() => setInfoOpen(false)} />}
      {builderOpen && (
        <CustomBuilderModal
          powers={POWERS}
          onCreateCustom={(custom) => {
            setCustomPowers((prev) => [...prev, custom]);
            setSelectedPowerId(custom.id);
            setExperienceMode('guided');
            setBuilderOpen(false);
            setScreen('experience');
          }}
          onClose={() => setBuilderOpen(false)}
        />
      )}
    </div>
  );
}
