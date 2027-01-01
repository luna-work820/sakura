import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { playSfx } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/storage';

const BODY_SRC = '/assets/tarot/timer_clock_body.webp';
const GEM_LEFT_SRC = '/assets/tarot/timer_gem_left.webp';
const GEM_RIGHT_SRC = '/assets/tarot/timer_gem_right.webp';
const GEM_BOTTOM_SRC = '/assets/tarot/timer_gem_bottom.webp';

const ALL_TIMER_ASSETS = [BODY_SRC, GEM_LEFT_SRC, GEM_RIGHT_SRC, GEM_BOTTOM_SRC];
let assetsPreloaded = false;

/** Preload & decode all 4 crystal timer PNG layers into memory to prevent mount jank */
export function preloadCrystalTimerAssets(): void {
  if (assetsPreloaded || typeof window === 'undefined') return;
  assetsPreloaded = true;
  ALL_TIMER_ASSETS.forEach((src) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  });
}

// Exact pixel-derived geometry from cleaned image_20d04a1d.png (FULL_BBOX 683 x 1095)
const CLOCK_ASPECT = '683 / 1095';
const DIAL_POS = { left: '36.97%', top: '58.45%', width: '26.65%', height: '16.62%' };
const GEM_LEFT_POS = { left: '21.52%', top: '61.46%', width: '11.86%', height: '10.87%' };
const GEM_RIGHT_POS = { left: '67.50%', top: '61.19%', width: '11.86%', height: '11.05%' };
const GEM_BOTTOM_POS = { left: '42.17%', top: '77.53%', width: '16.84%', height: '22.47%' };

const ART_FONT: React.CSSProperties = {
  fontFamily: "'Playfair Display', 'Cormorant Garamond', Georgia, serif",
  fontVariantNumeric: 'tabular-nums',
};

interface SparkleSpec {
  left: string;
  top: string;
  size: number;
  delay: number;
  color: string;
}

const SIDE_LEFT_SPARKLES: SparkleSpec[] = [
  { left: '-8%', top: '18%', size: 8, delay: 0, color: '#FFFFFF' },
  { left: '12%', top: '-4%', size: 6, delay: 45, color: '#D6F0FF' },
  { left: '-16%', top: '56%', size: 6, delay: 65, color: '#EAF8FF' },
  { left: '16%', top: '96%', size: 7, delay: 30, color: '#FFFFFF' },
  { left: '62%', top: '4%', size: 5, delay: 80, color: '#D6F0FF' },
  { left: '54%', top: '98%', size: 5, delay: 55, color: '#FFFFFF' },
];

const SIDE_RIGHT_SPARKLES: SparkleSpec[] = [
  { left: '108%', top: '18%', size: 8, delay: 0, color: '#FFFFFF' },
  { left: '88%', top: '-4%', size: 6, delay: 45, color: '#D6F0FF' },
  { left: '116%', top: '56%', size: 6, delay: 65, color: '#EAF8FF' },
  { left: '84%', top: '96%', size: 7, delay: 30, color: '#FFFFFF' },
  { left: '38%', top: '4%', size: 5, delay: 80, color: '#D6F0FF' },
  { left: '46%', top: '98%', size: 5, delay: 55, color: '#FFFFFF' },
];

const BOTTOM_SPARKLES: SparkleSpec[] = [
  { left: '-8%', top: '26%', size: 7, delay: 0, color: '#FFFFFF' },
  { left: '106%', top: '22%', size: 7, delay: 30, color: '#D6F0FF' },
  { left: '2%', top: '72%', size: 6, delay: 55, color: '#EAF8FF' },
  { left: '96%', top: '70%', size: 8, delay: 20, color: '#FFFFFF' },
  { left: '28%', top: '98%', size: 6, delay: 75, color: '#D6F0FF' },
  { left: '72%', top: '94%', size: 5, delay: 90, color: '#FFFFFF' },
];

