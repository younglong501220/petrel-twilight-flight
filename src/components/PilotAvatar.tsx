import React from 'react';

interface PilotAvatarProps {
  className?: string;
  size?: number; // Size in pixels
  mood?: 'normal' | 'determined' | 'injured' | 'victory';
  showBadge?: boolean;
}

/**
 * Otto the sea-otter aviator: round brown face, cream muzzle, whiskers,
 * green leather cap with clear goggles pushed up, orange scarf.
 */
export const PilotAvatar: React.FC<PilotAvatarProps> = ({
  className = '',
  size = 54,
  mood = 'normal',
  showBadge = false,
}) => {
  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" width={size} height={size} className="drop-shadow-md select-none overflow-visible">
        <defs>
          <radialGradient id="otterFur" cx="45%" cy="40%" r="65%">
            <stop offset="0%" stopColor="#a1724e" />
            <stop offset="100%" stopColor="#6d4a30" />
          </radialGradient>
        </defs>

        {/* Orange scarf */}
        <path d="M28 78 Q50 90 72 78 L74 86 Q50 98 26 86 Z" fill="#f97316" />
        <path d="M68 82 Q84 84 92 76 L94 82 Q84 92 70 88 Z" fill="#fb923c" />

        {/* Round ears */}
        <circle cx="24" cy="34" r="8" fill="#6d4a30" />
        <circle cx="76" cy="34" r="8" fill="#6d4a30" />
        <circle cx="24" cy="34" r="4" fill="#4a3020" />
        <circle cx="76" cy="34" r="4" fill="#4a3020" />

        {/* Head */}
        <ellipse cx="50" cy="52" rx="29" ry="27" fill="url(#otterFur)" />

        {/* Green leather cap */}
        <path d="M22 44 Q24 18 50 16 Q76 18 78 44 Q64 36 50 36 Q36 36 22 44 Z" fill="#2f6b4f" />
        <rect x="24" y="36" width="52" height="5" rx="2" fill="#24543e" />

        {/* Clear goggles pushed up on the cap */}
        <circle cx="39" cy="30" r="7" fill="#bae6fd" stroke="#b8860b" strokeWidth="2.5" />
        <circle cx="61" cy="30" r="7" fill="#bae6fd" stroke="#b8860b" strokeWidth="2.5" />
        <circle cx="37" cy="28" r="2" fill="#ffffff" />
        <circle cx="59" cy="28" r="2" fill="#ffffff" />

        {/* Eyes */}
        {mood === 'injured' ? (
          <g stroke="#1c1917" strokeWidth="2" strokeLinecap="round">
            <path d="M36 48 L42 52 M42 48 L36 52" />
            <path d="M58 48 L64 52 M64 48 L58 52" />
          </g>
        ) : (
          <g fill="#1c1917">
            <circle cx="39" cy="50" r="3.2" />
            <circle cx="61" cy="50" r="3.2" />
            <circle cx="40" cy="49" r="1" fill="#ffffff" />
            <circle cx="62" cy="49" r="1" fill="#ffffff" />
          </g>
        )}

        {/* Cream muzzle */}
        <ellipse cx="50" cy="63" rx="15" ry="11" fill="#f3e3c8" />
        {/* Nose */}
        <ellipse cx="50" cy="58" rx="5" ry="3.5" fill="#2b1d14" />
        {/* Mouth */}
        {mood === 'injured' ? (
          <path d="M44 68 Q50 64 56 68" stroke="#2b1d14" strokeWidth="1.8" fill="none" />
        ) : (
          <path d="M44 66 Q50 71 56 66" stroke="#2b1d14" strokeWidth="1.8" fill="none" />
        )}
        {/* Whiskers */}
        <g stroke="#f8fafc" strokeWidth="1.2" strokeLinecap="round">
          <path d="M36 62 L22 59 M36 65 L22 66" />
          <path d="M64 62 L78 59 M64 65 L78 66" />
        </g>
      </svg>

      {showBadge && (
        <span className="absolute -bottom-1 -right-1 bg-amber-500 text-stone-950 font-black text-[9px] px-1 py-0.2 rounded-full border border-amber-200 shadow">
          王牌
        </span>
      )}
    </div>
  );
};
