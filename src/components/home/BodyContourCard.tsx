import React, { useMemo, useState } from 'react';
import Body, { ExtendedBodyPart, Slug } from '@mjcdev/react-body-highlighter';
import { BodyMeasurements, UserProfile } from '../../types';
import { playSfx } from '../../utils/soundFx';

interface BodyContourCardProps {
  userProfile: UserProfile;
  onOpenDetailPage: () => void;
  onOpenPreferences?: () => void;
}

type BodyZoneId = 'upper' | 'core' | 'hip' | 'lower';

interface DetailMetricDef {
  key: keyof BodyMeasurements | 'targetWeightKg' | 'weeklyTargetSessions' | 'legRatio';
  label: string;
  unit: string;
}

const ZONE_META: Record<BodyZoneId, { title: string; metrics: DetailMetricDef[] }> = {
  upper: {
    title: '上肢与肩颈',
    metrics: [
      { key: 'shoulderWidthCm', label: '肩宽', unit: 'cm' },
      { key: 'chest', label: '胸围', unit: '' },
      { key: 'neckCm', label: '颈围', unit: 'cm' },
      { key: 'headCm', label: '头围', unit: 'cm' },
      { key: 'armLengthCm', label: '臂长', unit: 'cm' },
      { key: 'wristCm', label: '腕围', unit: 'cm' },
    ],
  },
  core: {
    title: '躯干与目标',
    metrics: [
      { key: 'waistCm', label: '腰围', unit: 'cm' },
      { key: 'sittingHeightCm', label: '坐高', unit: 'cm' },
      { key: 'targetWeightKg', label: '目标体重', unit: 'kg' },
      { key: 'weeklyTargetSessions', label: '周目标', unit: '次' },
    ],
  },
  hip: {
    title: '臀髋比例',
    metrics: [
      { key: 'hipCm', label: '臀围', unit: 'cm' },
      { key: 'crotchHeightCm', label: '会阴高', unit: 'cm' },
    ],
  },
  lower: {
    title: '下肢围度',
    metrics: [
      { key: 'thighTopCm', label: '大腿上围', unit: 'cm' },
      { key: 'thighMidCm', label: '大腿中围', unit: 'cm' },
      { key: 'calfMaxCm', label: '小腿围', unit: 'cm' },
      { key: 'ankleCm', label: '踝围', unit: 'cm' },
      { key: 'legRatio', label: '腿身比', unit: '%' },
    ],
  },
};

const SLUG_TO_ZONE: Partial<Record<Slug, BodyZoneId>> = {
  neck: 'upper',
  trapezius: 'upper',
  deltoids: 'upper',
  chest: 'upper',
  biceps: 'upper',
  triceps: 'upper',
  forearm: 'upper',
  hands: 'upper',
  'upper-back': 'upper',
  abs: 'core',
  obliques: 'core',
  'lower-back': 'core',
  gluteal: 'hip',
  adductors: 'hip',
  quadriceps: 'lower',
  hamstring: 'lower',
  knees: 'lower',
  tibialis: 'lower',
  calves: 'lower',
  ankles: 'lower',
  feet: 'lower',
};

const ALL_BODY_SLUGS = Object.keys(SLUG_TO_ZONE) as Slug[];

// Index 0 = base light mauve body, Index 1 = active zone highlight (#E5484D), Index 2 = hair, Index 3 = head
const BODY_COLORS = ['#F1E7EB', '#EC7BA5', '#D6B7C6', '#F8EEF2'];

