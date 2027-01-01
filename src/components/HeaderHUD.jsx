import React from 'react';
import {
  Camera,
  Hand,
  Activity,
  Sparkles,
  Eye,
  Layers,
  Film,
  SlidersHorizontal,
  Pause,
  Play,
  ArrowLeft,
  HelpCircle,
  Info,
  Video,
} from 'lucide-react';

const MODES = [
  { id: 'reality', label: 'Reality', icon: Eye, desc: 'Clean webcam + hand VFX' },
  { id: 'mixed', label: 'Mixed Reality', icon: Layers, desc: 'Webcam + futuristic HUD' },
  { id: 'cinematic', label: 'Cinematic', icon: Film, desc: 'Full-screen dramatic VFX' },
];

export function HeaderHUD({
  currentPower,
  powerState,
  cameraStatus,
  trackingStatus,
  handsCount,
  fps,
  visualMode,
  onModeChange,
  experienceMode,
  isPaused,
  onTogglePause,
  onBackToSelection,
  onToggleSettings,
  settingsOpen,
  onOpenHelp,
  onOpenInfo,
  isRecording,
  onToggleRecord,
}) {
  const cameraBadgeClass =
    cameraStatus === 'live' ? 'badge-ok' : cameraStatus === 'starting' ? 'badge-warn' : 'badge-err';

  const trackingBadgeClass =
    handsCount > 0
      ? 'badge-ok'
      : trackingStatus === 'ready'
      ? 'badge-info'
      : trackingStatus === 'loading'
      ? 'badge-warn'
      : 'badge-err';

  return (
    <header className="hud-header">
      <div className="brand-block">
        <button
          type="button"
          className="icon-nav-btn"
          onClick={onBackToSelection}
          title="Return to Power Selection"
        >
          <ArrowLeft size={15} />
        </button>
        <div className="brand-logo">
          <Sparkles size={16} />
        </div>
        <div>
          <h1 className="brand-title">ANIMEVERSE</h1>
          <span className="brand-sub">{experienceMode.toUpperCase()} MODE</span>
        </div>
      </div>

      <div className="hud-telemetry">
        <div className="telemetry-pill" title="Current Ability">
          <span className="telemetry-label">ABILITY</span>
          <span className="telemetry-value" style={{ color: currentPower.accentColor }}>
            {experienceMode === 'combo' ? 'Rasengan + Chidori' : currentPower.name}
          </span>
          <span className={`state-tag state-${isPaused ? 'idle' : powerState}`}>
            {isPaused ? 'PAUSED' : powerState.toUpperCase()}
          </span>
        </div>

        <div className={`telemetry-pill ${cameraBadgeClass}`}>
          <Camera size={14} />
          <span className="telemetry-value">{cameraStatus.toUpperCase()}</span>
        </div>

        <div className={`telemetry-pill ${trackingBadgeClass}`}>
          <Hand size={14} />
          <span className="telemetry-value">
            {handsCount > 0
              ? `${handsCount} HAND${handsCount > 1 ? 'S' : ''}`
              : trackingStatus.toUpperCase()}
          </span>
        </div>

        <div className="telemetry-pill badge-info">
          <Activity size={14} />
          <span className="telemetry-value mono">{fps} FPS</span>
        </div>
      </div>

      <div className="hud-right-controls">
        <div className="mode-switcher" role="group" aria-label="Visual Modes">
          {MODES.map((m) => {
            const Icon = m.icon;
            const active = visualMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                className={`mode-btn ${active ? 'active' : ''}`}
                onClick={() => onModeChange(m.id)}
                title={m.desc}
              >
                <Icon size={14} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className={`icon-nav-btn ${isPaused ? 'recording-active' : ''}`}
          onClick={onTogglePause}
          title={isPaused ? 'Resume Simulation' : 'Pause Simulation'}
        >
          {isPaused ? <Play size={14} /> : <Pause size={14} />}
        </button>

        <button
          type="button"
          className={`icon-nav-btn ${isRecording ? 'recording-active' : ''}`}
          onClick={onToggleRecord}
          title={isRecording ? 'Stop & Save Local Recording' : 'Record Local WebM Video'}
        >
          <Video size={14} />
        </button>

        <button
          type="button"
          className="icon-nav-btn"
          onClick={onOpenInfo}
          title="Ability Information"
        >
          <Info size={14} />
        </button>

        <button
          type="button"
          className="icon-nav-btn"
          onClick={onOpenHelp}
          title="Help & Instructions"
        >
          <HelpCircle size={14} />
        </button>

        <button
          type="button"
          className={`settings-btn ${settingsOpen ? 'active' : ''}`}
          onClick={onToggleSettings}
          title="Settings"
        >
          <SlidersHorizontal size={14} />
        </button>
      </div>
    </header>
  );
}
