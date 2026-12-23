import React from 'react';

interface IPhoneMockupProps {
  children: React.ReactNode;
  floatingOverlay?: React.ReactNode;
  darkStatusBar?: boolean;
  statusBarBgClass?: string;
  homeBarBgClass?: string;
  timeText?: string;
  size?: 'compact' | 'default' | 'hero';
  className?: string;
}

/**
 * Photorealistic Studio iPhone 16 Pro Titanium Mockup
 * - Multi-stop brushed titanium metallic outer chassis + authentic antenna bands
 * - Sculpted 3D anodized side buttons (Action, Vol+, Vol-, Side Power)
 * - Glossy Ceramic Shield black glass bezel with inner specular rim highlight
 * - Recessed top earpiece micro-slit + Dynamic Island with TrueDepth sapphire camera lens glint
 * - Native Apple iOS SVG status bar icons (4-bar signal, Wi-Fi fan, iOS battery)
 * - Subtle diagonal OLED glass reflection overlay + deep ambient studio shadow
 */
export function IPhoneMockup({
  children,
  floatingOverlay,
  darkStatusBar = false,
  statusBarBgClass,
  homeBarBgClass,
  timeText = '9:41',
  size = 'default',
  className = '',
}: IPhoneMockupProps) {
  const sizeClasses =
    size === 'compact'
      ? 'w-[254px] sm:w-[278px] h-[476px] sm:h-[520px]'
      : size === 'hero'
        ? 'w-[292px] xl:w-[306px] h-[578px] xl:h-[602px]'
        : 'w-[288px] xl:w-[310px] h-[564px] xl:h-[604px] max-h-[79vh]';

  const statusTextColor = darkStatusBar ? 'text-white' : 'text-[#1D1D1F]';
  const statusIconColor = darkStatusBar ? '#FFFFFF' : '#1D1D1F';

  return (
    <div className={`relative mx-auto select-none shrink-0 ${sizeClasses} ${className}`}>
      {/* Studio Ground Contact + Ambient Elevation Shadow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-x-3 -bottom-5 top-8 rounded-[56px] bg-black/25 blur-2xl -z-10"
      />

      {/* Sculpted Anodized Titanium Left Buttons: Action + Volume Up + Volume Down */}
      <div
        aria-hidden="true"
        className="absolute -left-[3.5px] top-[98px] w-[3.5px] h-[24px] rounded-l-[2px] shadow-xs"
        style={{
          background: 'linear-gradient(180deg, #9B9BA3 0%, #3E3E44 50%, #7C7C84 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -left-[3.5px] top-[142px] w-[3.5px] h-[46px] rounded-l-[2px] shadow-xs"
        style={{
          background: 'linear-gradient(180deg, #9B9BA3 0%, #3E3E44 50%, #7C7C84 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -left-[3.5px] top-[198px] w-[3.5px] h-[46px] rounded-l-[2px] shadow-xs"
        style={{
          background: 'linear-gradient(180deg, #9B9BA3 0%, #3E3E44 50%, #7C7C84 100%)',
        }}
      />

      {/* Sculpted Anodized Titanium Right Side Power Button */}
      <div
        aria-hidden="true"
        className="absolute -right-[3.5px] top-[156px] w-[3.5px] h-[68px] rounded-r-[2px] shadow-xs"
        style={{
          background: 'linear-gradient(180deg, #9B9BA3 0%, #3E3E44 50%, #7C7C84 100%)',
        }}
      />

      {/* Outer Brushed Titanium Metallic Chassis */}
      <div
        className="relative w-full h-full rounded-[50px] p-[3.5px] shadow-[0_28px_60px_-14px_rgba(0,0,0,0.42),0_10px_22px_-8px_rgba(0,0,0,0.28)]"
        style={{
          background:
            'linear-gradient(140deg, #9A9AA2 0%, #3A3A40 18%, #1C1C20 44%, #52525A 72%, #A6A6AE 92%, #48484F 100%)',
        }}
      >
        {/* Subtle Metallic Specular Rim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-[1px] rounded-[49px] ring-1 ring-inset ring-white/30"
        />

        {/* Authentic iPhone Titanium Antenna Seams */}
        <div aria-hidden="true" className="pointer-events-none absolute top-[62px] left-0 w-[3.5px] h-[5px] bg-[#1A1A1E]/75" />
        <div aria-hidden="true" className="pointer-events-none absolute top-[62px] right-0 w-[3.5px] h-[5px] bg-[#1A1A1E]/75" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-[62px] left-0 w-[3.5px] h-[5px] bg-[#1A1A1E]/75" />
        <div aria-hidden="true" className="pointer-events-none absolute bottom-[62px] right-0 w-[3.5px] h-[5px] bg-[#1A1A1E]/75" />

        {/* Glossy Ceramic Shield Obsidian Bezel */}
        <div className="relative w-full h-full rounded-[46.5px] bg-[#08080A] p-[7.5px] ring-1 ring-inset ring-white/10">
          {/* Recessed Micro Earpiece Speaker Slit */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[4px] left-1/2 -translate-x-1/2 w-[42px] h-[2.5px] rounded-full bg-[#242428] z-30"
          />

          {/* Inner Clipped OLED Display */}
          <div className="relative w-full h-full rounded-[39px] overflow-hidden flex flex-col bg-white ring-1 ring-black/40">
            {/* Native iOS Status Bar + Realistic Dynamic Island */}
            <div
              className={`relative flex items-center justify-between px-5 pt-2.5 pb-1.5 shrink-0 z-20 transition-colors duration-300 ${
                statusBarBgClass ?? (darkStatusBar ? 'bg-transparent' : 'bg-white')
              }`}
            >
              {/* Time */}
              <span className={`text-[11px] font-bold tracking-tight pl-1 ${statusTextColor}`}>
                {timeText}
              </span>

              {/* Dynamic Island Pill with TrueDepth Sapphire Camera Lens */}
              <div className="relative w-[84px] h-[23px] rounded-full bg-[#050507] flex items-center justify-end pr-[7px] shadow-[inset_0_0_2px_rgba(255,255,255,0.12)]">
                {/* Ambient Sensor Dot */}
                <span className="w-[4px] h-[4px] rounded-full bg-[#181B26] mr-[7px]" />
                {/* Front TrueDepth Camera Sapphire Glass Lens */}
                <span
                  className="w-[10px] h-[10px] rounded-full flex items-center justify-center ring-1 ring-[#1E2438]"
                  style={{
                    background:
                      'radial-gradient(circle at 35% 35%, #4A66B0 0%, #162244 45%, #070B16 100%)',
                  }}
                >
                  <span className="w-[2.5px] h-[2.5px] rounded-full bg-sky-200/80 -translate-x-[1px] -translate-y-[1px]" />
                </span>
              </div>

              {/* Authentic iOS Signal, Wi-Fi, Battery SVG */}
              <div className="flex items-center gap-[5px] pr-0.5">
                {/* 4-Bar Cellular Signal */}
                <svg width="13" height="9" viewBox="0 0 13 9" fill="none" aria-hidden="true">
                  <rect x="0" y="6" width="2.2" height="3" rx="0.6" fill={statusIconColor} />
                  <rect x="3.4" y="4.2" width="2.2" height="4.8" rx="0.6" fill={statusIconColor} />
                  <rect x="6.8" y="2.2" width="2.2" height="6.8" rx="0.6" fill={statusIconColor} />
                  <rect x="10.2" y="0" width="2.2" height="9" rx="0.6" fill={statusIconColor} />
                </svg>

                {/* Wi-Fi Fan */}
                <svg width="12" height="9" viewBox="0 0 14 10" fill="none" aria-hidden="true">
                  <path
                    d="M1 3.4C4.3 0.4 9.7 0.4 13 3.4"
                    stroke={statusIconColor}
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <path
                    d="M3.4 5.9C5.4 4.1 8.6 4.1 10.6 5.9"
                    stroke={statusIconColor}
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                  <circle cx="7" cy="8.5" r="1.2" fill={statusIconColor} />
                </svg>

                {/* iOS Battery */}
                <svg width="20" height="10" viewBox="0 0 22 11" fill="none" aria-hidden="true">
                  <rect
                    x="0.7"
                    y="0.8"
                    width="18.2"
                    height="9.4"
                    rx="2.6"
                    stroke={statusIconColor}
                    strokeOpacity="0.65"
                    strokeWidth="1.2"
                  />
                  <rect
                    x="2.4"
                    y="2.4"
                    width="13.8"
                    height="6.2"
                    rx="1.3"
                    fill={darkStatusBar ? '#FFFFFF' : '#1EC98F'}
                  />
                  <path
                    d="M20.2 3.7C20.9 3.9 21.3 4.6 21.3 5.5C21.3 6.4 20.9 7.1 20.2 7.3V3.7Z"
                    fill={statusIconColor}
                    fillOpacity="0.55"
                  />
                </svg>
              </div>
            </div>

            {/* Live Display Content */}
            <div className="flex-1 overflow-hidden flex flex-col relative z-10">{children}</div>

            {/* iOS Home Indicator */}
            <div
              className={`py-2 flex justify-center shrink-0 z-20 transition-colors duration-300 ${
                homeBarBgClass ?? (darkStatusBar ? 'bg-transparent' : 'bg-white')
              }`}
            >
              <div
                className={`w-[96px] h-[4px] rounded-full ${
                  darkStatusBar ? 'bg-white/60' : 'bg-[#1D1D1F]/25'
                }`}
              />
            </div>

            {/* Subtle Diagonal Ceramic Shield Glass Reflection Sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30 rounded-[39px]"
              style={{
                background:
                  'linear-gradient(122deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.03) 26%, rgba(255,255,255,0) 44%)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Optional Pop-Out Floating Overlay (renders cleanly outside titanium bezels!) */}
      {floatingOverlay}
    </div>
  );
}
