import React from "react";

/**
 * Small ornate gold masquerade mask used purely as a subtle decorative accent
 * (never an app logo or brand mark).
 */
export function MasqueradeMaskAccent({ className = "w-12 h-6" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 120 52"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="maskGold" x1="10" y1="6" x2="110" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F6E2A8" />
          <stop offset="48%" stopColor="#D8B66A" />
          <stop offset="100%" stopColor="#9C7830" />
        </linearGradient>
      </defs>
      {/* Ornate upper filigree */}
      <path
        d="M60 5C55 11 49 12 43 10C35 7 25 9 14 14C8 17 5 22 9 28C14 35 23 41 34 42C44 43 52 38 60 32C68 38 76 43 86 42C97 41 106 35 111 28C115 22 112 17 106 14C95 9 85 7 77 10C71 12 65 11 60 5Z"
        fill="url(#maskGold)"
        fillOpacity="0.16"
        stroke="url(#maskGold)"
        strokeWidth="1.75"
      />
      {/* Eye cutouts */}
      <path
        d="M23 24C27 18.5 39 18 46 24.5C40 30 29 30 23 24Z"
        fill="#08090C"
        stroke="url(#maskGold)"
        strokeWidth="1.4"
      />
      <path
        d="M97 24C93 18.5 81 18 74 24.5C80 30 91 30 97 24Z"
        fill="#08090C"
        stroke="url(#maskGold)"
        strokeWidth="1.4"
      />
      {/* Center diamond crest */}
      <path d="M60 11L63.5 17.5L60 23L56.5 17.5L60 11Z" fill="url(#maskGold)" />
      {/* Delicate filigree swirls */}
      <path
        d="M17 18C22 14 31 13 38 16M103 18C98 14 89 13 82 16"
        stroke="#F4D995"
        strokeWidth="1"
        strokeLinecap="round"
        opacity="0.8"
      />
    </svg>
  );
}

/**
 * Corner ornate gold mask + dark-red feather accent for Stage Display bottom-left corner.
 * Positioned strictly away from ticket numbers and winner names.
 */
