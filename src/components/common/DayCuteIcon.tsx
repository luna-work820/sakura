import React from 'react';
import { DayColorScheme } from '../../data/dayColors';

interface DayCuteIconProps {
  scheme: DayColorScheme;
  variant?: 'full' | 'mini';
  className?: string;
}

export const DayCuteIcon: React.FC<DayCuteIconProps> = ({
  scheme,
  variant = 'full',
  className = '',
}) => {
  if (scheme.imageUrl) {
    return (
      <img
        src={scheme.imageUrl}
        alt={scheme.label}
        decoding="async"
        loading="lazy"
        className={`object-contain select-none pointer-events-none ${
          variant === 'mini' ? 'w-7 h-7 rounded-lg' : 'w-10 h-10 rounded-xl'
        } ${className}`}
      />
    );
  }

  const text = variant === 'mini' ? scheme.miniKaomoji : scheme.kaomoji;

  return (
    <span
      style={{ color: scheme.text }}
      className={`inline-flex items-center justify-center whitespace-nowrap select-none leading-none font-sans text-xs font-bold tracking-tight ${className}`}
      aria-hidden="true"
    >
      {text}
    </span>
  );
};
