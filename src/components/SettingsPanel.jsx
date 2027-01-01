import React from 'react';
import { X, Zap, Flame, ShieldAlert, Volume2, RotateCcw, Sparkles } from 'lucide-react';

const INTENSITY_LABELS = {
  1: '1 · Subtle',
  2: '2 · Moderate',
  3: '3 · Standard',
  4: '4 · High',
  5: '5 · Overdrive',
};

export function SettingsPanel({ settings, cameras, onChange, onReset, onClose }) {
  return (
    <div className="settings-popover" role="dialog" aria-label="Power Settings">
      <div className="settings-header">
        <h3>SETTINGS & CUSTOMIZATION</h3>
        <button type="button" className="icon-close-btn" onClick={onClose} aria-label="Close settings">
          <X size={15} />
        </button>
      </div>

      <div className="setting-item">
        <div className="setting-label-row">
          <span className="setting-label">
            <Sparkles size={14} /> Global Effect Intensity
          </span>
          <span className="setting-val">{INTENSITY_LABELS[settings.globalIntensity]}</span>
        </div>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={settings.globalIntensity}
          onChange={(e) => onChange({ ...settings, globalIntensity: Number(e.target.value) })}
          className="setting-slider"
        />
      </div>

      <div className="setting-item">
        <div className="setting-label-row">
          <span className="setting-label">
            <Flame size={14} /> Rasengan Explosion
          </span>
          <span className="setting-val">{INTENSITY_LABELS[settings.explosionIntensity]}</span>
        </div>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={settings.explosionIntensity}
          onChange={(e) => onChange({ ...settings, explosionIntensity: Number(e.target.value) })}
          className="setting-slider"
        />
      </div>

      <div className="setting-item">
        <div className="setting-label-row">
          <span className="setting-label">
            <Zap size={14} /> Chidori Lightning
          </span>
          <span className="setting-val">{INTENSITY_LABELS[settings.lightningIntensity]}</span>
        </div>
        <input
          type="range"
          min={1}
          max={5}
          step={1}
          value={settings.lightningIntensity}
          onChange={(e) => onChange({ ...settings, lightningIntensity: Number(e.target.value) })}
          className="setting-slider"
        />
      </div>

      <div className="setting-select-grid">
        <label className="setting-select">
          <span>Visual Quality</span>
          <select
            value={settings.quality}
            onChange={(e) => onChange({ ...settings, quality: e.target.value })}
          >
            <option value="high">High</option>
            <option value="balanced">Balanced</option>
            <option value="performance">Performance</option>
          </select>
        </label>

        <label className="setting-select">
          <span>Preferred Hand</span>
          <select
            value={settings.handPreference}
            onChange={(e) => onChange({ ...settings, handPreference: e.target.value })}
          >
            <option value="any">Auto (Any)</option>
            <option value="right">Right Hand</option>
            <option value="left">Left Hand</option>
          </select>
        </label>
      </div>

      {cameras && cameras.length > 0 && (
        <label className="setting-select">
          <span>Camera Device</span>
          <select
            value={settings.cameraDeviceId}
            onChange={(e) => onChange({ ...settings, cameraDeviceId: e.target.value })}
          >
            <option value="">Default Webcam</option>
            {cameras.map((cam, idx) => (
              <option key={cam.deviceId} value={cam.deviceId}>
                {cam.label || `Camera ${idx + 1}`}
              </option>
            ))}
          </select>
        </label>
      )}

      <label className="setting-toggle">
        <div>
          <span className="setting-label">
            <Volume2 size={14} /> Procedural Sound FX
          </span>
        </div>
        <input
          type="checkbox"
          checked={settings.soundEnabled}
          onChange={(e) => onChange({ ...settings, soundEnabled: e.target.checked })}
        />
      </label>

      <label className="setting-toggle">
        <div>
          <span className="setting-label">
            <ShieldAlert size={14} /> Reduced Flashing
          </span>
          <span className="setting-desc">Softens screen flashes and shake.</span>
        </div>
        <input
          type="checkbox"
          checked={settings.reducedFlashing}
          onChange={(e) => onChange({ ...settings, reducedFlashing: e.target.checked })}
        />
      </label>

      <label className="setting-toggle">
        <div>
          <span className="setting-label">Swap Combo Hand Assignments</span>
          <span className="setting-desc">Swap Left and Right hand abilities in Combo Mode.</span>
        </div>
        <input
          type="checkbox"
          checked={Boolean(settings.swapComboHands)}
          onChange={(e) => onChange({ ...settings, swapComboHands: e.target.checked })}
        />
      </label>

      <label className="setting-toggle">
        <div>
          <span className="setting-label">Skip Tutorials by Default</span>
        </div>
        <input
          type="checkbox"
          checked={settings.skipTutorialDefault}
          onChange={(e) => onChange({ ...settings, skipTutorialDefault: e.target.checked })}
        />
      </label>

      <button type="button" className="reset-settings-btn" onClick={onReset}>
        <RotateCcw size={13} /> Reset All Settings
      </button>
    </div>
  );
}
