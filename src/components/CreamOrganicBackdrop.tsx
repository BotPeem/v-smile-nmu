import { useId } from 'react';

interface CreamOrganicBackdropProps {
  variant?: 'home-top' | 'home-bottom' | 'subpage';
}

/**
 * Kodomamo-inspired organic pastel illustrated shapes with subtle tactile crayon grain.
 * Intentionally rendered WITHOUT vertical overflow clipping so shapes float continuously
 * across sections over the unified warm cream (#FBF7EC) canvas.
 */
export function CreamOrganicBackdrop({ variant = 'home-top' }: CreamOrganicBackdropProps) {
  const uid = useId().replace(/:/g, '');
  const grainId = `grain-${uid}`;

  if (variant === 'home-bottom') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 select-none"
      >
        <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
          <defs>
            <filter id={grainId} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.72"
                numOctaves="2"
                seed="11"
                result="noise"
              />
              <feColorMatrix
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.14 0"
                in="noise"
                result="softNoise"
              />
              <feComposite in="softNoise" in2="SourceGraphic" operator="in" result="clippedNoise" />
              <feBlend in="SourceGraphic" in2="clippedNoise" mode="soft-light" />
            </filter>
          </defs>
        </svg>

        {/* Bottom-left mint organic clover */}
        <svg
          viewBox="0 0 160 160"
          className="absolute -left-10 sm:left-4 top-10 w-24 sm:w-32 h-24 sm:h-32 opacity-85 animate-float-slow"
        >
          <defs>
            <linearGradient id={`bm-mint-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#6AF0C5" />
              <stop offset="100%" stopColor="#1EC98F" />
            </linearGradient>
          </defs>
          <path
            d="M82 14 C104 12, 118 32, 134 45 C148 56, 150 82, 136 98 C124 112, 118 134, 96 142 C74 150, 56 136, 38 126 C20 116, 10 92, 18 70 C24 52, 34 38, 48 26 C60 16, 68 15, 82 14 Z"
            fill={`url(#bm-mint-${uid})`}
            filter={`url(#${grainId})`}
          />
        </svg>

        {/* Bottom-right warm coral-amber pebble */}
        <svg
          viewBox="0 0 220 180"
          className="absolute -right-14 sm:-right-8 bottom-4 w-36 sm:w-48 h-28 sm:h-40 opacity-85"
        >
          <defs>
            <linearGradient id={`bm-coral-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFA5B4" />
              <stop offset="100%" stopColor="#FF6B84" />
            </linearGradient>
          </defs>
          <path
            d="M35 95 C20 55, 58 18, 116 20 C172 22, 206 58, 198 106 C190 152, 138 172, 84 162 C44 155, 44 120, 35 95 Z"
            fill={`url(#bm-coral-${uid})`}
            filter={`url(#${grainId})`}
          />
        </svg>
      </div>
    );
  }

  if (variant === 'subpage') {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[540px] z-0 select-none"
      >
        <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
          <defs>
            <filter id={grainId} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence
                type="fractalNoise"
                baseFrequency="0.72"
                numOctaves="2"
                seed="7"
                result="noise"
              />
              <feColorMatrix
                type="matrix"
                values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.14 0"
                in="noise"
                result="softNoise"
              />
              <feComposite in="softNoise" in2="SourceGraphic" operator="in" result="clippedNoise" />
              <feBlend in="SourceGraphic" in2="clippedNoise" mode="soft-light" />
            </filter>
          </defs>
        </svg>

        {/* Soft ambient top-left warm peach-amber organic pebble */}
        <svg
          viewBox="0 0 280 240"
          className="absolute -left-24 sm:-left-16 -top-8 w-52 sm:w-64 h-44 sm:h-56 opacity-75"
        >
          <defs>
            <linearGradient id={`sp-orange-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
              <stop offset="0%" stopColor="#FFD265" />
              <stop offset="55%" stopColor="#FFA94D" />
              <stop offset="100%" stopColor="#FF884B" />
            </linearGradient>
          </defs>
          <path
            d="M42 128 C20 68, 72 16, 148 18 C222 20, 268 70, 256 134 C244 198, 176 228, 108 216 C64 208, 56 164, 42 128 Z"
            fill={`url(#sp-orange-${uid})`}
            filter={`url(#${grainId})`}
          />
        </svg>

        {/* Soft top-right royal-blue organic pebble */}
        <svg
          viewBox="0 0 280 220"
          className="absolute -right-24 sm:-right-14 top-6 w-52 sm:w-64 h-40 sm:h-52 opacity-70"
        >
          <defs>
            <linearGradient id={`sp-blue-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7DA2FF" />
              <stop offset="100%" stopColor="#5272FF" />
            </linearGradient>
          </defs>
          <path
            d="M36 122 C16 74, 62 22, 142 18 C218 14, 266 56, 258 118 C250 176, 180 206, 112 198 C62 192, 50 156, 36 122 Z"
            fill={`url(#sp-blue-${uid})`}
            filter={`url(#${grainId})`}
          />
        </svg>

        {/* Gentle mid-left aqua-mint star */}
        <svg
          viewBox="0 0 140 140"
          className="hidden sm:block absolute left-3 top-[320px] w-20 h-20 opacity-80 animate-float-slow"
        >
          <defs>
            <linearGradient id={`sp-mint-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#72F0CE" />
              <stop offset="100%" stopColor="#26C6DA" />
            </linearGradient>
          </defs>
          <path
            d="M70 10 C86 10, 92 28, 108 36 C124 44, 134 58, 124 76 C116 90, 114 110, 98 120 C82 130, 68 116, 52 120 C36 124, 20 112, 22 92 C24 76, 12 62, 20 46 C28 30, 48 34, 56 20 C60 12, 64 10, 70 10 Z"
            fill={`url(#sp-mint-${uid})`}
            filter={`url(#${grainId})`}
          />
        </svg>
      </div>
    );
  }

  // Primary "home-top" continuous organic backdrop spanning seamlessly across Hero AND Section 2
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 select-none"
    >
      {/* Shared SVG texture filter definitions (tactile pastel crayon stipple) */}
      <svg width="0" height="0" className="absolute pointer-events-none" aria-hidden="true">
        <defs>
          <filter id={grainId} x="-12%" y="-12%" width="124%" height="124%">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.68"
              numOctaves="2"
              seed="5"
              result="noise"
            />
            <feColorMatrix
              type="matrix"
              values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.16 0"
              in="noise"
              result="softNoise"
            />
            <feComposite in="softNoise" in2="SourceGraphic" operator="in" result="clippedNoise" />
            <feBlend in="SourceGraphic" in2="clippedNoise" mode="soft-light" />
          </filter>
        </defs>
      </svg>

      {/* 1. Top-Left Iconic Warm Orange-Gold Organic Pebble (peeking naturally from left edge) */}
      <svg
        viewBox="0 0 320 280"
        className="absolute -left-28 sm:-left-20 lg:-left-16 -top-10 sm:-top-8 w-52 sm:w-72 lg:w-[330px] h-44 sm:h-64 lg:h-[290px] opacity-65 sm:opacity-90"
      >
        <defs>
          <linearGradient id={`ht-orange-${uid}`} x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="#FFD466" />
            <stop offset="52%" stopColor="#FFA94D" />
            <stop offset="100%" stopColor="#FF8642" />
          </linearGradient>
        </defs>
        <path
          d="M36 142 C12 76, 68 18, 162 16 C250 14, 304 72, 294 148 C284 224, 206 266, 126 254 C68 245, 52 186, 36 142 Z"
          fill={`url(#ht-orange-${uid})`}
          filter={`url(#${grainId})`}
        />
      </svg>

      {/* 2. Top-Left-Center Playful Coral-Pink Swirl Ribbon */}
      <svg
        viewBox="0 0 210 210"
        className="absolute left-[22%] sm:left-[18%] lg:left-[17%] -top-6 sm:-top-4 w-28 sm:w-36 lg:w-44 h-28 sm:h-36 lg:h-44 opacity-80"
      >
        <defs>
          <linearGradient id={`ht-pink-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFD0DA" />
            <stop offset="55%" stopColor="#FF9BB0" />
            <stop offset="100%" stopColor="#FF7591" />
          </linearGradient>
        </defs>
        <path
          d="M42 12 C50 62, 118 82, 134 52 C148 26, 98 18, 86 56 C72 98, 114 156, 174 144"
          fill="none"
          stroke={`url(#ht-pink-${uid})`}
          strokeWidth="26"
          strokeLinecap="round"
          filter={`url(#${grainId})`}
        />
      </svg>

      {/* 3. Top-Right Royal-Sky Blue Organic Tilted Oval (peeking smoothly off top-right edge) */}
      <svg
        viewBox="0 0 340 250"
        className="absolute -right-28 sm:-right-16 lg:-right-12 top-8 sm:top-6 w-52 sm:w-72 lg:w-[340px] h-40 sm:h-56 lg:h-[250px] opacity-65 sm:opacity-90"
      >
        <defs>
          <linearGradient id={`ht-blue-${uid}`} x1="10%" y1="15%" x2="90%" y2="85%">
            <stop offset="0%" stopColor="#7DA2FF" />
            <stop offset="58%" stopColor="#5272FF" />
            <stop offset="100%" stopColor="#3F60EE" />
          </linearGradient>
        </defs>
        <path
          d="M42 146 C12 94, 58 34, 152 18 C242 2, 316 42, 318 112 C320 180, 246 226, 158 228 C94 230, 62 180, 42 146 Z"
          fill={`url(#ht-blue-${uid})`}
          filter={`url(#${grainId})`}
        />
      </svg>

      {/* 4. Mid-Left Plump Aqua-Mint Organic Star/Flower — flows UNCLIPPED near Hero-to-Section-2 bridge! */}
      <svg
        viewBox="0 0 160 160"
        className="absolute -left-12 sm:left-4 lg:left-8 top-[460px] sm:top-[490px] lg:top-[500px] w-20 sm:w-28 lg:w-32 h-20 sm:h-28 lg:h-32 opacity-50 sm:opacity-90 animate-float-slow"
      >
        <defs>
          <linearGradient id={`ht-aqua-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#80F2D8" />
            <stop offset="55%" stopColor="#38D9B8" />
            <stop offset="100%" stopColor="#26B9D4" />
          </linearGradient>
        </defs>
        <path
          d="M82 14 C100 12, 108 34, 126 42 C146 50, 154 70, 142 90 C132 106, 130 128, 110 138 C90 148, 74 134, 54 140 C34 146, 16 130, 20 108 C24 90, 10 74, 18 54 C26 36, 48 40, 60 24 C66 16, 72 15, 82 14 Z"
          fill={`url(#ht-aqua-${uid})`}
          filter={`url(#${grainId})`}
        />
      </svg>

      {/* 5. Mid-Right Warm Orange-Gold Triple-Bubble Cloud Cluster — flows UNCLIPPED right across Hero & Section 2! */}
      <svg
        viewBox="0 0 260 280"
        className="absolute -right-16 sm:-right-10 lg:-right-6 top-[510px] sm:top-[520px] lg:top-[505px] w-36 sm:w-52 lg:w-64 h-40 sm:h-56 lg:h-[275px] opacity-65 sm:opacity-90"
      >
        <defs>
          <linearGradient id={`ht-cluster-${uid}`} x1="0%" y1="15%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#FF964F" />
            <stop offset="58%" stopColor="#FFB046" />
            <stop offset="100%" stopColor="#FFD25A" />
          </linearGradient>
        </defs>
        <g filter={`url(#${grainId})`} fill={`url(#ht-cluster-${uid})`}>
          <circle cx="88" cy="202" r="54" />
          <circle cx="146" cy="144" r="56" />
          <circle cx="204" cy="86" r="52" />
        </g>
      </svg>

      {/* 6. Soft Sky-Teal Small Pebble Accent floating freely on the upper-right margin */}
      <svg
        viewBox="0 0 110 110"
        className="hidden lg:block absolute right-[46%] top-[615px] w-14 h-14 opacity-75 animate-float-gentle"
      >
        <defs>
          <linearGradient id={`ht-pebble-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#65E8D5" />
            <stop offset="100%" stopColor="#5290FF" />
          </linearGradient>
        </defs>
        <path
          d="M58 14 C82 16, 98 42, 90 68 C82 94, 52 102, 30 92 C10 82, 12 52, 26 32 C36 18, 44 13, 58 14 Z"
          fill={`url(#ht-pebble-${uid})`}
          filter={`url(#${grainId})`}
        />
      </svg>

      {/* 7. Lower-Left Soft Coral-Pink Organic Pebble floating gently beside Section 2 Cards */}
      <svg
        viewBox="0 0 220 200"
        className="hidden sm:block absolute -left-20 lg:-left-14 top-[960px] lg:top-[920px] w-40 lg:w-52 h-36 lg:h-44 opacity-80"
      >
        <defs>
          <linearGradient id={`ht-lower-coral-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFB0C0" />
            <stop offset="100%" stopColor="#FF6E88" />
          </linearGradient>
        </defs>
        <path
          d="M34 108 C16 62, 58 18, 120 20 C180 22, 210 64, 200 118 C190 170, 134 192, 80 180 C44 172, 46 138, 34 108 Z"
          fill={`url(#ht-lower-coral-${uid})`}
          filter={`url(#${grainId})`}
        />
      </svg>

      {/* 8. Lower-Right Gentle Mint Organic Droplet floating gently beside Section 2 */}
      <svg
        viewBox="0 0 180 180"
        className="hidden lg:block absolute -right-10 top-[1040px] w-36 h-36 opacity-80 animate-float-slow"
      >
        <defs>
          <linearGradient id={`ht-lower-mint-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#72F2C8" />
            <stop offset="100%" stopColor="#1EC98F" />
          </linearGradient>
        </defs>
        <path
          d="M90 18 C134 18, 166 54, 160 100 C154 146, 114 168, 70 160 C28 152, 12 114, 24 72 C34 38, 58 18, 90 18 Z"
          fill={`url(#ht-lower-mint-${uid})`}
          filter={`url(#${grainId})`}
        />
      </svg>
    </div>
  );
}
