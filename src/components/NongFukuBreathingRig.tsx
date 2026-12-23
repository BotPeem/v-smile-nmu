import { useEffect, useState, useId } from 'react';

export type BreathingRigPhase = 'idle' | 'inhale' | 'hold' | 'exhale' | 'rest' | 'complete';

interface NongFukuBreathingRigProps {
  phase: BreathingRigPhase;
  /** 0..1 continuous progress within the active phase */
  progress: number;
  /** Plays Disney-style Feather Shake celebration animation */
  isShaking?: boolean;
  /** Honors prefers-reduced-motion automatically */
  reducedMotion?: boolean;
  size?: number;
}

function easeInOutSine(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 0.5 - 0.5 * Math.cos(Math.PI * c);
}

/**
 * Biologically-inspired multi-layered Disney-style Nong Fuku Owl Rig:
 * - Feet stay planted on the cozy wooden perch (transform-origin: bottom center)
 * - Inhale (Chest Lift): vertical torso elongation scaleY(1 -> 1.055), scaleX(1 -> 0.975), gentle head lift, wings tucked
 * - Hold (Calm Stillness): serene closed crescent eyelids, tranquil still poise
 * - Exhale (Fluff & Settle): relaxing fluff scaleY(1.055 -> 0.955), scaleX(0.975 -> 1.06), wings gently fluff out,
 *   scarf tail billows with secondary motion, translucent breath bubbles & wind wisps drift outward
 * - Rest (Gentle Sway): soothing pendulum rock (-1.4deg <-> +1.4deg) with scarf tail lag
 * - Complete (Feather Shake): playful feather-ruffle shimmy + sparkle burst -> opens big starry smiling eyes
 */
