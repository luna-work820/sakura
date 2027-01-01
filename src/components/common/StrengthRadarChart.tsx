import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StrengthBenchmark, StrengthMetricUnit, StrengthProgressEntry } from '../../types';
import { playSfx } from '../../utils/soundFx';
import {
  SAKURA_INNER_PETALS,
  SAKURA_OUTER_PETALS,
  SAKURA_PETAL_ANGLES,
  SAKURA_STAMEN_PATHS,
} from './SakuraPaths';

export function formatStrengthUnitLabel(unit?: StrengthMetricUnit): string {
  if (unit === 'sec') return '秒';
  if (unit === 'min') return '分';
  return 'kg';
}

export interface StrengthRadarPoint {
  key: string;
  subject: string;
  fullName: string;
  unit: StrengthMetricUnit;
  currentKg: number;
  targetKg: number;
  score: number;
  angleDeg: number;
  outerPetalPath: string;
  innerPetalPath: string;
  labelColor: string;
}

interface StrengthRadarChartProps {
  strengthProgress?: StrengthProgressEntry[];
  strengthBenchmarks?: StrengthBenchmark[];
  heightClass?: string;
  compact?: boolean;
  bodyWeightKg?: number;
  textTone?: 'dark' | 'light';
}

// Coordinate system of the shared EmojiOne sakura SVG (viewBox 0 0 64 64)
const CX = 32;
const CY = 32;
const MAX_R = 30;

const PETALS = SAKURA_OUTER_PETALS.map((outer, idx) => ({
  outer,
  inner: SAKURA_INNER_PETALS[idx],
  angleDeg: SAKURA_PETAL_ANGLES[idx],
}));
const STAMEN_PATHS = SAKURA_STAMEN_PATHS;

const DEFAULT_FIVE_LIFTS: Array<{
  key: string;
  label: string;
  fullName: string;
  previousKg: number;
  currentKg: number;
  targetKg: number;
  labelColor: string;
}> = [
  { key: 'squat', label: '深蹲', fullName: '深蹲', previousKg: 0, currentKg: 0, targetKg: 0, labelColor: '#9A5B6B' },
  { key: 'bench', label: '卧推', fullName: '卧推', previousKg: 0, currentKg: 0, targetKg: 0, labelColor: '#8C6253' },
  { key: 'deadlift', label: '硬拉', fullName: '硬拉', previousKg: 0, currentKg: 0, targetKg: 0, labelColor: '#967264' },
  { key: 'clean', label: '高翻', fullName: '高翻', previousKg: 0, currentKg: 0, targetKg: 0, labelColor: '#7E5C4E' },
  { key: 'landmine', label: '地雷管', fullName: '地雷管', previousKg: 0, currentKg: 0, targetKg: 0, labelColor: '#A05C72' },
];

