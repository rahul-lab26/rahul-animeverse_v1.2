import React from 'react';

export function AbilityPreviewSvg({ id }) {
  switch (id) {
    case 'rasengan':
      return (
        <svg viewBox="0 0 64 64" className="ability-preview-svg" aria-hidden="true">
          <defs>
            <radialGradient id="prev-rasengan" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#e0f2fe" />
              <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#0284c7" stopOpacity="0" />
            </radialGradient>
          </defs>
          <circle cx="32" cy="32" r="24" fill="url(#prev-rasengan)" />
          <ellipse cx="32" cy="32" rx="20" ry="8" fill="none" stroke="#bae6fd" strokeWidth="1.8" transform="rotate(-28 32 32)" />
          <ellipse cx="32" cy="32" rx="20" ry="8" fill="none" stroke="#38bdf8" strokeWidth="1.6" transform="rotate(32 32 32)" />
          <circle cx="32" cy="32" r="7" fill="#ffffff" opacity="0.9" />
        </svg>
      );
    case 'chidori':
      return (
        <svg viewBox="0 0 64 64" className="ability-preview-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="18" fill="rgba(56, 189, 248, 0.2)" />
          <path
            d="M36 8 L22 31 H33 L26 56 L44 30 H32 Z"
            fill="#e0f2fe"
            stroke="#38bdf8"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M12 22 L20 26 M44 20 L52 16 M46 42 L54 46" stroke="#60a5fa" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'hollow-purple':
      return (
        <svg viewBox="0 0 64 64" className="ability-preview-svg" aria-hidden="true">
          <circle cx="22" cy="32" r="10" fill="rgba(56, 189, 248, 0.35)" stroke="#38bdf8" strokeWidth="1.4" />
          <circle cx="42" cy="32" r="10" fill="rgba(244, 63, 94, 0.35)" stroke="#f43f5e" strokeWidth="1.4" />
          <circle cx="32" cy="32" r="13" fill="rgba(168, 85, 247, 0.65)" stroke="#e9d5ff" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="5" fill="#ffffff" />
        </svg>
      );
    case 'sharingan':
      return (
        <svg viewBox="0 0 64 64" className="ability-preview-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="22" fill="rgba(185, 28, 28, 0.85)" stroke="#171719" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="13" fill="none" stroke="#171719" strokeWidth="1.6" />
          <circle cx="32" cy="32" r="5" fill="#171719" />
          <circle cx="32" cy="19" r="3" fill="#171719" />
          <circle cx="43.2" cy="38.5" r="3" fill="#171719" />
          <circle cx="20.8" cy="38.5" r="3" fill="#171719" />
        </svg>
      );
    case 'domain-expansion':
      return (
        <svg viewBox="0 0 64 64" className="ability-preview-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="23" fill="rgba(139, 92, 246, 0.16)" stroke="#a78bfa" strokeWidth="1.6" />
          <polygon points="32,12 49,42 15,42" fill="none" stroke="#c4b5fd" strokeWidth="1.6" />
          <polygon points="32,52 49,22 15,22" fill="none" stroke="#8b5cf6" strokeWidth="1.6" />
          <circle cx="32" cy="32" r="4" fill="#ede9fe" />
        </svg>
      );
    case 'energy-shield':
      return (
        <svg viewBox="0 0 64 64" className="ability-preview-svg" aria-hidden="true">
          <circle cx="32" cy="32" r="23" fill="rgba(245, 158, 11, 0.14)" stroke="#fef3c7" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="19" fill="none" stroke="#fb923c" strokeWidth="1.5" strokeDasharray="6 4" />
          <rect x="20" y="20" width="24" height="24" fill="none" stroke="#f59e0b" strokeWidth="1.4" />
          <rect x="20" y="20" width="24" height="24" fill="none" stroke="#fbbf24" strokeWidth="1.4" transform="rotate(45 32 32)" />
        </svg>
      );
    case 'energy-blast':
    default:
      return (
        <svg viewBox="0 0 64 64" className="ability-preview-svg" aria-hidden="true">
          <circle cx="24" cy="32" r="12" fill="rgba(34, 211, 238, 0.35)" stroke="#22d3ee" strokeWidth="1.6" />
          <path d="M24 24 L56 28 L56 36 L24 40 Z" fill="rgba(56, 189, 248, 0.6)" />
          <circle cx="24" cy="32" r="6" fill="#ffffff" />
        </svg>
      );
  }
}