export function NongFukuBreathingRig({
  phase,
  progress,
  isShaking = false,
  reducedMotion = false,
  size = 188,
}: NongFukuBreathingRigProps) {
  const uid = useId().replace(/:/g, '');
  const [idleBlink, setIdleBlink] = useState(false);

  // Natural Disney-style idle/completion blink every ~3.8 seconds
  useEffect(() => {
    if (reducedMotion || (phase !== 'idle' && phase !== 'complete')) {
      setIdleBlink(false);
      return;
    }
    let blinkTimeout = 0;
    const interval = window.setInterval(() => {
      setIdleBlink(true);
      blinkTimeout = window.setTimeout(() => setIdleBlink(false), 150);
    }, 3800);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(blinkTimeout);
    };
  }, [phase, reducedMotion]);

  const e = easeInOutSine(progress);

  // Compute biologically-inspired bone transforms (all anchored at feet: x=120, y=194)
  let scaleX = 1;
  let scaleY = 1;
  let bodyRotate = 0;
  let headY = 0;
  let headRotate = 0;
  let leftWingRotate = 0;
  let rightWingRotate = 0;
  let scarfTailRotate = 0;
  let scarfTailSkew = 0;
  let chestFluffOpacity = 0.72;

  if (!reducedMotion) {
    if (phase === 'idle') {
      // Gentle living poise
      scaleX = 1;
      scaleY = 1;
    } else if (phase === 'inhale') {
      // 1. Chest Lift: air sacs fill vertically, wings tuck neatly, head lifts slightly
      scaleX = 1 - 0.025 * e; // 1 -> 0.975
      scaleY = 1 + 0.055 * e; // 1 -> 1.055
      headY = -3.8 * e;
      headRotate = -1.6 * e;
      leftWingRotate = 4.5 * e; // tuck inward
      rightWingRotate = -4.5 * e;
      scarfTailRotate = -4 * e;
      chestFluffOpacity = 0.72 - 0.12 * e;
    } else if (phase === 'hold') {
      // 2. Calm Stillness: poised upright, eyes softly closed
      scaleX = 0.975;
      scaleY = 1.055;
      headY = -3.8;
      headRotate = -1.2;
      leftWingRotate = 4.2;
      rightWingRotate = -4.2;
      scarfTailRotate = -3 + Math.sin(progress * Math.PI) * 1.5;
      chestFluffOpacity = 0.62;
    } else if (phase === 'exhale') {
      // 3. Fluff & Settle: relaxes down, puffs warm feathers horizontally, scarf tail billows
      scaleX = 0.975 + 0.085 * e; // 0.975 -> 1.06
      scaleY = 1.055 - 0.10 * e;  // 1.055 -> 0.955
      headY = -3.8 + 6.4 * e;     // -3.8 -> +2.6
      headRotate = -1.2 + 2.4 * e;
      leftWingRotate = 4.2 - 12.5 * e;  // gently fluff outward
      rightWingRotate = -4.2 + 12.5 * e;
      // Secondary motion wave on scarf tail catching exhaled breeze
      scarfTailRotate = -3 + Math.sin(progress * Math.PI) * 16 + 4 * e;
      scarfTailSkew = Math.sin(progress * Math.PI) * 5;
      chestFluffOpacity = 0.62 + 0.32 * e;
    } else if (phase === 'rest') {
      // 4. Gentle Sway: soothing left-right rock while returning smoothly toward neutral
      const sway = Math.sin(progress * Math.PI * 2);
      scaleX = 1.06 - 0.06 * e;
      scaleY = 0.955 + 0.045 * e;
      bodyRotate = sway * 1.45;
      headY = 2.6 * (1 - e);
      headRotate = sway * 1.2;
      leftWingRotate = -8.3 * (1 - e) + sway * 1.5;
      rightWingRotate = 8.3 * (1 - e) + sway * 1.5;
      // Overlapping action: scarf lags slightly behind sway
      scarfTailRotate = Math.sin((progress - 0.12) * Math.PI * 2) * 5.5;
      chestFluffOpacity = 0.94 - 0.22 * e;
    } else if (phase === 'complete') {
      // Cheerful happy settled owl
      scaleX = 1;
      scaleY = 1;
      headY = -1.2;
      leftWingRotate = isShaking ? -14 : -5;
      rightWingRotate = isShaking ? 14 : 5;
      scarfTailRotate = isShaking ? 12 : 3;
    }
  }

  // Eye expression state
  const eyesClosed =
    phase === 'hold' ||
    phase === 'rest' ||
    (phase === 'inhale' && progress > 0.35) ||
    (phase === 'exhale' && progress < 0.92) ||
    (idleBlink && !isShaking);

  const isHappySmileEyes = phase === 'complete' && !isShaking && !idleBlink;
  const isExhalingPuff = phase === 'exhale' && progress > 0.08 && progress < 0.94;

  // Ambient aura halo color & radius responding smoothly to phase
  const auraColor =
    phase === 'inhale'
      ? '#1EC98F'
      : phase === 'hold'
        ? '#6E8CEF'
        : phase === 'exhale'
          ? '#6EC6FF'
          : phase === 'rest'
            ? '#FFBC2C'
            : phase === 'complete'
              ? '#1EC98F'
              : '#35C293';

  const auraScale = reducedMotion
    ? 1
    : phase === 'inhale'
      ? 0.84 + 0.22 * e
      : phase === 'hold'
        ? 1.06
        : phase === 'exhale'
          ? 1.06 - 0.22 * e
          : phase === 'rest'
            ? 0.86 + Math.sin(progress * Math.PI) * 0.04
            : 0.94;

  const auraOpacity =
    phase === 'inhale'
      ? 0.22 + 0.24 * e
      : phase === 'hold'
        ? 0.42
        : phase === 'exhale'
          ? 0.42 - 0.16 * e
          : phase === 'rest'
            ? 0.26
            : phase === 'complete'
              ? 0.38
              : 0.22;

  // Breath bubbles progress during exhale (3 staggered floating bubbles + wind wisp)
  const bubble1 = Math.max(0, Math.min(1, (progress - 0.04) / 0.72));
  const bubble2 = Math.max(0, Math.min(1, (progress - 0.22) / 0.68));
  const bubble3 = Math.max(0, Math.min(1, (progress - 0.42) / 0.56));

  return (
    <div
      className="relative flex items-center justify-center select-none pointer-events-none"
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 240 230"
        width={size}
        height={size}
        className="overflow-visible"
      >
        <defs>
          {/* Soft radial breath glow behind Nong Fuku */}
          <radialGradient id={`aura-${uid}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={auraColor} stopOpacity="0.65" />
            <stop offset="60%" stopColor={auraColor} stopOpacity="0.22" />
            <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
          </radialGradient>

          {/* Warm creamy owl body gradient */}
          <radialGradient id={`body-${uid}`} cx="48%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FFFDF7" />
            <stop offset="68%" stopColor="#FAF1E1" />
            <stop offset="100%" stopColor="#EFE1C9" />
          </radialGradient>

          {/* Soft belly plush highlight */}
          <radialGradient id={`belly-${uid}`} cx="50%" cy="45%" r="55%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
            <stop offset="100%" stopColor="#FAF1E1" stopOpacity="0" />
          </radialGradient>

          {/* Knitted mint scarf gradient matching Nong Fuku's signature scarf */}
          <linearGradient id={`scarf-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#94EED5" />
            <stop offset="55%" stopColor="#65D8BE" />
            <stop offset="100%" stopColor="#42BEAA" />
          </linearGradient>

          {/* Cozy wooden perch cushion gradient */}
          <linearGradient id={`perch-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E7D3B1" />
            <stop offset="100%" stopColor="#D3B98F" />
          </linearGradient>
        </defs>

        {/* 1. Ambient Breath Aura Halo */}
        <g
          style={{
            transform: `translate(120px, 126px) scale(${auraScale})`,
            opacity: auraOpacity,
            transition: reducedMotion ? 'opacity 1.2s ease-in-out' : undefined,
          }}
        >
          <circle cx="0" cy="0" r="96" fill={`url(#aura-${uid})`} />
        </g>

        {/* Subtle intake shimmer arcs on Inhale */}
        {phase === 'inhale' && !reducedMotion && (
          <g opacity={Math.sin(progress * Math.PI) * 0.65}>
            <path
              d="M42 126 Q56 112 72 118"
              fill="none"
              stroke="#1EC98F"
              strokeWidth="3"
              strokeLinecap="round"
              style={{
                transform: `translate(${e * 12}px, ${-e * 6}px)`,
              }}
            />
            <path
              d="M198 126 Q184 112 168 118"
              fill="none"
              stroke="#1EC98F"
              strokeWidth="3"
              strokeLinecap="round"
              style={{
                transform: `translate(${-e * 12}px, ${-e * 6}px)`,
              }}
            />
          </g>
        )}

        {/* 2. Ground Shadow + Cozy Wooden Perch (ALWAYS anchored steady beneath feet!) */}
        <ellipse cx="120" cy="204" rx="58" ry="9" fill="#3A404D" opacity="0.10" />
        <rect
          x="64"
          y="194"
          width="112"
          height="13"
          rx="6.5"
          fill={`url(#perch-${uid})`}
          stroke="#404856"
          strokeWidth="2.4"
        />
        {/* Cute tiny leaf sprout on the perch */}
        <path
          d="M167 195 Q176 184 184 188 Q178 197 167 195 Z"
          fill="#65D8BE"
          stroke="#404856"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* 3. Planted Golden Owl Feet (ALWAYS stay planted on the perch!) */}
        <g stroke="#404856" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
          {/* Left foot */}
          <path
            d="M95 196 C92 190, 96 186, 100 189 C102 184, 108 185, 108 190 C112 188, 114 193, 110 197 Z"
            fill="#F4BD4F"
          />
          {/* Right foot */}
          <path
            d="M145 196 C148 190, 144 186, 140 189 C138 184, 132 185, 132 190 C128 188, 126 193, 130 197 Z"
            fill="#F4BD4F"
          />
        </g>

        {/* 4. RIGGED NONG FUKU BODY GROUP — Anchored strictly at bottom-center (120, 194)! */}
        <g
          className={isShaking && !reducedMotion ? 'fuku-owl animate-fuku-shake' : 'fuku-owl'}
          style={{
            transformOrigin: '120px 194px',
            transform: isShaking
              ? undefined
              : `translate(120px, 194px) rotate(${bodyRotate}deg) scale(${scaleX}, ${scaleY}) translate(-120px, -194px)`,
          }}
        >
          {/* 4A. Independent Left Wing (tucks on inhale, fluffs out on exhale) */}
          <g
            style={{
              transformOrigin: '78px 134px',
              transform: `rotate(${leftWingRotate}deg)`,
            }}
          >
            <path
              d="M78 124 C54 132, 48 164, 66 177 C74 182, 84 176, 86 164 C88 152, 86 136, 78 124 Z"
              fill="#F2E4CC"
              stroke="#404856"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M64 150 Q70 156 76 151 M62 162 Q69 167 75 162"
              fill="none"
              stroke="#C9B696"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>

          {/* 4B. Independent Right Wing (tucks on inhale, fluffs out on exhale) */}
          <g
            style={{
              transformOrigin: '162px 134px',
              transform: `rotate(${rightWingRotate}deg)`,
            }}
          >
            <path
              d="M162 124 C186 132, 192 164, 174 177 C166 182, 156 176, 154 164 C152 152, 154 136, 162 124 Z"
              fill="#F2E4CC"
              stroke="#404856"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M176 150 Q170 156 164 151 M178 162 Q171 167 165 162"
              fill="none"
              stroke="#C9B696"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>

          {/* 4C. Plump Owl Torso + Belly Plumage */}
          <path
            d="M120 72 C158 72, 176 108, 173 148 C170 180, 148 193, 120 193 C92 193, 70 180, 67 148 C64 108, 82 72, 120 72 Z"
            fill={`url(#body-${uid})`}
            stroke="#404856"
            strokeWidth="3.2"
            strokeLinejoin="round"
          />

          {/* Soft luminous plush belly highlight */}
          <ellipse cx="120" cy="154" rx="38" ry="30" fill={`url(#belly-${uid})`} />

          {/* Belly scalloped owl feather tufts (subtly fluffier on Exhale!) */}
          <g
            fill="none"
            stroke="#D6C2A3"
            strokeWidth="2.3"
            strokeLinecap="round"
            opacity={chestFluffOpacity}
          >
            <path d="M97 144 Q103 151 109 144" />
            <path d="M114 147 Q120 154 126 147" />
            <path d="M131 144 Q137 151 143 144" />
            <path d="M104 162 Q110 169 116 162" />
            <path d="M124 162 Q130 169 136 162" />
            <path d="M114 176 Q120 182 126 176" />
          </g>

          {/* 4D. Independent Scarf Tail (Disney overlapping secondary motion!) */}
          <g
            style={{
              transformOrigin: '146px 128px',
              transform: `rotate(${scarfTailRotate}deg) skewX(${scarfTailSkew}deg)`,
            }}
          >
            <path
              d="M138 124 L154 124 L159 156 C159 159, 155 161, 151 160 L141 159 C138 159, 136 156, 137 153 Z"
              fill={`url(#scarf-${uid})`}
              stroke="#404856"
              strokeWidth="2.6"
              strokeLinejoin="round"
            />
            {/* Scarf rib & fringe detail */}
            <path
              d="M141 153 L155 154 M142 160 L141 165 M147 160 L147 166 M153 160 L154 165"
              stroke="#404856"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </g>

          {/* Knitted Mint Scarf Collar wrapping warmly around neck */}
          <path
            d="M72 115 C92 129, 148 129, 168 115 C173 121, 171 131, 164 135 C142 145, 98 145, 76 135 C69 131, 67 121, 72 115 Z"
            fill={`url(#scarf-${uid})`}
            stroke="#404856"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Subtle knitted fold line */}
          <path
            d="M84 127 C106 135, 134 135, 156 127"
            fill="none"
            stroke="#2E9D8A"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.65"
          />

          {/* 4E. Independent Head + Ear Tufts + Expressive Eyes & Beak */}
          <g
            style={{
              transformOrigin: '120px 112px',
              transform: `translateY(${headY}px) rotate(${headRotate}deg)`,
            }}
          >
            {/* Rounded Owl Head + Cute Signature Ear Tufts */}
            <path
              d="M74 96
                 C70 74, 72 54, 76 47
                 C84 53, 94 58, 104 59
                 C114 57, 126 57, 136 59
                 C146 58, 156 53, 164 47
                 C168 54, 170 74, 166 96
                 C162 116, 144 124, 120 124
                 C96 124, 78 116, 74 96 Z"
              fill={`url(#body-${uid})`}
              stroke="#404856"
              strokeWidth="3.2"
              strokeLinejoin="round"
            />

            {/* Soft cream facial heart disc */}
            <path
              d="M120 76 C106 66, 84 74, 85 95 C86 112, 104 118, 120 116 C136 118, 154 112, 155 95 C156 74, 134 66, 120 76 Z"
              fill="#FFFDF9"
              opacity="0.88"
            />

            {/* Forehead tiny feather v-accent */}
            <path
              d="M114 66 Q120 71 126 66"
              fill="none"
              stroke="#D6C2A3"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Rosy Kawaii Cheeks (glow slightly warmer during Hold / Complete) */}
            <ellipse
              cx="88"
              cy="101"
              rx="9"
              ry="5.2"
              fill="#FF8EA1"
              opacity={phase === 'hold' || phase === 'complete' ? 0.52 : 0.36}
            />
            <ellipse
              cx="152"
              cy="101"
              rx="9"
              ry="5.2"
              fill="#FF8EA1"
              opacity={phase === 'hold' || phase === 'complete' ? 0.52 : 0.36}
            />

            {/* Eyes: Peaceful Closed / Joyful Happy Smile / Starry Bright Open */}
            {eyesClosed ? (
              <g fill="none" stroke="#3A404D" strokeWidth="3.2" strokeLinecap="round">
                {/* Serene closed curved eyelids (หลับตาพริ้ม) */}
                <path d="M90 92 Q100 99 110 92" />
                <path d="M130 92 Q140 99 150 92" />
                {/* Delicate eyelashes */}
                <path d="M89 93 L86 96 M151 93 L154 96" strokeWidth="2.2" />
              </g>
            ) : isHappySmileEyes ? (
              <g fill="none" stroke="#3A404D" strokeWidth="3.4" strokeLinecap="round">
                {/* Joyful upward crescent smile eyes after Feather Shake! */}
                <path d="M90 94 Q100 84 110 94" />
                <path d="M130 94 Q140 84 150 94" />
              </g>
            ) : (
              <g>
                {/* Big Disney Starry Owl Eyes */}
                <circle cx="100" cy="91" r="10.5" fill="#2E3646" />
                <circle cx="140" cy="91" r="10.5" fill="#2E3646" />
                {/* Subtle lower iris sheen */}
                <ellipse cx="100" cy="95.5" rx="5.2" ry="2.6" fill="#4D5F7D" opacity="0.7" />
                <ellipse cx="140" cy="95.5" rx="5.2" ry="2.6" fill="#4D5F7D" opacity="0.7" />
                {/* Twin Disney specular eye sparkles */}
                <circle cx="96.5" cy="87.2" r="3.4" fill="#FFFFFF" />
                <circle cx="103.5" cy="94.2" r="1.5" fill="#FFFFFF" />
                <circle cx="136.5" cy="87.2" r="3.4" fill="#FFFFFF" />
                <circle cx="143.5" cy="94.2" r="1.5" fill="#FFFFFF" />
              </g>
            )}

            {/* Golden Beak (soft open puff shape on Exhale, cheerful open beak on Complete) */}
            {isExhalingPuff ? (
              <g>
                <path
                  d="M120 93 L126 100 L120 106 L114 100 Z"
                  fill="#F5BE4F"
                  stroke="#404856"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
                <circle cx="120" cy="102" r="2.2" fill="#E88B68" />
              </g>
            ) : (
              <path
                d="M120 92 L126.5 100 L120 107.5 L113.5 100 Z"
                fill="#F5BE4F"
                stroke="#404856"
                strokeWidth="2.3"
                strokeLinejoin="round"
              />
            )}
          </g>
        </g>

        {/* 5. Exhale Visual Cues: Floating Breath Bubbles & Soft Wind Wisp */}
        {isExhalingPuff && !reducedMotion && (
          <g>
            {/* Soft breeze ribbon drifting from beak */}
            <path
              d="M132 104 Q152 98 166 106 Q175 111 182 103"
              fill="none"
              stroke="#6CC6FF"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity={Math.sin(progress * Math.PI) * 0.85}
              style={{
                transform: `translate(${e * 16}px, ${-e * 5}px)`,
              }}
            />
            {/* Bubble 1 */}
            {bubble1 > 0 && bubble1 < 1 && (
              <circle
                cx={144 + bubble1 * 38}
                cy={102 - bubble1 * 28}
                r={4.2 + bubble1 * 2.4}
                fill="#B8E7FF"
                stroke="#6CC6FF"
                strokeWidth="1.5"
                opacity={Math.sin(bubble1 * Math.PI) * 0.9}
              />
            )}
            {/* Bubble 2 */}
            {bubble2 > 0 && bubble2 < 1 && (
              <circle
                cx={138 + bubble2 * 44}
                cy={108 - bubble2 * 18}
                r={3.2 + bubble2 * 2}
                fill="#DFF4FF"
                stroke="#7FD0FF"
                strokeWidth="1.4"
                opacity={Math.sin(bubble2 * Math.PI) * 0.85}
              />
            )}
            {/* Bubble 3 */}
            {bubble3 > 0 && bubble3 < 1 && (
              <circle
                cx={146 + bubble3 * 30}
                cy={96 - bubble3 * 34}
                r={2.8 + bubble3 * 1.6}
                fill="#E6FAF3"
                stroke="#65D8BE"
                strokeWidth="1.3"
                opacity={Math.sin(bubble3 * Math.PI) * 0.8}
              />
            )}
          </g>
        )}

        {/* 6. Completion Celebration Sparkles (during Feather Shake!) */}
        {phase === 'complete' && !reducedMotion && (
          <g className={isShaking ? 'animate-fuku-sparkle' : ''}>
            {/* Golden Disney 4-point sparkles around Nong Fuku */}
            <path
              d="M52 72 L55 80 L63 83 L55 86 L52 94 L49 86 L41 83 L49 80 Z"
              fill="#FFBC2C"
            />
            <path
              d="M192 68 L194.5 74.5 L201 77 L194.5 79.5 L192 86 L189.5 79.5 L183 77 L189.5 74.5 Z"
              fill="#1EC98F"
            />
            <path
              d="M182 126 L184 131 L189 133 L184 135 L182 140 L180 135 L175 133 L180 131 Z"
              fill="#FF7B93"
            />
            <circle cx="60" cy="134" r="3.5" fill="#6CC6FF" />
            <circle cx="174" cy="48" r="3" fill="#FFBC2C" />
          </g>
        )}
      </svg>
    </div>
  );
}
