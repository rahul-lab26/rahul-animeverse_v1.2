import React from 'react';
import { RotateCcw, CheckCircle2, Radio, SkipForward, Trophy, Zap, Swords } from 'lucide-react';
import { GestureIllustration } from './GestureIcons';
import { COMBO_PRESETS } from '../core/comboEngine';

export function GuidedTutorial({
  power,
  stepIndex,
  holdProgress,
  recognitionStatus,
  handsCount,
  powerState,
  experienceMode,
  trainingStats,
  comboPresetId,
  onSelectComboPreset,
  intensityLevel,
  onChangeIntensity,
  onRetry,
  onSkipTutorial,
  onQuickTrigger,
}) {
  const gestures = power.gestures || [];
  const currentStep = gestures[Math.min(stepIndex, Math.max(0, gestures.length - 1))];
  const pct = Math.round(holdProgress * 100);
  const isActivePhase =
    powerState === 'active' || powerState === 'compression';

  return (
    <aside className="tutorial-panel">
      <div className="panel-header">
        <div>
          <h2>{experienceMode === 'freeplay' ? 'FREE PLAY' : experienceMode === 'training' ? 'TRAINING' : experienceMode === 'combo' ? 'COMBO MODE' : 'GUIDED GESTURE'}</h2>
          <p className="panel-sub">
            {experienceMode === 'combo' ? 'Rasengan + Chidori Dual' : `${power.name} Sequence`}
          </p>
        </div>
        <div className="tutorial-btn-row">
          {experienceMode === 'guided' && stepIndex < gestures.length - 1 && (
            <button type="button" className="retry-btn" onClick={onSkipTutorial} title="Skip to Active State">
              <SkipForward size={13} />
              <span>Skip</span>
            </button>
          )}
          <button type="button" className="retry-btn" onClick={onRetry} title="Reset Sequence">
            <RotateCcw size={13} />
            <span>Retry</span>
          </button>
        </div>
      </div>

      {experienceMode === 'training' && trainingStats && (
        <div className="training-banner">
          <span>
            <Trophy size={13} /> Completions: <strong>{trainingStats.completions}</strong>
          </span>
          <span>
            Streak: <strong>{trainingStats.streak}</strong>
          </span>
        </div>
      )}

      {experienceMode === 'combo' ? (
        <div className="gesture-card">
          <div className="gesture-step-label">TWO-HAND GESTURE FUSION</div>
          <div className="combo-preset-list">
            {COMBO_PRESETS.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`combo-preset-btn ${comboPresetId === c.id ? 'active' : ''}`}
                onClick={() => onSelectComboPreset(c.id)}
              >
                <strong>{c.name}</strong>
                <span>{c.subtitle}</span>
              </button>
            ))}
          </div>
          <p className="gesture-instruction">
            1. Form both powers on each hand.
            <br />
            2. Bring hands together to fuse.
            <br />
            3. Push both hands forward to launch!
          </p>
          <div className="freeplay-actions">
            <button type="button" className="quick-cast-btn secondary" onClick={onRetry}>
              <RotateCcw size={12} /> Reset Combo
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="step-dots" aria-label="Tutorial progress">
            {gestures.map((g, idx) => {
              const done = idx < stepIndex;
              const active = idx === stepIndex;
              return (
                <div
                  key={`${g.id}-${idx}`}
                  className={`step-dot ${done ? 'done' : ''} ${active ? 'active' : ''}`}
                >
                  <span>{idx + 1}</span>
                </div>
              );
            })}
          </div>

          {currentStep && (
            <div className="gesture-card">
              <div className="gesture-step-label">
                STEP {Math.min(stepIndex + 1, gestures.length)} OF {gestures.length}
              </div>

              <div className="gesture-visual">
                <GestureIllustration
                  gestureId={currentStep.id}
                  active={holdProgress > 0.1 || isActivePhase}
                />
              </div>

              <h3 className="gesture-title">{currentStep.title}</h3>
              <p className="gesture-instruction">{currentStep.instruction}</p>

              <div className="recognition-status">
                {isActivePhase && currentStep.isDeactivation ? (
                  <span className="status-active">
                    <CheckCircle2 size={15} /> {power.name} Active — Tracking Hand
                  </span>
                ) : holdProgress > 0.05 ? (
                  <span className="status-holding">
                    <Radio size={15} /> Holding Gesture ({pct}%)
                  </span>
                ) : handsCount > 0 ? (
                  <span className="status-ready">{recognitionStatus}</span>
                ) : (
                  <span className="status-waiting">Show your hand in the camera view</span>
                )}
              </div>

              <div
                className="progress-track"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div className="progress-fill" style={{ width: `${pct}%` }} />
              </div>

              {typeof intensityLevel === 'number' && onChangeIntensity && (
                <div className="inline-intensity">
                  <div className="inline-intensity-head">
                    <span>Intensity</span>
                    <strong>Lv {intensityLevel}</strong>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={5}
                    step={1}
                    value={intensityLevel}
                    onChange={(e) => onChangeIntensity(Number(e.target.value))}
                    className="setting-slider"
                    aria-label="Effect Intensity"
                  />
                </div>
              )}

              {experienceMode === 'freeplay' && (
                <div className="freeplay-actions">
                  {gestures.map((g, idx) => (
                    <button
                      key={`${g.id}-${idx}`}
                      type="button"
                      className="quick-cast-btn"
                      onClick={() => onQuickTrigger(g.targetState, idx)}
                    >
                      {g.title.split('·').pop().trim()}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </aside>
  );
}
