import React from 'react';
import { Play, SlidersHorizontal, HelpCircle, Wand2, Layers, Eye, Film } from 'lucide-react';
import { AbilityPreviewSvg } from './AbilityPreviewSvg';

const EXPERIENCE_MODES = [
  { id: 'guided', label: 'Guided Tutorial', desc: 'Step-by-step gesture mastery' },
  { id: 'freeplay', label: 'Free Play', desc: 'Unrestricted instant power casting' },
  { id: 'training', label: 'Power Training', desc: 'Track gesture accuracy & streak' },
  { id: 'combo', label: 'Combo Mode', desc: 'Interactive multi-power fusion' },
];

const VISUAL_MODES = [
  { id: 'reality', label: 'Reality', icon: Eye },
  { id: 'mixed', label: 'Mixed Reality', icon: Layers },
  { id: 'cinematic', label: 'Cinematic', icon: Film },
];

export function LandingScreen({
  powers,
  selectedPowerId,
  onSelectPower,
  visualMode,
  onSelectVisualMode,
  experienceMode,
  onSelectExperienceMode,
  onStart,
  onOpenSettings,
  onOpenHelp,
  onOpenCustomBuilder,
}) {
  const selectedPower = powers.find((p) => p.id === selectedPowerId) || powers[0];

  return (
    <div className="landing-overlay">
      <div className="landing-ambient-orb orb-a" aria-hidden="true" />
      <div className="landing-ambient-orb orb-b" aria-hidden="true" />

      <div className="landing-card">
        <div className="landing-topbar">
          <div className="landing-hero-title">
            <span className="hero-kicker">REAL-TIME GESTURE ENGINE</span>
            <h1 className="hero-title">ANIMEVERSE</h1>
          </div>

          <div className="landing-actions">
            <button type="button" className="ghost-btn" onClick={onOpenCustomBuilder}>
              <Wand2 size={14} /> Custom Builder
            </button>
            <button type="button" className="ghost-btn" onClick={onOpenHelp}>
              <HelpCircle size={14} /> Help
            </button>
            <button type="button" className="ghost-btn" onClick={onOpenSettings}>
              <SlidersHorizontal size={14} /> Settings
            </button>
          </div>
        </div>

        <section className="landing-section">
          <div className="section-label">SELECT YOUR POWER</div>
          <div className="landing-power-grid">
            {powers.map((p) => {
              const active = p.id === selectedPowerId && experienceMode !== 'combo';
              return (
                <button
                  key={p.id}
                  type="button"
                  className={`landing-power-tile ${active ? 'selected' : ''}`}
                  onClick={() => {
                    onSelectPower(p.id);
                    if (experienceMode === 'combo') onSelectExperienceMode('guided');
                  }}
                >
                  <div className="tile-visual">
                    <AbilityPreviewSvg id={p.id} />
                  </div>
                  <div className="tile-body">
                    <div className="tile-top">
                      <span className="tile-name">{p.name}</span>
                      <span className="tile-anime">{p.anime}</span>
                    </div>
                    <p className="tile-desc">{p.subtitle}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        <div className="landing-two-col">
          <section className="landing-section">
            <div className="section-label">EXPERIENCE MODE</div>
            <div className="pill-grid">
              {EXPERIENCE_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`choice-pill ${experienceMode === m.id ? 'active' : ''}`}
                  onClick={() => onSelectExperienceMode(m.id)}
                >
                  <strong>{m.label}</strong>
                  <span>{m.desc}</span>
                </button>
              ))}
            </div>
          </section>

          <section className="landing-section">
            <div className="section-label">VISUAL MODE</div>
            <div className="pill-grid">
              {VISUAL_MODES.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    className={`choice-pill ${visualMode === m.id ? 'active' : ''}`}
                    onClick={() => onSelectVisualMode(m.id)}
                  >
                    <strong>
                      <Icon size={13} /> {m.label}
                    </strong>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        <div className="landing-footer">
          <div className="selected-summary">
            <span className="summary-kicker">
              {experienceMode === 'combo' ? 'COMBO READY' : selectedPower.name.toUpperCase()}
            </span>
            <p>
              {experienceMode === 'combo'
                ? 'Combine Rasengan, Chidori, Hollow Purple, Energy Shield, and Energy Blast.'
                : selectedPower.description}
            </p>
          </div>
          <button type="button" className="start-exp-btn" onClick={onStart}>
            <Play size={17} />
            <span>START EXPERIENCE</span>
          </button>
        </div>
      </div>
    </div>
  );
}
