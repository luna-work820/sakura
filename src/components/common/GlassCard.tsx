import React from 'react';

export type GlassSurface = 'frosted' | 'clear' | 'liquid' | 'hybrid';
export type GlassMaterial = 'clear' | 'tinted';
export type GlassTintAmount = 'clear' | 'default' | 'tinted' | number;

export interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  material?: GlassMaterial;
  surface?: GlassSurface;
  tintAmount?: GlassTintAmount;
  tintColor?: string;
  adaptive?: boolean;
  tint?: number;
  blur?: number;
  live?: boolean;
  className?: string;
}

function resolveTintStrength(tintAmount: GlassTintAmount): number {
  if (typeof tintAmount === 'number') {
    return Math.max(0, Math.min(1, tintAmount));
  }
  if (tintAmount === 'clear') return 0.08;
  if (tintAmount === 'tinted') return 0.14;
  return 0.1;
}

/**
 * GlassCard — ultra-clear ~10% translucent liquid glass surface with crisp 0.5px rim
 * and live optical specular sheen so background artwork shines cleanly through.
 */
export const GlassCard: React.FC<GlassCardProps> = ({
  children,
  material = 'clear',
  surface = 'frosted',
  tintAmount = 'default',
  tintColor,
  adaptive = true,
  tint,
  blur,
  live = false,
  className = '',
  style,
  ...rest
}) => {
  const effectiveSurface: GlassSurface =
    surface === 'frosted' && (tint !== undefined || blur !== undefined)
      ? 'liquid'
      : surface;

  const strength = resolveTintStrength(tintAmount);
  const liquidTint = tint ?? 0.1;
  const liquidBlur = blur ?? 12;

  let backdropFilter = '';
  let baseBackground = '';
  let borderColor = 'rgba(255, 255, 255, 0.56)';
  let boxShadow = '';

  if (material === 'tinted') {
    backdropFilter = 'blur(14px) saturate(165%) brightness(1.06)';
    baseBackground =
      tintColor ||
      'linear-gradient(148deg, rgba(255, 224, 236, 0.14) 0%, rgba(168, 228, 255, 0.08) 100%)';
    borderColor = 'rgba(255, 255, 255, 0.62)';
    boxShadow =
      'inset 0 0.5px 1px rgba(255, 255, 255, 0.6), 0 12px 28px -14px rgba(84, 28, 56, 0.24)';
  } else if (effectiveSurface === 'clear') {
    backdropFilter = 'blur(4px) saturate(140%)';
    baseBackground = tintColor
      ? `linear-gradient(148deg, ${tintColor} 0%, rgba(255, 255, 255, 0.06) 55%, ${tintColor} 100%)`
      : 'linear-gradient(148deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.06) 52%, rgba(255, 255, 255, 0.10) 100%)';
    borderColor = 'rgba(255, 255, 255, 0.56)';
    boxShadow = adaptive
      ? 'inset 0 0.5px 1px rgba(255, 255, 255, 0.55), 0 8px 22px -14px rgba(84, 32, 60, 0.22)'
      : 'inset 0 0.5px 1px rgba(255, 255, 255, 0.48), 0 6px 18px -12px rgba(61, 44, 50, 0.16)';
  } else if (effectiveSurface === 'hybrid') {
    backdropFilter = 'blur(12px) saturate(165%) brightness(1.06)';
    baseBackground = tintColor
      ? `linear-gradient(148deg, rgba(255, 255, 255, 0.12) 0%, ${tintColor} 65%, rgba(255, 255, 255, 0.09) 100%)`
      : 'linear-gradient(148deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.07) 52%, rgba(255, 255, 255, 0.11) 100%)';
    borderColor = 'rgba(255, 255, 255, 0.6)';
    boxShadow =
      'inset 0 0.5px 1px rgba(255, 255, 255, 0.62), inset 1px 0 2px rgba(255, 198, 224, 0.14), inset -1px 0 2px rgba(176, 224, 255, 0.14), 0 12px 28px -14px rgba(94, 48, 86, 0.22)';
  } else if (effectiveSurface === 'liquid') {
    const a1 = Math.min(0.14, liquidTint * 0.22 + 0.08).toFixed(2);
    const a2 = Math.max(0.06, liquidTint * 0.14 + 0.04).toFixed(2);
    backdropFilter = `blur(${Math.min(16, liquidBlur)}px) saturate(165%) brightness(1.05)`;
    baseBackground = tintColor
      ? `linear-gradient(150deg, ${tintColor} 0%, rgba(255, 255, 255, ${a2}) 100%)`
      : `linear-gradient(150deg, rgba(255, 255, 255, ${a1}) 0%, rgba(255, 255, 255, ${a2}) 55%, rgba(255, 255, 255, ${a1}) 100%)`;
    borderColor = 'rgba(255, 255, 255, 0.58)';
    boxShadow =
      'inset 0 0.5px 1px rgba(255, 255, 255, 0.6), 0 12px 28px -14px rgba(94, 48, 86, 0.22)';
  } else {
    // Ultra-clear ~10% glass replacing opaque milky frosted surfaces
    const topAlpha = (0.09 + strength * 0.12).toFixed(2);
    const midAlpha = (0.06 + strength * 0.08).toFixed(2);
    const endAlpha = (0.08 + strength * 0.1).toFixed(2);
    backdropFilter = 'blur(12px) saturate(165%) brightness(1.06)';
    baseBackground = tintColor
      ? `linear-gradient(148deg, rgba(255, 255, 255, ${topAlpha}) 0%, ${tintColor} 58%, rgba(255, 255, 255, ${endAlpha}) 100%)`
      : `linear-gradient(148deg, rgba(255, 255, 255, ${topAlpha}) 0%, rgba(255, 255, 255, ${midAlpha}) 50%, rgba(255, 255, 255, ${endAlpha}) 100%)`;
    borderColor = 'rgba(255, 255, 255, 0.58)';
    boxShadow = adaptive
      ? 'inset 0 0.5px 1px rgba(255, 255, 255, 0.58), 0 12px 28px -14px rgba(84, 32, 60, 0.22)'
      : 'inset 0 0.5px 1px rgba(255, 255, 255, 0.5), 0 10px 24px -14px rgba(61, 44, 50, 0.18)';
  }

  const hasCustomRadius = /\brounded(-|\b)/.test(className);
  const radiusClass = hasCustomRadius ? '' : 'rounded-[28px]';

  return (
    <div
      data-glass-card=""
      data-glass-surface={effectiveSurface}
      data-glass-tone="light"
      data-glass-live={live ? 'true' : undefined}
      style={{
        background: baseBackground,
        backdropFilter,
        WebkitBackdropFilter: backdropFilter,
        borderColor,
        boxShadow,
        ...style,
      }}
      className={`glass-card relative border-[0.5px] ${radiusClass} ${className}`}
      {...rest}
    >
      {effectiveSurface !== 'clear' && (
        <span
          aria-hidden="true"
          className={`glass-card-rim pointer-events-none absolute inset-0 rounded-[inherit] ${
            live ? 'glass-card-live-sheen' : ''
          }`}
        />
      )}
      <div className="relative z-10 h-full w-full">{children}</div>
    </div>
  );
};
