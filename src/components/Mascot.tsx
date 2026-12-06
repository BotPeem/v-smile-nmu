import { useId } from 'react';

export type MascotState = 'welcome' | 'listening' | 'breathing' | 'caring_hug' | 'gentle_alert';

export interface MascotProps {
  state?: MascotState;
  size?: number;
  className?: string;
  animate?: boolean;
}

export function Mascot({ state = 'welcome', size = 100, className = '', animate = true }: MascotProps) {
  const uid = useId().replace(/:/g, '');

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none ${animate ? 'animate-float-gentle' : ''} ${className}`}
      style={{ width: size, height: size * 0.9 }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 110"
        className="w-full h-full drop-shadow-[0_6px_12px_rgba(2,132,199,0.10)] dark:drop-shadow-[0_0_16px_rgba(186,230,253,0.22)] overflow-visible"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Soft plump cloud body gradient (pure white to whisper-sky underside) */}
          <linearGradient id={`${uid}-cloud`} x1="60" y1="14" x2="60" y2="94" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="68%" stopColor="#FAFDFF" />
            <stop offset="100%" stopColor="#E4F4FE" />
          </linearGradient>

          {/* Subtle warm belly highlight */}
          <linearGradient id={`${uid}-sheen`} x1="36" y1="20" x2="72" y2="52" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          {/* Soft rosy cheek radial blush */}
          <radialGradient id={`${uid}-cheek`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FB7185" stopOpacity="0.52" />
            <stop offset="65%" stopColor="#FDA4AF" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FFE4E6" stopOpacity="0" />
          </radialGradient>

          {/* Soft ground shadow gradient */}
          <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#94A3B8" stopOpacity="0.32" />
            <stop offset="70%" stopColor="#94A3B8" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#94A3B8" stopOpacity="0" />
          </radialGradient>

          {/* Glossy rose heart gradient */}
          <linearGradient id={`${uid}-heart`} x1="48" y1="64" x2="72" y2="92" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FB7185" />
            <stop offset="55%" stopColor="#F43F5E" />
            <stop offset="100%" stopColor="#E11D48" />
          </linearGradient>

          {/* Cozy lantern aura gradient */}
          <radialGradient id={`${uid}-lantern`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.36" />
            <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* Soft Diffused Ground Shadow */}
        <ellipse cx="60" cy="100" rx="40" ry="7" fill={`url(#${uid}-shadow)`} />

        {/* Breathing Aura Halo (only on breathing state) */}
        {state === 'breathing' && (
          <g style={{ transformOrigin: '60px 56px' }} className="animate-pulse-gentle">
            <ellipse
              cx="60"
              cy="56"
              rx="55"
              ry="47"
              fill="#D1FAE5"
              opacity="0.2"
            />
            <ellipse
              cx="60"
              cy="56"
              rx="56"
              ry="48"
              stroke="#10B981"
              strokeWidth="2"
              strokeDasharray="4 5"
              opacity="0.55"
            />
          </g>
        )}

        {/* Fluffy Cloud Body — Crisp outer contour layer */}
        <g id="cloud-outline" stroke="#9DD9FC" strokeWidth="3.6" fill="#FFFFFF">
          <ellipse cx="60" cy="59" rx="41.5" ry="33" />
          <ellipse cx="32" cy="63" rx="25" ry="23" />
          <ellipse cx="88" cy="63" rx="25" ry="23" />
          <ellipse cx="44" cy="41" rx="23.5" ry="23.5" />
          <ellipse cx="75.5" cy="39" rx="25.5" ry="25.5" />
        </g>

        {/* Seamless Merged Gradient Cloud Body */}
        <g id="cloud-body" fill={`url(#${uid}-cloud)`}>
          <ellipse cx="60" cy="59" rx="41" ry="32.5" />
          <ellipse cx="32" cy="63" rx="24.5" ry="22.5" />
          <ellipse cx="88" cy="63" rx="24.5" ry="22.5" />
          <ellipse cx="44" cy="41" rx="23" ry="23" />
          <ellipse cx="75.5" cy="39" rx="25" ry="25" />
        </g>

        {/* Soft Top Specular Cloud Puff Highlights */}
        <path
          d="M32 35 C34 25 45 21 54 24"
          stroke={`url(#${uid}-sheen)`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M64 23 C72 18 84 21 89 30"
          stroke={`url(#${uid}-sheen)`}
          strokeWidth="3.5"
          strokeLinecap="round"
        />
        {/* Subtle bottom sky-cushion shading curve */}
        <path
          d="M27 81 Q60 91 93 81"
          stroke="#BAE6FD"
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity="0.45"
        />

        {/* Soft Radial Rosy Cheeks */}
        <ellipse cx="37" cy="66.5" rx="9.5" ry="6.2" fill={`url(#${uid}-cheek)`} />
        <ellipse cx="83" cy="66.5" rx="9.5" ry="6.2" fill={`url(#${uid}-cheek)`} />

        {/* FACIAL EXPRESSIONS & ACCESSORIES PER STATE */}
        {state === 'welcome' && (
          <g id="face-welcome">
            {/* Sparkly lively eyes with dual catchlights */}
            <ellipse cx="48" cy="56.5" rx="4.8" ry="6.2" fill="#1E293B" />
            <circle cx="49.8" cy="54.2" r="2" fill="#FFFFFF" />
            <circle cx="46.5" cy="59" r="0.9" fill="#FFFFFF" opacity="0.85" />

            <ellipse cx="72" cy="56.5" rx="4.8" ry="6.2" fill="#1E293B" />
            <circle cx="73.8" cy="54.2" r="2" fill="#FFFFFF" />
            <circle cx="70.5" cy="59" r="0.9" fill="#FFFFFF" opacity="0.85" />

            {/* Happy open mouth with soft pink tongue */}
            <path
              d="M53.5 65.5 Q60 75.5 66.5 65.5 Z"
              fill="#F43F5E"
              stroke="#1E293B"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <path d="M56.2 70.2 Q60 73.2 63.8 70.2 Q60 68.5 56.2 70.2 Z" fill="#FDA4AF" />

            {/* Waving fluffy hand with gentle wave motion */}
            <g transform="translate(95, 42)">
              <g className="animate-hand-wave" style={{ transformOrigin: '4px 10px' }}>
                <ellipse
                  cx="8"
                  cy="8"
                  rx="7.5"
                  ry="8"
                  fill={`url(#${uid}-cloud)`}
                  stroke="#9DD9FC"
                  strokeWidth="2"
                />
              </g>
            </g>

            {/* Twin Gold Sparkle Stars */}
            <g className="animate-sparkle-twinkle" style={{ transformOrigin: '96px 22px' }}>
              <path
                d="M96 14 L98 20 L104 22 L98 24 L96 30 L94 24 L88 22 L94 20 Z"
                fill="#F59E0B"
              />
              <circle cx="105.5" cy="14.5" r="2" fill="#FBBF24" />
            </g>
          </g>
        )}

        {state === 'listening' && (
          <g id="face-listening">
            {/* Soft empathetic brows */}
            <path d="M41.5 47.5 Q46 45.2 50.5 47.2" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M65.5 47.2 Q70 45.2 74.5 47.5" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />

            {/* Warm empathetic eyes */}
            <ellipse cx="46" cy="56" rx="4.8" ry="6.2" fill="#1E293B" />
            <circle cx="47.8" cy="53.8" r="2" fill="#FFFFFF" />
            <circle cx="44.8" cy="58.5" r="0.85" fill="#FFFFFF" opacity="0.8" />

            <ellipse cx="70" cy="56" rx="4.8" ry="6.2" fill="#1E293B" />
            <circle cx="71.8" cy="53.8" r="2" fill="#FFFFFF" />
            <circle cx="68.8" cy="58.5" r="0.85" fill="#FFFFFF" opacity="0.8" />

            {/* Attentive sweet smile */}
            <path d="M53.5 66.8 Q58 71.8 63.5 66.8" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" fill="none" />

            {/* Mini Clipboard accessory */}
            <g transform="translate(85, 50) rotate(5)">
              <rect x="0" y="0" width="19" height="25" rx="3.5" fill="#E0F2FE" stroke="#0284C7" strokeWidth="1.6" />
              <rect x="4.5" y="-3" width="10" height="4.5" rx="1.8" fill="#0284C7" />
              <line x1="4" y1="7.5" x2="14.5" y2="7.5" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="4" y1="12.5" x2="14.5" y2="12.5" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="4" y1="17.5" x2="11" y2="17.5" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
              {/* Little cloud paw holding clipboard */}
              <ellipse cx="0" cy="14" rx="5.5" ry="4.5" fill="#FFFFFF" stroke="#9DD9FC" strokeWidth="1.6" />
            </g>
          </g>
        )}

        {state === 'breathing' && (
          <g id="face-breathing">
            {/* Serene curved closed zen eyes */}
            <path d="M42 58 Q48 51.5 54 58" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
            <path d="M66 58 Q72 51.5 78 58" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" fill="none" />

            {/* Gentle peaceful smile */}
            <path d="M55 67.5 Q60 71.5 65 67.5" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />

            {/* Floating pastel zen bubbles with soft shine */}
            <g opacity="0.88">
              <circle cx="19" cy="34" r="4.5" fill="#D1FAE5" stroke="#10B981" strokeWidth="0.9" strokeOpacity="0.4" />
              <circle cx="17.6" cy="32.6" r="1.2" fill="#FFFFFF" />

              <circle cx="103" cy="39" r="5.2" fill="#D1FAE5" stroke="#10B981" strokeWidth="0.9" strokeOpacity="0.4" />
              <circle cx="101.4" cy="37.4" r="1.4" fill="#FFFFFF" />

              <circle cx="96" cy="24" r="2.6" fill="#BAE6FD" />
            </g>
          </g>
        )}

        {state === 'caring_hug' && (
          <g id="face-caring">
            {/* Kind loving eyes with warm sparkles */}
            <ellipse cx="48" cy="54.5" rx="4.7" ry="5.8" fill="#1E293B" />
            <circle cx="49.7" cy="52.4" r="1.9" fill="#FFFFFF" />
            <circle cx="46.8" cy="56.8" r="0.8" fill="#FFFFFF" opacity="0.85" />

            <ellipse cx="72" cy="54.5" rx="4.7" ry="5.8" fill="#1E293B" />
            <circle cx="73.7" cy="52.4" r="1.9" fill="#FFFFFF" />
            <circle cx="70.8" cy="56.8" r="0.8" fill="#FFFFFF" opacity="0.85" />

            {/* Warm grateful smile */}
            <path d="M55 63.2 Q60 67.8 65 63.2" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />

            {/* Glossy Heart being hugged tenderly */}
            <path
              d="M60 72.5 C56 64.5 44.5 64.5 44.5 74.5 C44.5 83.5 60 92.5 60 92.5 C60 92.5 75.5 83.5 75.5 74.5 C75.5 64.5 64 64.5 60 72.5 Z"
              fill={`url(#${uid}-heart)`}
              stroke="#FFFFFF"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            {/* Heart soft white shine */}
            <path d="M50 71.5 Q52 68.5 55.5 69.5" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.7" />

            {/* Fluffy cloud arms hugging around the heart */}
            <ellipse cx="43.5" cy="74.5" rx="8" ry="5.8" fill="#FFFFFF" stroke="#9DD9FC" strokeWidth="1.8" transform="rotate(-16 43.5 74.5)" />
            <ellipse cx="76.5" cy="74.5" rx="8" ry="5.8" fill="#FFFFFF" stroke="#9DD9FC" strokeWidth="1.8" transform="rotate(16 76.5 74.5)" />

            {/* Tiny floating mini-heart accent */}
            <path
              d="M97 27 C95.8 24.6 92.2 24.6 92.2 27.6 C92.2 30.3 97 33 97 33 C97 33 101.8 30.3 101.8 27.6 C101.8 24.6 98.2 24.6 97 27 Z"
              fill="#FDA4AF"
              opacity="0.85"
            />
          </g>
        )}

        {state === 'gentle_alert' && (
          <g id="face-alert">
            {/* Reassuring caring brows */}
            <path d="M41.5 49 Q46 46.8 51 48.2" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M66 48.2 Q71 46.8 75.5 49" stroke="#64748B" strokeWidth="1.5" strokeLinecap="round" />

            {/* Attentive caring eyes */}
            <ellipse cx="47" cy="56.5" rx="5" ry="6" fill="#1E293B" />
            <circle cx="48.8" cy="54.3" r="2" fill="#FFFFFF" />
            <circle cx="45.6" cy="58.8" r="0.85" fill="#FFFFFF" opacity="0.85" />

            <ellipse cx="71" cy="56.5" rx="5" ry="6" fill="#1E293B" />
            <circle cx="72.8" cy="54.3" r="2" fill="#FFFFFF" />
            <circle cx="69.6" cy="58.8" r="0.85" fill="#FFFFFF" opacity="0.85" />

            {/* Gentle comforting mouth */}
            <path d="M54 67.5 Q59 72.5 64.5 67.5" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" fill="none" />

            {/* Warm Glowing Guiding Lantern */}
            <g transform="translate(86, 46)">
              {/* Cozy radial glow aura */}
              <circle cx="11" cy="13" r="16" fill={`url(#${uid}-lantern)`} className="animate-pulse-gentle" style={{ transformOrigin: '11px 13px' }} />
              {/* Handle */}
              <path d="M7 4 Q11 -1.5 15 4" stroke="#B45309" strokeWidth="1.6" strokeLinecap="round" fill="none" />
              {/* Cap & Base */}
              <rect x="4" y="3.5" width="14" height="3" rx="1.5" fill="#D97706" />
              <rect x="4" y="20" width="14" height="2.8" rx="1.4" fill="#D97706" />
              {/* Lantern Frame & Warm Glass */}
              <rect x="4.5" y="5.5" width="13" height="15.5" rx="3.5" fill="#F59E0B" />
              <rect x="6.5" y="7.5" width="9" height="11.5" rx="2" fill="#FEF3C7" />
              {/* Warm inner glow flame */}
              <ellipse cx="11" cy="13.5" rx="2.6" ry="3.4" fill="#F59E0B" />
              <circle cx="11" cy="13" r="1.2" fill="#FFFDF9" />
              {/* Cloud paw holding the lantern */}
              <ellipse cx="2.5" cy="11" rx="5.2" ry="4.4" fill="#FFFFFF" stroke="#9DD9FC" strokeWidth="1.6" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
