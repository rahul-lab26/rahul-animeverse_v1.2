import React from 'react';
import { X, Camera, Hand, Sparkles, ShieldCheck } from 'lucide-react';
import { GESTURE_CATALOG } from '../core/gestureEngine';
import { GestureIllustration } from './GestureIcons';

export function HelpModal({ onClose }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-label="Help and Instructions">
      <div className="modal-card">
        <div className="modal-header">
          <h2>ANIMEVERSE · HELP & CONTROLS</h2>
          <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close help">
            <X size={16} />
          </button>
        </div>

        <div className="help-grid">
          <div className="help-block">
            <h3>
              <Camera size={15} /> Local Webcam & Privacy
            </h3>
            <p>
              All hand and face tracking runs 100% locally in your browser using MediaPipe WASM.
              No video frames leave your device. Allow webcam access when prompted.
            </p>
          </div>

          <div className="help-block">
            <h3>
              <Sparkles size={15} /> Visual & Experience Modes
            </h3>
            <p>
              Switch anytime between <strong>Reality</strong> (clean AR),{' '}
              <strong>Mixed Reality</strong> (HUD + hand telemetry), and{' '}
              <strong>Cinematic</strong> (letterbox + dramatic bloom). Try{' '}
              <strong>Free Play</strong>, <strong>Training</strong>, or <strong>Combo</strong> modes.
            </p>
          </div>

          <div className="help-block">
            <h3>
              <ShieldCheck size={15} /> Accessibility & Performance
            </h3>
            <p>
              Open <strong>Settings</strong> to enable <strong>Reduced Flashing</strong>, adjust
              Global/Explosion/Lightning intensity, select your preferred camera or hand, or switch
              Visual Quality.
            </p>
          </div>
        </div>

        <div className="help-gestures">
          <h3>
            <Hand size={15} /> Recognized Hand Gestures
          </h3>
          <div className="help-gesture-row">
            {GESTURE_CATALOG.map((g) => (
              <div key={g.id} className="help-gesture-item">
                <GestureIllustration gestureId={g.id} active />
                <strong>{g.label}</strong>
                <span>{g.description}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
