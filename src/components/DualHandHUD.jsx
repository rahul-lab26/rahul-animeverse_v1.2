import React from 'react';
import { Hand } from 'lucide-react';

export function DualHandHUD({ status, preset, swapHands }) {
  if (!status || !preset) return null;

  const leftAbility = swapHands ? preset.abilityB : preset.abilityA;
  const rightAbility = swapHands ? preset.abilityA : preset.abilityB;
  const readinessPct = Math.round((status.fusionReadiness || 0) * 100);
  const distText = status.distanceRatio < 50 ? `${status.distanceRatio.toFixed(1)}x` : '—';

  return (
    <div className="dual-hand-hud" aria-label="Dual-Hand Combo Status">
      <div className={`hand-slot ${status.leftDetected ? 'detected' : 'lost'}`}>
        <div className="hand-slot-head">
          <Hand size={12} />
          <span>LEFT HAND</span>
          <span className="hand-badge">{status.leftDetected ? 'ON' : 'LOST'}</span>
        </div>
        <div className="hand-ability">{leftAbility}</div>
        <div className="hand-gesture">{status.leftGesture.replace(/_/g, ' ')}</div>
      </div>

      <div className="combo-center-status">
        <div className="combo-stage-pill">{status.comboState.replace(/_/g, ' ')}</div>
        <div className="combo-dist-row">
          <span>DIST: {distText}</span>
          <span>FUSION: {readinessPct}%</span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${readinessPct}%` }} />
        </div>
      </div>

      <div className={`hand-slot ${status.rightDetected ? 'detected' : 'lost'}`}>
        <div className="hand-slot-head">
          <Hand size={12} />
          <span>RIGHT HAND</span>
          <span className="hand-badge">{status.rightDetected ? 'ON' : 'LOST'}</span>
        </div>
        <div className="hand-ability">{rightAbility}</div>
        <div className="hand-gesture">{status.rightGesture.replace(/_/g, ' ')}</div>
      </div>
    </div>
  );
}
