import React from 'react';
import { Zap } from 'lucide-react';
import { AbilityPreviewSvg } from './AbilityPreviewSvg';

export function PowerDashboard({ powers, selectedId, onSelect }) {
  return (
    <aside className="power-dashboard">
      <div className="panel-header">
        <h2>ABILITIES</h2>
        <span className="panel-badge">{powers.length} MODULES</span>
      </div>

      <div className="power-list">
        {powers.map((power) => {
          const isSelected = power.id === selectedId;
          return (
            <button
              key={power.id}
              type="button"
              className={`power-card ${isSelected ? 'selected' : ''}`}
              onClick={() => onSelect(power.id)}
            >
              <div className="power-card-row">
                <div className="power-card-thumb">
                  <AbilityPreviewSvg id={power.id} />
                </div>
                <div className="power-card-info">
                  <div className="power-card-top">
                    <span className="power-name">{power.name}</span>
                    <span className="power-status-ready">
                      <Zap size={10} /> LIVE
                    </span>
                  </div>
                  <div className="power-meta">
                    <span>{power.subtitle}</span>
                    <span className="power-anime">{power.anime}</span>
                  </div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
