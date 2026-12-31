import React from 'react';
import { GlassCard } from './GlassCard';

// French Vintage Doll Bow SVG
export const VintageBow: React.FC<{ className?: string; size?: number; color?: string }> = ({
  className = '',
  size = 28,
  color = '#D56989',
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 80"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`inline-block ${className}`}
  >
    {/* Left Loop */}
    <path
      d="M50 30 C30 5 5 15 8 40 C10 58 35 48 50 35 Z"
      fill="#EA9CAF"
      stroke={color}
      strokeWidth="2.5"
    />
    <path
      d="M48 31 C35 15 18 22 20 38"
      stroke="#FFFFFF"
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity="0.8"
    />
    {/* Right Loop */}
    <path
      d="M50 30 C70 5 95 15 92 40 C90 58 65 48 50 35 Z"
      fill="#EA9CAF"
      stroke={color}
      strokeWidth="2.5"
    />
    <path
      d="M52 31 C65 15 82 22 80 38"
      stroke="#FFFFFF"
      strokeWidth="1.5"
      strokeLinecap="round"
      opacity="0.8"
    />
    {/* Left Tail */}
    <path
      d="M45 36 C35 50 20 68 12 75 C18 72 28 65 35 68 C40 55 45 42 47 38 Z"
      fill="#D56989"
      opacity="0.9"
    />
    {/* Right Tail */}
    <path
      d="M55 36 C65 50 80 68 88 75 C82 72 72 65 65 68 C60 55 55 42 53 38 Z"
      fill="#D56989"
      opacity="0.9"
    />
    {/* Center Knot */}
    <ellipse cx="50" cy="33" rx="8" ry="7" fill="#FCEFF4" stroke={color} strokeWidth="3" />
    <circle cx="50" cy="33" r="2.5" fill={color} />
  </svg>
);

// French Floral Festoon Ribbon Garland (inspired by Image 2 & 3)
export const VintageGarlandDivider: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center justify-center gap-2 py-2 overflow-hidden select-none ${className}`}>
    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-[#EA9CAF]/60 to-[#D56989]/80" />
    <div className="flex items-center gap-1.5 px-2 text-[#D56989]">
      <span className="text-xs text-[#C2DC80] font-serif">✿</span>
      <VintageBow size={20} />
      <span className="text-xs text-[#C2DC80] font-serif">✿</span>
    </div>
    <div className="h-px flex-1 bg-gradient-to-l from-transparent via-[#EA9CAF]/60 to-[#D56989]/80" />
  </div>
);

// Optical GlassCard wrapper preserving existing ScallopedCard call sites
export const ScallopedCard: React.FC<{
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  id?: string;
  onClick?: () => void;
  tintColor?: string;
  surface?: 'frosted' | 'clear' | 'liquid' | 'hybrid';
  live?: boolean;
}> = ({ children, className = '', style, id, onClick, tintColor, surface = 'frosted', live = false }) => (
  <GlassCard
    id={id}
    style={style}
    onClick={onClick}
    tintColor={tintColor}
    surface={surface}
    live={live}
    className={`rounded-[28px] ${className}`}
  >
    {children}
  </GlassCard>
);
