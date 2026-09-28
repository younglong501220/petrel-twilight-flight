import React from 'react';

interface PorcoAvatarProps {
  className?: string;
  size?: number; // Size in pixels
  mood?: 'normal' | 'determined' | 'injured' | 'victory';
  showBadge?: boolean;
}

export const PorcoAvatar: React.FC<PorcoAvatarProps> = ({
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
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className="drop-shadow-md select-none overflow-visible"
      >
        <defs>
          {/* Gradients for vintage Ghibli leather & skin tones */}
          <linearGradient id="capGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4e342e" />
            <stop offset="50%" stopColor="#3e2723" />
            <stop offset="100%" stopColor="#27140e" />
          </linearGradient>

          <linearGradient id="skinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8bbd0" />
            <stop offset="60%" stopColor="#f48fb1" />
            <stop offset="100%" stopColor="#e57373" />
          </linearGradient>

          <linearGradient id="goggleGlass" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#263238" />
            <stop offset="40%" stopColor="#102027" />
            <stop offset="100%" stopColor="#37474f" />
          </linearGradient>

          <linearGradient id="brassFrame" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffe082" />
            <stop offset="50%" stopColor="#ffb300" />
            <stop offset="100%" stopColor="#ff8f00" />
          </linearGradient>

          <linearGradient id="scarfGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#f5f5f5" />
          </linearGradient>
        </defs>

        {/* Vintage Aviator White Scarf Flying Around Neck */}
        <path
          d="M 28 80 C 20 86 16 92 12 95 C 18 97 32 92 38 88 Z"
          fill="url(#scarfGrad)"
          stroke="#b0bec5"
          strokeWidth="1.5"
        />
        <path
          d="M 30 76 Q 50 88 70 76 Q 80 84 68 88 Q 50 94 30 84 Z"
          fill="#fafafa"
          stroke="#cfd8dc"
          strokeWidth="1.5"
        />

        {/* Pig Ears (Sticking out of helmet) */}
        {/* Left Ear */}
        <polygon
          points="24,36 12,26 22,22"
          fill="url(#skinGrad)"
          stroke="#4e342e"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Right Ear */}
        <polygon
          points="76,36 88,26 78,22"
          fill="url(#skinGrad)"
          stroke="#4e342e"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Brown Leather Pilot Flight Helmet */}
        <ellipse
          cx="50"
          cy="48"
          rx="32"
          ry="30"
          fill="url(#capGrad)"
          stroke="#1b0000"
          strokeWidth="2.5"
        />

        {/* Ear Flaps of Cap */}
        <path
          d="M 20 46 C 18 58 20 70 26 76 C 29 74 30 68 28 58 Z"
          fill="#3e2723"
          stroke="#1b0000"
          strokeWidth="1.5"
        />
        <path
          d="M 80 46 C 82 58 80 70 74 76 C 71 74 70 68 72 58 Z"
          fill="#3e2723"
          stroke="#1b0000"
          strokeWidth="1.5"
        />

        {/* Buckle strap under chin */}
        <path
          d="M 26 75 Q 50 84 74 75"
          fill="none"
          stroke="#27140e"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Metal buckle */}
        <rect x="46" y="77" width="8" height="5" rx="1.5" fill="#ffd54f" stroke="#e65100" strokeWidth="1" />

        {/* Pig Face Skin Area (Lower half) */}
        <ellipse
          cx="50"
          cy="56"
          rx="25"
          ry="20"
          fill="url(#skinGrad)"
          stroke="#8d6e63"
          strokeWidth="1.5"
        />

        {/* Porco's Signature Round Flight Goggles / Sunglasses */}
        {/* Goggle Strap */}
        <path
          d="M 18 42 Q 50 38 82 42"
          fill="none"
          stroke="#1a1a1a"
          strokeWidth="4"
        />

        {/* Left Lens Frame */}
        <circle
          cx="37"
          cy="44"
          r="11.5"
          fill="url(#goggleGlass)"
          stroke="url(#brassFrame)"
          strokeWidth="2.8"
        />
        {/* Left Lens Specular Reflection */}
        <path
          d="M 31 39 Q 37 35 43 38"
          fill="none"
          stroke="rgba(255, 255, 255, 0.65)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Right Lens Frame */}
        <circle
          cx="63"
          cy="44"
          r="11.5"
          fill="url(#goggleGlass)"
          stroke="url(#brassFrame)"
          strokeWidth="2.8"
        />
        {/* Right Lens Reflection */}
        <path
          d="M 57 39 Q 63 35 69 38"
          fill="none"
          stroke="rgba(255, 255, 255, 0.65)"
          strokeWidth="2"
          strokeLinecap="round"
        />

        {/* Bridge linking goggles */}
        <path
          d="M 48 44 Q 50 42 52 44"
          fill="none"
          stroke="url(#brassFrame)"
          strokeWidth="3.2"
          strokeLinecap="round"
        />

        {/* Pig Snout (Oval Nose) */}
        <ellipse
          cx="50"
          cy="58"
          rx="11.5"
          ry="8"
          fill="#ff80ab"
          stroke="#c2185b"
          strokeWidth="1.8"
        />
        {/* Nostrils */}
        <ellipse cx="46.5" cy="58" rx="2.4" ry="3.5" fill="#880e4f" />
        <ellipse cx="53.5" cy="58" rx="2.4" ry="3.5" fill="#880e4f" />

        {/* Porco's Signature Thick Handlebar Mustache */}
        <path
          d="M 50 63 C 44 63 38 65 32 63 C 34 68 44 70 50 67 C 56 70 66 68 68 63 C 62 65 56 63 50 63 Z"
          fill="#3e2723"
          stroke="#21130d"
          strokeWidth="1.2"
        />

        {/* Smug / Determined Grin or Cigarette */}
        {mood === 'injured' ? (
          /* Bandage on cheek */
          <g>
            <rect x="27" y="58" width="8" height="8" rx="1" fill="#fff9c4" stroke="#fbc02d" strokeWidth="1" transform="rotate(20 27 58)" />
            <line x1="28" y1="62" x2="36" y2="62" stroke="#e0e0e0" strokeWidth="1" transform="rotate(20 27 58)" />
          </g>
        ) : (
          /* Signature unlit cigarette stub */
          <g>
            <rect x="58" y="65" width="8" height="2.2" rx="0.5" fill="#ffffff" stroke="#bdbdbd" strokeWidth="0.5" transform="rotate(15 58 65)" />
            <rect x="64" y="66.5" width="2.5" height="2.2" rx="0.3" fill="#ff7043" transform="rotate(15 58 65)" />
          </g>
        )}
      </svg>

      {/* Optional Gold Ace Aviator Badge Overlay */}
      {showBadge && (
        <span className="absolute -bottom-1 -right-1 bg-amber-500 text-stone-950 font-black text-[9px] px-1 py-0.2 rounded-full border border-amber-200 shadow">
          王牌
        </span>
      )}
    </div>
  );
};