function parseNumericKg(val?: string, fallback = 0): number {
  if (!val) return fallback;
  const m = val.match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : fallback;
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function polarToCartesian(r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [CX + r * Math.cos(rad), CY + r * Math.sin(rad)];
}

export const StrengthRadarChart: React.FC<StrengthRadarChartProps> = ({
  strengthProgress,
  heightClass = 'h-56',
  compact = false,
  textTone = 'dark',
}) => {
  const data: StrengthRadarPoint[] = useMemo(() => {
    return DEFAULT_FIVE_LIFTS.map((fallback, i) => {
      const petal = PETALS[i];
      const matched =
        strengthProgress?.[i] ||
        strengthProgress?.find((p) => p.exercise === fallback.fullName);

      const unit: StrengthMetricUnit =
        matched?.unit === 'sec' || matched?.unit === 'min' ? matched.unit : 'kg';

      const currentKg =
        typeof matched?.currentKg === 'number'
          ? matched.currentKg
          : parseNumericKg(matched?.val2, fallback.currentKg);
      const targetKg =
        typeof matched?.targetKg === 'number'
          ? matched.targetKg
          : fallback.targetKg;

      const rawRatio =
        targetKg > 0
          ? matched?.invertProgress
            ? currentKg > 0
              ? targetKg / currentKg
              : 0
            : currentKg / targetKg
          : 0;

      const score = Math.max(18, Math.min(104, Math.round(rawRatio * 100)));

      return {
        key: `${fallback.key}_${i}`,
        subject: matched?.exercise?.trim() || fallback.label,
        fullName: matched?.exercise?.trim() || fallback.fullName,
        unit,
        currentKg,
        targetKg,
        score,
        angleDeg: petal.angleDeg,
        outerPetalPath: petal.outer,
        innerPetalPath: petal.inner,
        labelColor: fallback.labelColor,
      };
    });
  }, [strengthProgress]);

  const [progress, setProgress] = useState(0);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const animRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setProgress(1);
      return undefined;
    }

    const duration = 900;
    const startDelay = 60;
    let startTime = 0;

    const timer = window.setTimeout(() => {
      const step = (now: number) => {
        if (!startTime) startTime = now;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / duration);
        setProgress(easeOutCubic(t));
        if (t < 1) {
          animRef.current = requestAnimationFrame(step);
        }
      };
      animRef.current = requestAnimationFrame(step);
    }, startDelay);

    return () => {
      window.clearTimeout(timer);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [data]);

  const activePoint = activeKey ? data.find((d) => d.key === activeKey) || null : null;
  const isLightText = textTone === 'light';
  const rings = [25, 50, 75, 100];

  return (
    <div
      className={`${heightClass} w-full relative flex items-center justify-center`}
      onMouseLeave={() => setActiveKey(null)}
    >
      <svg
        viewBox="-22 -17 108 98"
        className="w-full h-full overflow-visible"
        role="img"
        aria-label="樱花五维力量雷达图"
      >
        {/* 同心雷达刻度环与五维轴线 */}
        <g aria-hidden="true">
          {rings.map((level) => (
            <circle
              key={level}
              cx={CX}
              cy={CY}
              r={(MAX_R * level) / 100}
              fill="none"
              stroke={isLightText ? '#FFFFFF' : '#ee7c8f'}
              strokeOpacity={isLightText ? (level === 100 ? 0.44 : 0.24) : level === 100 ? 0.34 : 0.2}
              strokeWidth={level === 100 ? 0.42 : 0.3}
              strokeDasharray={level === 100 ? '1.4 1.4' : '1 1.4'}
            />
          ))}

          {data.map((d) => {
            const [x2, y2] = polarToCartesian(MAX_R + 1.5, d.angleDeg);
            return (
              <line
                key={`axis_${d.key}`}
                x1={CX}
                y1={CY}
                x2={x2}
                y2={y2}
                stroke={isLightText ? '#FFFFFF' : '#ee7c8f'}
                strokeOpacity={isLightText ? 0.32 : 0.26}
                strokeWidth={0.3}
              />
            );
          })}
        </g>

        {/* 外圈目标重量基准虚线花瓣 */}
        <g aria-hidden="true">
          {data.map((d) => (
            <path
              key={`full_${d.key}`}
              d={d.outerPetalPath}
              fill={isLightText ? 'rgba(255, 240, 245, 0.09)' : 'rgba(248, 196, 218, 0.14)'}
              stroke={isLightText ? '#FFFFFF' : '#F49FC2'}
              strokeWidth={0.48}
              strokeOpacity={isLightText ? 0.58 : 0.52}
              strokeDasharray="1.4 1.2"
              strokeLinejoin="round"
            />
          ))}
        </g>

        {/* 经典双色樱花花瓣（外瓣粉樱 + 内瓣浅柔粉晕 + 灵动缩放） */}
        <g>
          {data.map((d) => {
            const baseScale = Math.max(0.22, (d.score / 100) * progress);
            const isActive = activeKey === d.key;
            const currentScale = isActive ? Math.min(1.08, baseScale * 1.06) : baseScale;

            return (
              <g
                key={`petal_${d.key}`}
                className="cursor-pointer transition-opacity duration-200"
                style={{ opacity: activeKey && !isActive ? 0.72 : 1 }}
                onMouseEnter={() => setActiveKey(d.key)}
                onClick={(e) => {
                  e.stopPropagation();
                  playSfx('sakura_bloom');
                  setActiveKey((prev) => (prev === d.key ? null : d.key));
                }}
              >
                <g
                  style={{
                    transition: 'transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1)',
                  }}
                  transform={`translate(${CX} ${CY}) scale(${currentScale.toFixed(4)}) translate(${-CX} ${-CY})`}
                >
                  <path
                    d={d.outerPetalPath}
                    fill={isLightText ? '#F8A9C8' : '#F69EC2'}
                    fillOpacity={isActive ? 0.94 : 0.86}
                    stroke="#FFFFFF"
                    strokeOpacity={0.62}
                    strokeWidth={0.38}
                    strokeLinejoin="round"
                  />
                  <path
                    d={d.innerPetalPath}
                    fill={isLightText ? '#FFEAF2' : '#FDE2EC'}
                    fillOpacity={isActive ? 0.82 : 0.74}
                  />
                </g>
              </g>
            );
          })}
        </g>

        {/* 樱花金色花蕊与柔暖中心 */}
        <g aria-hidden="true" pointerEvents="none" transform={`translate(${CX} ${CY}) scale(0.92) translate(${-CX} ${-CY})`}>
          {STAMEN_PATHS.map((sp, i) => (
            <path
              key={i}
              d={sp}
              fill={i % 3 === 0 ? '#F2A159' : '#FFE3B0'}
              stroke="#FFFFFF"
              strokeWidth={0.18}
              strokeOpacity={0.55}
            />
          ))}
          <ellipse cx={32} cy={32} rx={3.3} ry={3.4} fill="#F2A159" stroke="#FFE9BF" strokeWidth={0.55} />
          <circle cx={31.2} cy={31.2} r={1.0} fill="#FFEED0" opacity={0.85} />
        </g>

        {/* 五维项目名 */}
        <g pointerEvents="none">
          {data.map((d) => {
            const labelR = MAX_R + (compact ? 11 : 10);
            const [lx, ly] = polarToCartesian(labelR, d.angleDeg);
            return (
              <g key={`lbl_${d.key}`} transform={`translate(${lx}, ${ly})`}>
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={isLightText ? '#FFFFFF' : d.labelColor}
                  stroke={isLightText ? 'rgba(92, 24, 54, 0.48)' : undefined}
                  strokeWidth={isLightText ? 1.2 : undefined}
                  style={isLightText ? { paintOrder: 'stroke' } : undefined}
                  fontSize={compact ? 8.8 : 6.8}
                  fontWeight={700}
                >
                  {d.subject}
                </text>
              </g>
            );
          })}
        </g>
      </svg>

      {/* 悬停后显示的磨砂生长数值提示 */}
      {activePoint && (
        <div
          style={
            isLightText
              ? {
                  background:
                    'linear-gradient(150deg, rgba(44, 24, 38, 0.78) 0%, rgba(72, 34, 58, 0.72) 100%)',
                  backdropFilter: 'blur(14px) saturate(165%)',
                  WebkitBackdropFilter: 'blur(14px) saturate(165%)',
                  borderColor: 'rgba(255, 255, 255, 0.55)',
                }
              : {
                  background: 'rgba(255, 252, 253, 0.92)',
                  backdropFilter: 'blur(16px) saturate(160%)',
                  WebkitBackdropFilter: 'blur(16px) saturate(160%)',
                  borderColor: 'rgba(218, 196, 206, 0.85)',
                  boxShadow: '0 6px 18px -8px rgba(84, 28, 56, 0.20)',
                }
          }
          className={`pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 z-30 border-[0.5px] rounded-full px-3 py-1 text-xs whitespace-nowrap lg-dropdown-pop ${
            isLightText ? 'text-white' : 'text-[#7E5C4E]'
          }`}
        >
          <span className="font-bold">{activePoint.fullName}</span>{' '}
          <span className={`font-mono font-bold tabular-nums ${isLightText ? '' : 'text-[#AB1E56]'}`}>
            {activePoint.currentKg} / {activePoint.targetKg} {formatStrengthUnitLabel(activePoint.unit)}
          </span>
        </div>
      )}
    </div>
  );
};

