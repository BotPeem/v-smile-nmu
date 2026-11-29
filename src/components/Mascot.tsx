export type MascotState = 'welcome' | 'listening' | 'breathing' | 'caring_hug' | 'gentle_alert';

interface MascotProps {
  state?: MascotState;
  size?: number;
  className?: string;
  animate?: boolean;
}

export function Mascot({ state = 'welcome', size = 100, className = '', animate = true }: MascotProps) {
  return (
    <div 
      className={`relative inline-flex items-center justify-center select-none ${animate ? 'animate-float-gentle' : ''} ${className}`}
      style={{ width: size, height: size * 0.9 }}
    >
      <svg 
        viewBox="0 0 120 110" 
        className="w-full h-full drop-shadow-sm dark:drop-shadow-[0_0_14px_rgba(186,230,253,0.22)] overflow-visible"
        fill="none" 
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Soft Shadow Base */}
        <ellipse cx="60" cy="100" rx="42" ry="7" fill="#94A3B8" opacity="0.22" />

        {/* Breathing Aura Halo (only on breathing state) */}
        {state === 'breathing' && (
          <ellipse 
            cx="60" 
            cy="55" 
            rx="56" 
            ry="48" 
            stroke="#10B981" 
            strokeWidth="2" 
            strokeDasharray="4 4" 
            opacity="0.4"
            className="animate-pulse-gentle"
          />
        )}

        {/* Fluffy Cloud Body (Combined circles) */}
        <g id="cloud-body">
          {/* Main Central Cloud Puff */}
          <ellipse cx="60" cy="58" rx="42" ry="34" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
          
          {/* Left Puff */}
          <ellipse cx="32" cy="62" rx="26" ry="24" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
          
          {/* Right Puff */}
          <ellipse cx="88" cy="62" rx="26" ry="24" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
          
          {/* Top Left Puff */}
          <ellipse cx="44" cy="40" rx="24" ry="24" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
          
          {/* Top Right Puff */}
          <ellipse cx="76" cy="38" rx="26" ry="26" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />

          {/* Solid White Fill Mask to seamlessly merge the cloud bubbles */}
          <ellipse cx="60" cy="58" rx="40" ry="32" fill="#FFFFFF" />
          <ellipse cx="45" cy="42" rx="22" ry="22" fill="#FFFFFF" />
          <ellipse cx="75" cy="40" rx="24" ry="24" fill="#FFFFFF" />
          <ellipse cx="34" cy="62" rx="24" ry="22" fill="#FFFFFF" />
          <ellipse cx="86" cy="62" rx="24" ry="22" fill="#FFFFFF" />
        </g>

        {/* Rosy Cheeks (Blush) */}
        <ellipse cx="38" cy="67" rx="8" ry="5.5" fill="#F43F5E" opacity="0.38" />
        <ellipse cx="82" cy="67" rx="8" ry="5.5" fill="#F43F5E" opacity="0.38" />

        {/* FACIAL EXPRESSIONS & ACCESSORIES PER STATE */}
        {state === 'welcome' && (
          <g id="face-welcome">
            {/* Sparkly twinkling eyes */}
            <ellipse cx="48" cy="57" rx="5" ry="6.5" fill="#1E293B" />
            <circle cx="50" cy="55" r="2" fill="#FFFFFF" />
            
            <ellipse cx="72" cy="57" rx="5" ry="6.5" fill="#1E293B" />
            <circle cx="74" cy="55" r="2" fill="#FFFFFF" />

            {/* Happy open mouth with little pink tongue */}
            <path d="M53 66 Q60 76 67 66" fill="#F43F5E" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M56 71 Q60 74 64 71" fill="#FFE4E6" />

            {/* Waving cute hand */}
            <g transform="translate(98, 42) rotate(-15)">
              <ellipse cx="8" cy="8" rx="8" ry="8" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="2" />
            </g>

            {/* Gold Sparkle Star */}
            <path 
              d="M96 16 L98 22 L104 24 L98 26 L96 32 L94 26 L88 24 L94 22 Z" 
              fill="#F59E0B" 
              className="animate-spin"
              style={{ transformOrigin: '96px 24px', animationDuration: '8s' }}
            />
          </g>
        )}

        {state === 'listening' && (
          <g id="face-listening">
            {/* Warm, empathetic eyes */}
            <ellipse cx="46" cy="56" rx="5" ry="6.5" fill="#1E293B" />
            <circle cx="48" cy="54" r="2" fill="#FFFFFF" />
            
            <ellipse cx="70" cy="56" rx="5" ry="6.5" fill="#1E293B" />
            <circle cx="72" cy="54" r="2" fill="#FFFFFF" />

            {/* Attentive sweet smile */}
            <path d="M54 67 Q60 73 66 67" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" fill="none" />

            {/* Mini Clipboard accessory */}
            <g transform="translate(86, 52)">
              <rect x="0" y="0" width="18" height="24" rx="3" fill="#BAE6FD" stroke="#0284C7" strokeWidth="1.5" />
              <rect x="4" y="-3" width="10" height="4" rx="1.5" fill="#0284C7" />
              <line x1="4" y1="7" x2="14" y2="7" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="4" y1="12" x2="14" y2="12" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
              <line x1="4" y1="17" x2="10" y2="17" stroke="#0284C7" strokeWidth="1.5" strokeLinecap="round" />
            </g>
          </g>
        )}

        {state === 'breathing' && (
          <g id="face-breathing">
            {/* Zen peaceful curved closed eyes */}
            <path d="M42 58 Q48 51 54 58" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" fill="none" />
            <path d="M66 58 Q72 51 78 58" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" fill="none" />

            {/* Gentle relaxed peaceful smile */}
            <path d="M55 68 Q60 72 65 68" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />

            {/* Little floating zen bubbles */}
            <circle cx="20" cy="35" r="4" fill="#D1FAE5" opacity="0.8" />
            <circle cx="102" cy="40" r="5" fill="#D1FAE5" opacity="0.8" />
          </g>
        )}

        {state === 'caring_hug' && (
          <g id="face-caring">
            {/* Kind loving eyes */}
            <ellipse cx="48" cy="55" rx="5" ry="6" fill="#1E293B" />
            <circle cx="50" cy="53" r="1.8" fill="#FFFFFF" />
            
            <ellipse cx="72" cy="55" rx="5" ry="6" fill="#1E293B" />
            <circle cx="74" cy="53" r="1.8" fill="#FFFFFF" />

            {/* Cheerful grateful smile */}
            <path d="M55 64 Q60 70 65 64" fill="#F43F5E" stroke="#1E293B" strokeWidth="1.6" strokeLinecap="round" />

            {/* Big Heart being hugged */}
            <path 
              d="M60 72 C56 64 45 64 45 74 C45 83 60 92 60 92 C60 92 75 83 75 74 C75 64 64 64 60 72 Z" 
              fill="#F43F5E" 
              stroke="#FFFFFF" 
              strokeWidth="2"
            />

            {/* Cloud arms wrapping around heart */}
            <ellipse cx="43" cy="74" rx="8" ry="6" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.8" transform="rotate(-15 43 74)" />
            <ellipse cx="77" cy="74" rx="8" ry="6" fill="#FFFFFF" stroke="#BAE6FD" strokeWidth="1.8" transform="rotate(15 77 74)" />
          </g>
        )}

        {state === 'gentle_alert' && (
          <g id="face-alert">
            {/* Attentive caring eyes */}
            <ellipse cx="47" cy="57" rx="5.5" ry="6" fill="#1E293B" />
            <circle cx="49" cy="55" r="2" fill="#FFFFFF" />
            
            <ellipse cx="71" cy="57" rx="5.5" ry="6" fill="#1E293B" />
            <circle cx="73" cy="55" r="2" fill="#FFFFFF" />

            {/* Gentle comforting mouth */}
            <path d="M54 68 Q60 74 66 68" stroke="#1E293B" strokeWidth="2.2" strokeLinecap="round" fill="none" />

            {/* Warm Glowing Lantern */}
            <g transform="translate(88, 48)">
              {/* Glow aura */}
              <circle cx="10" cy="12" r="12" fill="#FEF3C7" opacity="0.6" className="animate-pulse" />
              <rect x="3" y="3" width="14" height="18" rx="4" fill="#F59E0B" />
              <rect x="5" y="5" width="10" height="14" rx="2" fill="#FEF3C7" />
              <circle cx="10" cy="12" r="3" fill="#F59E0B" />
              <path d="M6 3 Q10 -2 14 3" stroke="#1E293B" strokeWidth="1.5" fill="none" />
            </g>
          </g>
        )}
      </svg>
    </div>
  );
}
