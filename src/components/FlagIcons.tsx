import { useId } from 'react';

interface FlagProps {
  className?: string;
}

/** Crisp circular SVG Thailand national flag (1:1:2:1:1 horizontal stripes) */
export function ThaiFlagCircle({ className = 'w-6 h-6' }: FlagProps) {
  const clipId = `th-flag-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className={`${className} rounded-full shrink-0 ring-1 ring-black/10 shadow-xs`}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="18" cy="18" r="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="36" height="6" fill="#D8292F" />
        <rect x="0" y="6" width="36" height="6" fill="#FFFFFF" />
        <rect x="0" y="12" width="36" height="12" fill="#2D2A6E" />
        <rect x="0" y="24" width="36" height="6" fill="#FFFFFF" />
        <rect x="0" y="30" width="36" height="6" fill="#D8292F" />
      </g>
    </svg>
  );
}

/** Crisp circular SVG United Kingdom Union Jack flag */
export function UkFlagCircle({ className = 'w-6 h-6' }: FlagProps) {
  const clipId = `uk-flag-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className={`${className} rounded-full shrink-0 ring-1 ring-black/10 shadow-xs`}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="18" cy="18" r="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="36" height="36" fill="#012169" />
        {/* White diagonals */}
        <path d="M0 0 L36 36 M36 0 L0 36" stroke="#FFFFFF" strokeWidth="6.5" />
        {/* Red diagonals */}
        <path d="M0 0 L36 36 M36 0 L0 36" stroke="#C8102E" strokeWidth="2.8" />
        {/* White cross */}
        <path d="M18 0 V36 M0 18 H36" stroke="#FFFFFF" strokeWidth="9.5" />
        {/* Red cross */}
        <path d="M18 0 V36 M0 18 H36" stroke="#C8102E" strokeWidth="5.2" />
      </g>
    </svg>
  );
}

/** Crisp circular SVG United States flag */
export function UsFlagCircle({ className = 'w-6 h-6' }: FlagProps) {
  const clipId = `us-flag-${useId().replace(/:/g, '')}`;
  return (
    <svg
      viewBox="0 0 36 36"
      aria-hidden="true"
      className={`${className} rounded-full shrink-0 ring-1 ring-black/10 shadow-xs`}
    >
      <defs>
        <clipPath id={clipId}>
          <circle cx="18" cy="18" r="18" />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clipId})`}>
        <rect width="36" height="36" fill="#FFFFFF" />
        {[0, 2, 4, 6, 8, 10, 12].map((i) => (
          <rect key={i} x="0" y={i * 2.77} width="36" height="2.77" fill="#B22234" />
        ))}
        <rect x="0" y="0" width="18" height="19.4" fill="#3C3B6E" />
        {/* Crisp stylized star dots in canton */}
        {[4, 9, 14].map((x) =>
          [4, 9.5, 15].map((y) => (
            <circle key={`${x}-${y}`} cx={x} cy={y} r="1.15" fill="#FFFFFF" />
          ))
        )}
        {[6.5, 11.5].map((x) =>
          [6.8, 12.2].map((y) => (
            <circle key={`b-${x}-${y}`} cx={x} cy={y} r="1.05" fill="#FFFFFF" />
          ))
        )}
      </g>
    </svg>
  );
}

/** Overlapping dual UK + US circular flag badge for English communication option */
export function EnglishDualFlagCircles() {
  return (
    <span className="inline-flex items-center shrink-0" aria-hidden="true">
      <UkFlagCircle className="w-6 h-6 relative z-10 ring-2 ring-white" />
      <UsFlagCircle className="w-6 h-6 -ml-2 relative z-0 ring-2 ring-white" />
    </span>
  );
}