export function StageCornerMasquerade({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 280 220"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="featherCrimson1" x1="60" y1="15" x2="140" y2="155" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#8E2236" />
          <stop offset="55%" stopColor="#5A1322" />
          <stop offset="100%" stopColor="#26070D" />
        </linearGradient>
        <linearGradient id="featherCrimson2" x1="120" y1="30" x2="165" y2="155" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7A1D2F" />
          <stop offset="100%" stopColor="#2B0810" />
        </linearGradient>
        <linearGradient id="stageMaskGold" x1="15" y1="120" x2="215" y2="205" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FAE5AE" />
          <stop offset="40%" stopColor="#D8B66A" />
          <stop offset="78%" stopColor="#A67F35" />
          <stop offset="100%" stopColor="#F2D48A" />
        </linearGradient>
      </defs>

      {/* Dark-red velvet feathers fanning upward behind the mask */}
      <g opacity="0.92">
        <path
          d="M108 148C84 112 72 64 90 16C116 42 134 86 126 144Z"
          fill="url(#featherCrimson1)"
          stroke="#9E2A3F"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <path
          d="M98 148C64 118 40 78 44 34C76 52 104 92 114 146Z"
          fill="url(#featherCrimson2)"
          stroke="#8B2437"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        <path
          d="M120 150C122 106 142 62 174 34C178 72 162 118 134 152Z"
          fill="url(#featherCrimson2)"
          stroke="#A83248"
          strokeOpacity="0.4"
          strokeWidth="1"
        />
        {/* Feather spine highlights */}
        <path d="M92 22C102 64 110 104 116 144" stroke="#D8B66A" strokeOpacity="0.28" strokeWidth="1" />
        <path d="M48 40C68 74 88 108 106 144" stroke="#D8B66A" strokeOpacity="0.22" strokeWidth="1" />
        <path d="M170 40C156 78 142 114 128 148" stroke="#D8B66A" strokeOpacity="0.22" strokeWidth="1" />
      </g>

      {/* Ornate gold masquerade mask resting at lower-left */}
      <g transform="translate(-8, 108) rotate(-5)">
        <path
          d="M110 16C98 28 84 31 68 25C48 18 28 22 10 34C0 41 -4 52 5 64C18 82 38 94 62 94C84 94 98 83 110 70C122 83 136 94 158 94C182 94 202 82 215 64C224 52 220 41 210 34C192 22 172 18 152 25C136 31 122 28 110 16Z"
          fill="#1A1215"
          stroke="url(#stageMaskGold)"
          strokeWidth="2.8"
        />
        {/* Filigree gold sheen overlay */}
        <path
          d="M110 22C98 33 84 36 68 30C49 23 30 27 14 38C6 44 4 53 11 62C22 77 41 88 62 88C82 88 95 78 110 64C125 78 138 88 158 88C179 88 198 77 209 62C216 53 214 44 206 38C190 27 171 23 152 30C136 36 122 33 110 22Z"
          fill="url(#stageMaskGold)"
          fillOpacity="0.26"
        />
        {/* Eye openings */}
        <path
          d="M34 55C45 41 72 41 87 57C74 71 49 71 34 55Z"
          fill="#08090C"
          stroke="url(#stageMaskGold)"
          strokeWidth="2.2"
        />
        <path
          d="M186 55C175 41 148 41 133 57C146 71 171 71 186 55Z"
          fill="#08090C"
          stroke="url(#stageMaskGold)"
          strokeWidth="2.2"
        />
        {/* Centerpiece crest */}
        <path d="M110 26L117 42L110 56L103 42L110 26Z" fill="url(#stageMaskGold)" />
        {/* Delicate lace dots */}
        <circle cx="60" cy="36" r="2.2" fill="#F4D995" />
        <circle cx="160" cy="36" r="2.2" fill="#F4D995" />
        <circle cx="30" cy="44" r="1.8" fill="#F4D995" />
        <circle cx="190" cy="44" r="1.8" fill="#F4D995" />
      </g>
    </svg>
  );
}

/**
 * Deep burgundy velvet curtains draped subtly at the far left & right edges of the 16:9 Stage.
 */
export function StageVelvetCurtains() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* Left curtain drape */}
      <div
        className="absolute -left-8 -top-6 h-[112%] w-[18%] min-w-[140px] max-w-[300px]"
        style={{
          background:
            "linear-gradient(108deg, #350912 0%, #591423 24%, #2B070F 44%, #651B2A 62%, rgba(45,8,16,0.55) 82%, transparent 100%)",
          clipPath: "polygon(0 0, 100% 0, 62% 38%, 48% 72%, 58% 100%, 0 100%)",
          filter: "drop-shadow(18px 0 28px rgba(0,0,0,0.75))",
        }}
      />
      {/* Left subtle gold trim */}
      <div
        className="absolute left-0 top-0 h-full w-[16%] min-w-[120px] max-w-[260px] opacity-30"
        style={{
          background:
            "linear-gradient(112deg, transparent 74%, rgba(216,182,106,0.45) 79%, transparent 83%)",
        }}
      />

      {/* Right curtain drape */}
      <div
        className="absolute -right-8 -top-6 h-[112%] w-[18%] min-w-[140px] max-w-[300px]"
        style={{
          background:
            "linear-gradient(252deg, #350912 0%, #591423 24%, #2B070F 44%, #651B2A 62%, rgba(45,8,16,0.55) 82%, transparent 100%)",
          clipPath: "polygon(0 0, 100% 0, 100% 100%, 42% 100%, 52% 72%, 38% 38%)",
          filter: "drop-shadow(-18px 0 28px rgba(0,0,0,0.75))",
        }}
      />
    </div>
  );
}
