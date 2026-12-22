import React from 'react';

export type LogoLayerFocus = 'all' | 'aj' | 'je' | 'blueprint';

interface AjeLogoProps {
  className?: string;
  layerFocus?: LogoLayerFocus;
  primaryColor?: string;
  accentColor?: string;
  mutedColor?: string;
  strokeWidth?: number;
  showGrid?: boolean;
  title?: string;
}

/**
 * Aaron Joseph Electronics "AJE" Ash-style ligature monogram.
 * Geometry:
 * - Left: "A" with crossbar.
 * - A + J: Right lower leg of "A" curves seamlessly into the left U-hook of "J".
 * - J + E: Upright stem of "J" and left vertical spine of "E" share one stem.
 */
export const AjeLogo: React.FC<AjeLogoProps> = ({
  className = 'w-12 h-8',
  layerFocus = 'all',
  primaryColor = 'currentColor',
  accentColor = '#D95D16',
  mutedColor = 'rgba(148, 163, 184, 0.35)',
  strokeWidth = 10,
  showGrid = false,
  title = 'Aaron Joseph Electronics AJE Monogram',
}) => {
  const isBlueprint = layerFocus === 'blueprint' || showGrid;

  const isAjActive = layerFocus === 'aj';
  const isJeActive = layerFocus === 'je';

  const aStroke =
    layerFocus === 'all' || layerFocus === 'blueprint'
      ? primaryColor
      : isAjActive
        ? accentColor
        : mutedColor;

  const jHookStroke =
    layerFocus === 'all' || layerFocus === 'blueprint'
      ? primaryColor
      : isAjActive || isJeActive
        ? accentColor
        : mutedColor;

  const jStemStroke =
    layerFocus === 'all' || layerFocus === 'blueprint'
      ? primaryColor
      : isAjActive || isJeActive
        ? accentColor
        : mutedColor;

  const eCornerAndArmsStroke =
    layerFocus === 'all' || layerFocus === 'blueprint'
      ? primaryColor
      : isJeActive
        ? accentColor
        : mutedColor;

  return (
    <svg
      viewBox="0 0 184 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label={title}
    >
      <title>{title}</title>

      {isBlueprint && (
        <g aria-hidden="true">
          {/* Cap-height, middle arm, A-crossbar, baseline, and U-overshoot guides */}
          <line x1="8" y1="22" x2="176" y2="22" stroke="currentColor" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="8" y1="57" x2="176" y2="57" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="8" y1="67" x2="82" y2="67" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="2 3" />
          <line x1="8" y1="92" x2="176" y2="92" stroke="currentColor" strokeOpacity="0.18" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="8" y1="101" x2="176" y2="101" stroke={accentColor} strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 2" />
          {/* Vertical construction axes */}
          <line x1="44" y1="10" x2="44" y2="112" stroke="currentColor" strokeOpacity="0.14" strokeWidth="1" strokeDasharray="3 3" />
          <line x1="68" y1="10" x2="68" y2="112" stroke={accentColor} strokeOpacity="0.35" strokeWidth="1" strokeDasharray="2 2" />
          <line x1="110" y1="10" x2="110" y2="112" stroke={accentColor} strokeOpacity="0.45" strokeWidth="1.2" strokeDasharray="3 3" />
          <circle cx="68" cy="82" r="4.5" fill={accentColor} />
          <circle cx="110" cy="80" r="4.5" fill={accentColor} />
          <circle cx="110" cy="57" r="3.5" fill={accentColor} />
        </g>
      )}

      {/* E lower spine & horizontal bars (drawn first when muted so active J stem sits cleanly on top) */}
      <path
        d="M 110 80 L 110 92 L 158 92 M 110 22 L 158 22 M 110 57 L 148 57"
        stroke={eCornerAndArmsStroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transition: 'stroke 180ms ease' }}
      />

      {/* Letter A: Left slant, apex, right slant + crossbar */}
      <path
        d="M 18 92 L 44 22 L 68 82 M 28 67 L 61 67"
        stroke={aStroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transition: 'stroke 180ms ease' }}
      />

      {/* A + J Connection & J Upright Stem (shared with E's left spine) */}
      <path
        d="M 68 82 C 72 97, 81 101, 90 101 C 100 101, 110 95, 110 80"
        stroke={jHookStroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transition: 'stroke 180ms ease' }}
      />
      <path
        d="M 110 80 L 110 22"
        stroke={jStemStroke}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ transition: 'stroke 180ms ease' }}
      />
    </svg>
  );
};

export function getAjeLogoSvgString(color = '#0F172A'): string {
  return `<svg viewBox="0 0 184 120" fill="none" xmlns="http://www.w3.org/2000/svg">
  <title>Aaron Joseph Electronics — AJE Ligature</title>
  <path d="M 18 92 L 44 22 L 68 82" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 28 67 L 61 67" stroke="${color}" stroke-width="10" stroke-linecap="round"/>
  <path d="M 68 82 C 72 97, 81 101, 90 101 C 100 101, 110 95, 110 80" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 110 22 L 110 92" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M 110 22 L 158 22 M 110 57 L 148 57 M 110 92 L 158 92" stroke="${color}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;
}
