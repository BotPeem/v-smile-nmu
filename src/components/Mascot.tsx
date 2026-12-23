export type MascotState = 'welcome' | 'listening' | 'breathing' | 'caring_hug' | 'gentle_alert';
export type MascotColor = 'mint' | 'coral' | 'blue' | 'yellow';
export type FukuMood = 'happy' | 'okay' | 'tired' | 'stressed' | 'sad' | 'breathing';

interface MascotProps {
  mood?: FukuMood;
  state?: MascotState;
  color?: MascotColor;
  size?: number;
  className?: string;
  animate?: boolean;
  alt?: string;
}

const MOOD_MAP: Record<FukuMood, string> = {
  happy: '/characters/fuku-happy.png',
  okay: '/characters/fuku-okay.png',
  tired: '/characters/fuku-tired.png',
  stressed: '/characters/fuku-stressed.png',
  sad: '/characters/fuku-sad.png',
  breathing: '/characters/fuku-breathing.png',
};

const COLOR_TO_MOOD: Record<MascotColor, FukuMood> = {
  mint: 'okay',
  yellow: 'happy',
  blue: 'tired',
  coral: 'sad',
};

const STATE_TO_MOOD: Record<MascotState, FukuMood> = {
  welcome: 'okay',
  listening: 'sad',
  breathing: 'breathing',
  caring_hug: 'sad',
  gentle_alert: 'stressed',
};

export function Mascot({
  mood,
  state,
  color,
  size = 112,
  className = '',
  animate = true,
  alt = 'น้องฟุกุ NMU-Smile',
}: MascotProps) {
  const resolvedMood: FukuMood =
    mood ??
    (state ? STATE_TO_MOOD[state] : color ? COLOR_TO_MOOD[color] : 'okay');
  const src = MOOD_MAP[resolvedMood];

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none shrink-0 ${
        animate ? 'animate-float-gentle' : ''
      } ${className}`}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={alt}
        draggable={false}
        className="w-full h-full object-contain drop-shadow-[0_8px_16px_rgba(29,29,31,0.12)]"
      />
    </div>
  );
}
