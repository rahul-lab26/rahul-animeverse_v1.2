import React, { useState } from 'react';
import { X, Wand2, Play } from 'lucide-react';
import { GESTURE_CATALOG } from '../core/gestureEngine';

export function CustomBuilderModal({ powers, onCreateCustom, onClose }) {
  const [name, setName] = useState('Azure Tempest');
  const [basePowerId, setBasePowerId] = useState('rasengan');
  const [step1, setStep1] = useState('open_palm');
  const [step2, setStep2] = useState('thumb_index_pinch');
  const [step3, setStep3] = useState('closed_fist');

  const handleSubmit = (e) => {
    e.preventDefault();
    const base = powers.find((p) => p.id === basePowerId) || powers[0];
    const customPower = {
      ...base,
      id: `custom-${Date.now()}`,
      name: name.trim() || 'Custom Power',
      subtitle: `Custom ${base.name} Variant`,
      anime: 'Custom Build',
      gestures: [
        {
          id: step1,
          title: 'Step 1 · Charge',
          instruction: `Perform ${GESTURE_CATALOG.find((g) => g.id === step1)?.label} to charge.`,
          holdMs: 550,
          targetState: base.gestures[0]?.targetState || 'charging',
        },
        {
          id: step2,
          title: 'Step 2 · Activate',
          instruction: `Perform ${GESTURE_CATALOG.find((g) => g.id === step2)?.label} to activate.`,
          holdMs: 500,
          targetState: base.gestures[1]?.targetState || 'active',
        },
        {
          id: step3,
          title: 'Step 3 · Release',
          instruction: `Perform ${GESTURE_CATALOG.find((g) => g.id === step3)?.label} to release.`,
          holdMs: 450,
          targetState: base.gestures[base.gestures.length - 1]?.targetState || 'cooldown',
          isDeactivation: true,
        },
      ],
    };
    onCreateCustom(customPower);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-label="Custom Ability Builder">
      <form className="modal-card" onSubmit={handleSubmit}>
        <div className="modal-header">
          <h2>
            <Wand2 size={16} /> CUSTOM ABILITY & GESTURE BUILDER
          </h2>
          <button type="button" className="icon-close-btn" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="builder-fields">
          <label className="builder-field">
            <span>Ability Name</span>
            <input
              type="text"
              value={name}
              maxLength={28}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          <label className="builder-field">
            <span>Visual Effect Engine</span>
            <select value={basePowerId} onChange={(e) => setBasePowerId(e.target.value)}>
              {powers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.subtitle})
                </option>
              ))}
            </select>
          </label>

          <div className="builder-steps-grid">
            <label className="builder-field">
              <span>Step 1 · Charge Gesture</span>
              <select value={step1} onChange={(e) => setStep1(e.target.value)}>
                {GESTURE_CATALOG.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="builder-field">
              <span>Step 2 · Activate Gesture</span>
              <select value={step2} onChange={(e) => setStep2(e.target.value)}>
                {GESTURE_CATALOG.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="builder-field">
              <span>Step 3 · Release Gesture</span>
              <select value={step3} onChange={(e) => setStep3(e.target.value)}>
                {GESTURE_CATALOG.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        <div className="builder-footer">
          <button type="submit" className="start-exp-btn">
            <Play size={15} /> Launch Custom Ability
          </button>
        </div>
      </form>
    </div>
  );
}
