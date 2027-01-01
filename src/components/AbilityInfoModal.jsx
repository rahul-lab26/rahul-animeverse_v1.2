import React from 'react';
import { X, Sparkles } from 'lucide-react';

export function AbilityInfoModal({ power, onClose }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-label="Ability Information">
      <div className="modal-card">
        <div className="modal-header">
          <h2>
            <Sparkles size={16} style={{ color: power.accentColor }} /> {power.name} · {power.subtitle}
          </h2>
          <button type="button" className="icon-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="ability-info-body">
          <div className="info-meta-row">
            <span className="info-chip">Origin: {power.anime}</span>
            <span className="info-chip">Status: Real-Time Ready</span>
            <span className="info-chip">{power.gestures.length} Gesture Phases</span>
          </div>
          <p className="info-desc">{power.description}</p>

          <div className="info-sequence">
            <h3>Gesture Sequence</h3>
            <ol>
              {power.gestures.map((g, idx) => (
                <li key={`${g.id}-${idx}`}>
                  <strong>{g.title}</strong> — {g.instruction}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