export const BodyContourCard: React.FC<BodyContourCardProps> = ({
  userProfile,
  onOpenDetailPage,
  onOpenPreferences,
}) => {
  const m = userProfile.bodyMeasurements;
  const [hoveredZone, setHoveredZone] = useState<BodyZoneId | null>(null);
  const [pinnedZone, setPinnedZone] = useState<BodyZoneId | null>(null);

  const activeZone = hoveredZone ?? pinnedZone;

  const bodyData = useMemo<ExtendedBodyPart[]>(() => {
    const parts: ExtendedBodyPart[] = ALL_BODY_SLUGS.map((slug) => ({
      slug,
      intensity: activeZone && SLUG_TO_ZONE[slug] === activeZone ? 2 : 1,
    }));
    parts.push({ slug: 'hair', intensity: 3 }, { slug: 'head', intensity: 4 });
    return parts;
  }, [activeZone]);

  const computed = useMemo(() => {
    const bmi =
      m.heightCm > 0 ? Math.round((m.weightKg / Math.pow(m.heightCm / 100, 2)) * 10) / 10 : m.bmi;
    const whr = m.hipCm > 0 ? Math.round((m.waistCm / m.hipCm) * 100) / 100 : m.whr;
    const legRatio =
      m.heightCm > 0 && m.crotchHeightCm > 0
        ? Math.round((m.crotchHeightCm / m.heightCm) * 1000) / 10
        : 0;
    return { bmi, whr, legRatio };
  }, [m]);

  const getMetricValue = (key: DetailMetricDef['key']): string | number => {
    if (key === 'targetWeightKg') return userProfile.targetWeightKg;
    if (key === 'weeklyTargetSessions') return userProfile.weeklyTargetSessions;
    if (key === 'legRatio') return computed.legRatio;
    return m[key];
  };

  const primaryItems = [
    { label: '身高', value: String(m.heightCm), unit: 'cm' },
    { label: '体重', value: String(m.weightKg), unit: 'kg' },
    { label: 'BMI', value: computed.bmi.toFixed(1), unit: '' },
    { label: '腰围', value: String(m.waistCm), unit: 'cm' },
    { label: '臀围', value: String(m.hipCm), unit: 'cm' },
    { label: '腰臀比', value: computed.whr.toFixed(2), unit: '' },
  ];

  const handleSvgMouseOver = (e: React.MouseEvent<HTMLDivElement>) => {
    const id = (e.target as HTMLElement | SVGElement | null)?.id as Slug | undefined;
    if (id && SLUG_TO_ZONE[id]) {
      setHoveredZone(SLUG_TO_ZONE[id]!);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label="编辑个人综合数据"
      onClick={() => {
        playSfx('expand');
        onOpenDetailPage();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          playSfx('expand');
          onOpenDetailPage();
        }
      }}
      onMouseLeave={() => setHoveredZone(null)}
      style={{
        background:
          'linear-gradient(150deg, rgba(252, 251, 252, 0.84) 0%, rgba(254, 245, 249, 0.78) 100%)',
        backdropFilter: 'blur(24px) saturate(160%)',
        WebkitBackdropFilter: 'blur(24px) saturate(160%)',
        borderColor: 'rgba(220, 200, 210, 0.85)',
        boxShadow: '0 8px 24px -16px rgba(33, 28, 30, 0.14)',
      }}
      className="lg-spring-btn relative w-full rounded-[20px] border-[0.5px] px-5 py-5 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#D56989]"
    >
      {onOpenPreferences && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            playSfx('tap');
            onOpenPreferences();
          }}
          className="absolute top-3.5 right-4 z-10 text-xs font-medium text-[#AB1E56] hover:opacity-75 cursor-pointer"
        >
          训练偏好
        </button>
      )}
      <div className="grid grid-cols-[96px_1fr] gap-5 items-center pt-1">
        {/* 左侧：与动作库同款女性人体高亮图 */}
        <div
          onClick={(e) => e.stopPropagation()}
          onMouseOver={handleSvgMouseOver}
          onMouseLeave={() => setHoveredZone(null)}
          className="relative flex items-center justify-center select-none"
        >
          <Body
            data={bodyData}
            gender="female"
            side="front"
            scale={0.44}
            colors={BODY_COLORS}
            border="#B39689"
            onBodyPartClick={(part) => {
              const zone = part.slug ? SLUG_TO_ZONE[part.slug] : undefined;
              if (zone) {
                playSfx('tap');
                setPinnedZone((prev) => (prev === zone ? null : zone));
              }
            }}
          />
        </div>

        {/* 右侧：核心大数字与留白排列 */}
        <div className="grid grid-cols-2 gap-x-5 gap-y-4">
          {primaryItems.map((item) => (
            <div key={item.label} className="space-y-1.5">
              <div className="text-xs text-[#9B7B6D] leading-none">{item.label}</div>
              <div className="flex items-baseline gap-1 leading-none">
                <span className="text-xl font-bold text-[#7E5C4E] tabular-nums">
                  {item.value}
                </span>
                {item.unit && (
                  <span className="text-xs text-[#9B7B6D]">{item.unit}</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 悬停或点击人体部位时显示当前围度详情 */}
      {activeZone && (
        <div
          onClick={(e) => e.stopPropagation()}
          className="mt-5 pt-1 space-y-2.5 lg-dropdown-pop"
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#AB1E56]">{ZONE_META[activeZone].title}</span>
            <button
              type="button"
              onClick={() => {
                playSfx('expand');
                onOpenDetailPage();
              }}
              className="text-xs text-[#9B7B6D] hover:text-[#AB1E56] cursor-pointer"
            >
              编辑全部
            </button>
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-1.5">
            {ZONE_META[activeZone].metrics.map((metric) => {
              const val = getMetricValue(metric.key);
              return (
                <div key={metric.key} className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="text-[#9B7B6D]">{metric.label}</span>
                  <span className="font-mono font-bold text-[#7E5C4E] tabular-nums">
                    {val}
                    {metric.unit ? ` ${metric.unit}` : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
