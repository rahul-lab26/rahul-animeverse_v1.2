import React from 'react';
import { Play, SlidersHorizontal, ArrowLeft, Layers } from 'lucide-react';

export function PauseMenu({ currentPower, onResume, onChangePower, onOpenSettings, onExit }) {
  return (
    <div className="modal-backdrop" role="dialog" aria-label="Simulation Paused">
      <div className="pause-menu-card">
        <span className="pause-kicker">SIMULATION PAUSED</span>
        <h2>{currentPower.name}</h2>
        <p className="pause-sub">{currentPower.subtitle}</p>

        <div className="pause-actions">
          <button type="button" className="start-exp-btn pause-primary" onClick={onResume}>
            <Play size={16} /> Resume Experience
          </button>
          <button type="button" className="ghost-btn pause-secondary" onClick={onChangePower}>
            <Layers size={15} /> Switch Power
          </button>
          <button type="button" className="ghost-btn pause-secondary" onClick={onOpenSettings}>
            <SlidersHorizontal size={15} /> Settings
          </button>
          <button type="button" className="ghost-btn pause-secondary" onClick={onExit}>
            <ArrowLeft size={15} /> Exit to Home
          </button>
        </div>
      </div>
    </div>
  );
}
