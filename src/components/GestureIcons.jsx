import React from 'react';

export function GestureIllustration({ gestureId, active = false }) {
  const stroke = active ? '#22d3ee' : '#94a3b8';
  const glow = active ? 'rgba(34, 211, 238, 0.35)' : 'rgba(148, 163, 184, 0.1)';

  switch (gestureId) {
    case 'open_palm':
      return (
        <svg viewBox="0 0 80 80" className="gesture-svg" aria-hidden="true">
          <circle cx="40" cy="44" r="26" fill={glow} />
          <path
            d="M25 46 V24 a3 3 0 0 1 6 0 V38 M31 38 V17 a3 3 0 0 1 6 0 V36 M37 36 V15 a3 3 0 0 1 6 0 V36 M43 36 V20 a3 3 0 0 1 6 0 V41 M49 44 L57 35 a3 3 0 0 1 4.5 4 L51 54 C48 61 43 65 36 65 C29 65 25 59 25 52 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="38" cy="49" r="5" fill={active ? '#38bdf8' : 'none'} stroke={stroke} strokeWidth="1.5" />
        </svg>
      );

    case 'thumb_index_pinch':
      return (
        <svg viewBox="0 0 80 80" className="gesture-svg" aria-hidden="true">
          <circle cx="35" cy="30" r="14" fill={glow} />
          <path
            d="M28 54 C28 45 31 36 37 30 C39 28 42 29 41 32 C39 37 37 42 37 46"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M46 44 C46 37 43 31 38 29"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M28 54 C28 62 34 66 42 66 C50 66 55 60 55 52 L55 42 a2.8 2.8 0 0 0-5.5 0 V47 M49.5 46 V40 a2.8 2.8 0 0 0-5.5 0"
            fill="none"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <circle cx="37" cy="29" r="4" fill={active ? '#38bdf8' : '#a855f7'} />
        </svg>
      );

    case 'closed_fist':
      return (
        <svg viewBox="0 0 80 80" className="gesture-svg" aria-hidden="true">
          <circle cx="40" cy="44" r="22" fill={glow} />
          <rect
            x="24"
            y="28"
            width="32"
            height="32"
            rx="12"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
          />
          <path
            d="M32 28 V40 M40 28 V40 M48 28 V40 M24 44 H44"
            stroke={stroke}
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </svg>
      );

    case 'pointing':
      return (
        <svg viewBox="0 0 80 80" className="gesture-svg" aria-hidden="true">
          <circle cx="38" cy="24" r="14" fill={glow} />
          <path
            d="M34 44 V16 a3.2 3.2 0 0 1 6.4 0 V44"
            fill="none"
            stroke={stroke}
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <path
            d="M28 44 H51 V54 C51 61 46 65 39 65 C32 65 28 60 28 53 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="37.2" cy="15" r="4" fill={active ? '#60a5fa' : '#38bdf8'} />
        </svg>
      );

    case 'two_finger_seal':
    default:
      return (
        <svg viewBox="0 0 80 80" className="gesture-svg" aria-hidden="true">
          <circle cx="40" cy="42" r="22" fill={glow} />
          <path
            d="M33 44 V18 a3 3 0 0 1 6 0 V42 M39 42 V16 a3 3 0 0 1 6 0 V44"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M29 44 H51 V54 C51 61 46 65 39 65 C33 65 29 61 29 54 Z"
            fill="none"
            stroke={stroke}
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}