const SparkleBurst: React.FC<{ specs: SparkleSpec[]; tick: number }> = ({ specs, tick }) => {
  if (tick <= 0) return null;
  return (
    <span key={tick} aria-hidden="true" className="pointer-events-none absolute inset-0">
      {specs.map((sp, i) => (
        <svg
          key={i}
          viewBox="0 0 16 16"
          width={sp.size}
          height={sp.size}
          style={{
            left: sp.left,
            top: sp.top,
            animationDelay: `${sp.delay}ms`,
            filter: 'drop-shadow(0 0 3px rgba(176, 228, 255, 0.85))',
          }}
          className="crystal-sparkle-star absolute"
        >
          <path
            d="M8 0 C8.4 4.8 11.2 7.6 16 8 C11.2 8.4 8.4 11.2 8 16 C7.6 11.2 4.8 8.4 0 8 C4.8 7.6 7.6 4.8 8 0 Z"
            fill={sp.color}
          />
        </svg>
      ))}
    </span>
  );
};

function formatArtSeconds(seconds: number): string {
  return String(Math.max(0, Math.round(seconds)));
}

interface FloatingCrystalTimerProps {
  restRemaining: number | null;
  defaultSeconds?: number;
  onAdjust: (deltaSeconds: number) => void;
  onComplete: () => void;
}

export const FloatingCrystalTimer: React.FC<FloatingCrystalTimerProps> = ({
  restRemaining,
  defaultSeconds = 60,
  onAdjust,
  onComplete,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [leftTick, setLeftTick] = useState(0);
  const [rightTick, setRightTick] = useState(0);
  const [bottomTick, setBottomTick] = useState(0);
  const closeTimerRef = useRef<number | null>(null);
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const miniClockRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    preloadCrystalTimerAssets();
    return () => {
      if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useLayoutEffect(() => {
    const updatePosition = () => {
      const btn = miniClockRef.current;
      const anchor = anchorRef.current;
      if (!btn || !anchor) return;
      const anchorTop = anchor.getBoundingClientRect().top;
      const headerMinTop = 64;
      const nextTop = Math.max(headerMinTop, Math.round(anchorTop - 144));
      btn.style.transform = `translate3d(0, ${nextTop}px, 0)`;
    };

    updatePosition();
    let rafId = 0;
    const onScrollOrResize = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updatePosition();
      });
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScrollOrResize);
      window.removeEventListener('resize', onScrollOrResize);
    };
  }, []);

  useEffect(() => {
    if (!isExpanded) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        playSfx('pocket_close');
        setIsExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isExpanded]);

  const isActive = restRemaining !== null;
  const displaySeconds = restRemaining !== null ? restRemaining : defaultSeconds;
  const isUrgent = isActive && displaySeconds <= 10;
  const displayText = formatArtSeconds(displaySeconds);
  const digitCount = displayText.length;

  const handleOpen = () => {
    playSfx('pocket_open');
    triggerHaptic('light');
    setIsExpanded(true);
  };

  const handleClose = () => {
    playSfx('pocket_close');
    setIsExpanded(false);
  };

  const handleLeftGem = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSfx('pocket_minus');
    triggerHaptic('light');
    setLeftTick((n) => n + 1);
    onAdjust(-10);
  };

  const handleRightGem = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSfx('pocket_plus');
    triggerHaptic('light');
    setRightTick((n) => n + 1);
    onAdjust(10);
  };

  const handleBottomGem = (e: React.MouseEvent) => {
    e.stopPropagation();
    playSfx('pocket_done');
    triggerHaptic('medium');
    setBottomTick((n) => n + 1);
    onComplete();
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setIsExpanded(false);
    }, 380);
  };

  const miniDialGlassStyle: React.CSSProperties = {
    background: isUrgent
      ? 'radial-gradient(circle at 32% 28%, rgba(255, 245, 248, 0.72) 0%, rgba(250, 214, 226, 0.44) 68%, rgba(236, 178, 200, 0.48) 100%)'
      : 'radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.68) 0%, rgba(220, 239, 252, 0.38) 68%, rgba(188, 222, 248, 0.46) 100%)',
    backdropFilter: 'blur(10px) saturate(135%)',
    WebkitBackdropFilter: 'blur(10px) saturate(135%)',
    border: '0.5px solid rgba(255, 255, 255, 0.72)',
    transition: 'background 250ms ease-out',
  };

  const expandedDialGlassStyle: React.CSSProperties = {
    background: isUrgent
      ? 'radial-gradient(circle at 32% 28%, rgba(255, 245, 248, 0.74) 0%, rgba(250, 214, 226, 0.42) 66%, rgba(236, 178, 200, 0.48) 100%)'
      : 'radial-gradient(circle at 32% 28%, rgba(255, 255, 255, 0.70) 0%, rgba(220, 239, 252, 0.36) 66%, rgba(188, 222, 248, 0.44) 100%)',
    backdropFilter: 'blur(14px) saturate(150%)',
    WebkitBackdropFilter: 'blur(14px) saturate(150%)',
    border: '0.5px solid rgba(255, 255, 255, 0.74)',
    boxShadow: isUrgent
      ? 'inset 0 1px 6px rgba(255, 255, 255, 0.68), 0 0 14px rgba(213, 105, 137, 0.34)'
      : 'inset 0 1px 6px rgba(255, 255, 255, 0.72), 0 0 12px rgba(142, 204, 248, 0.28)',
    transition: 'background 250ms ease-out, box-shadow 250ms ease-out',
  };

  return (
    <>
      {/* Invisible layout anchor inside <main> to track scroll offset cleanly */}
      <span ref={anchorRef} aria-hidden="true" className="block h-0 w-0 pointer-events-none" />

      {/* Scroll-following right-side mini winged crystal clock (fixed via portal to bypass overflow-x-hidden) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={miniClockRef}
            style={{
              top: 0,
              right: 'max(8px, calc(50vw - 224px + 8px))',
              transform: 'translate3d(0, 64px, 0)',
            }}
            className={`fixed z-[25] w-[80px] will-change-transform ${
              isExpanded ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            <button
              type="button"
              onClick={handleOpen}
              aria-label={isActive ? `休息倒计时 ${displaySeconds} 秒` : '打开休息计时器'}
              style={{ aspectRatio: CLOCK_ASPECT }}
              className={`crystal-pendant-fade lg-spring-btn relative block w-full cursor-pointer outline-none select-none bg-transparent ${
                isExpanded ? 'opacity-0 pointer-events-none' : 'opacity-100'
              }`}
            >
            <div
              className="absolute rounded-full flex items-center justify-center pointer-events-none z-0"
              style={{ ...DIAL_POS, ...miniDialGlassStyle }}
            >
              <span
                style={{
                  ...ART_FONT,
                  color: isUrgent ? '#B8255A' : isActive ? '#34587A' : '#647E96',
                  fontSize: digitCount >= 3 ? '12px' : '13px',
                  textShadow: '0 1px 2px rgba(255, 255, 255, 0.85)',
                }}
                className="font-bold italic leading-none tracking-tight"
              >
                {displayText}
              </span>
            </div>

            <img
              src={BODY_SRC}
              alt=""
              decoding="async"
              draggable={false}
              style={{
                filter: isUrgent
                  ? 'drop-shadow(0 5px 12px rgba(213, 105, 137, 0.42))'
                  : 'drop-shadow(0 5px 10px rgba(48, 86, 128, 0.24))',
              }}
              className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
            />
            <img
              src={GEM_LEFT_SRC}
              alt=""
              decoding="async"
              draggable={false}
              style={GEM_LEFT_POS}
              className="absolute object-contain pointer-events-none z-10"
            />
            <img
              src={GEM_RIGHT_SRC}
              alt=""
              decoding="async"
              draggable={false}
              style={GEM_RIGHT_POS}
              className="absolute object-contain pointer-events-none z-10"
            />
            <img
              src={GEM_BOTTOM_SRC}
              alt=""
              decoding="async"
              draggable={false}
              style={GEM_BOTTOM_POS}
              className="absolute object-contain pointer-events-none z-10"
            />
            </button>
          </div>,
          document.body
        )}

      {/* Expanded transparent winged crystal timer overlay — tapping ANY blank area closes it */}
      {isExpanded &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="休息倒计时"
            onClick={handleClose}
            style={{
              backgroundColor: 'rgba(28, 42, 60, 0.20)',
              backdropFilter: 'blur(5px)',
              WebkitBackdropFilter: 'blur(5px)',
            }}
            className="crystal-overlay-fade fixed inset-0 z-[95] flex items-center justify-center p-4 cursor-pointer"
          >
            {/* Wrapper is pointer-events-none so clicking empty wing/space areas immediately closes */}
            <div
              style={{
                aspectRatio: CLOCK_ASPECT,
                transform: 'translateZ(0)',
              }}
              className="crystal-pendant-fade pointer-events-none relative w-[min(316px,82vw)] max-h-[82dvh] select-none"
            >
              {/* Frosted glass circular center dial */}
              <div
                className="absolute rounded-full flex items-center justify-center pointer-events-none z-0"
                style={{ ...DIAL_POS, ...expandedDialGlassStyle }}
              >
                <span
                  style={{
                    ...ART_FONT,
                    color: isUrgent ? '#B8255A' : '#325678',
                    fontSize:
                      digitCount >= 3
                        ? 'clamp(22px, 7.2vw, 30px)'
                        : 'clamp(30px, 9.4vw, 40px)',
                    textShadow: '0 1px 4px rgba(255, 255, 255, 0.9)',
                  }}
                  className="font-bold italic leading-none tracking-tight transition-colors duration-250 ease-out"
                >
                  {displayText}
                </span>
              </div>

              {/* Main pendant transparent PNG body */}
              <img
                src={BODY_SRC}
                alt=""
                decoding="sync"
                draggable={false}
                style={{
                  filter: 'drop-shadow(0 14px 26px rgba(32, 60, 96, 0.28))',
                }}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
              />

              {/* Left gem: -10s (stationary PNG + delicate star sparkles) */}
              <button
                type="button"
                onClick={handleLeftGem}
                aria-label="减少10秒"
                style={GEM_LEFT_POS}
                className="pointer-events-auto absolute z-20 cursor-pointer outline-none bg-transparent"
              >
                <span aria-hidden="true" className="absolute -inset-2.5 rounded-full" />
                <img
                  src={GEM_LEFT_SRC}
                  alt=""
                  decoding="sync"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <SparkleBurst specs={SIDE_LEFT_SPARKLES} tick={leftTick} />
              </button>

              {/* Right gem: +10s (stationary PNG + delicate star sparkles) */}
              <button
                type="button"
                onClick={handleRightGem}
                aria-label="增加10秒"
                style={GEM_RIGHT_POS}
                className="pointer-events-auto absolute z-20 cursor-pointer outline-none bg-transparent"
              >
                <span aria-hidden="true" className="absolute -inset-2.5 rounded-full" />
                <img
                  src={GEM_RIGHT_SRC}
                  alt=""
                  decoding="sync"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <SparkleBurst specs={SIDE_RIGHT_SPARKLES} tick={rightTick} />
              </button>

              {/* Bottom pendant gem: complete rest (stationary PNG + delicate star sparkles) */}
              <button
                type="button"
                onClick={handleBottomGem}
                aria-label="完成"
                style={GEM_BOTTOM_POS}
                className="pointer-events-auto absolute z-20 cursor-pointer outline-none bg-transparent"
              >
                <span aria-hidden="true" className="absolute -inset-1.5 rounded-full" />
                <img
                  src={GEM_BOTTOM_SRC}
                  alt=""
                  decoding="sync"
                  draggable={false}
                  className="w-full h-full object-contain pointer-events-none"
                />
                <SparkleBurst specs={BOTTOM_SPARKLES} tick={bottomTick} />
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
