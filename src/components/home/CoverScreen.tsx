import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MorphSlider } from './MorphSlider';
import { GlassCard } from '../common/GlassCard';
import { StrengthRadarChart } from '../common/StrengthRadarChart';
import { StrengthGrowthModal } from '../common/StrengthGrowthModal';
import { StrengthProgressEntry, UserProfile, WorkoutLog } from '../../types';
import { AMBIENT_BG_SLIDES } from '../../data/backgroundSlides';
import { playSfx } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/storage';

const WEEK_LABELS = ['一', '二', '三', '四', '五', '六', '日'] as const;

const NOTO_SAKURA_OUTLINE_PATH =
  'M61.41 14.58s1.8-8.73 3.72-9.24c1.93-.51 10.34 1.31 14.47 3.5c5.77 3.05 9.33 8.14 10.18 14.34c.9 6.64-1.67 12.2-1.67 12.2s6.03-3.59 13.22-2.95c7.19.64 12.58 4.11 14.64 6.68c2.05 2.57 4.88 5.39 4.49 6.68c-.39 1.28-7.83 5.91-7.45 7.06c.39 1.16 9.12.51 10.01 2.05c.9 1.54 2.7 11.43-3.85 18.49c-6.55 7.06-12.97 8.09-12.97 8.09s6.48 6.09 6.82 14.41c.28 6.81-1.55 10.88-5.27 12.3c-3.72 1.41-10.66-3.08-10.66-3.08s6.03 10.78 3.34 12.45c-2.7 1.67-4.03-1.31-5.14-1.03c-.91.23.64 2.44-1.41 4.37c-2.05 1.93-10.91 3.21-18.74-1.03s-10.27-10.91-10.27-10.91s-2.11 8.1-11.74 12.21s-16.64-.92-17.92-1.69s-.77-6.93-.51-7.96c.26-1.03 1.41-3.47.64-3.98s-3.34 3.08-5.14 4.24s-4.11 2.44-6.42.51c-2.31-1.93-7.83-8.35-6.42-16.95c1.41-8.6 6.29-13.48 6.29-13.48s-10.27-.9-15.28-9.63s-4.35-17.46-3.45-18.62s8.6-1.28 8.6-1.28s-7.32-4.24-6.55-7.57c.77-3.34 4.49-.77 5.52-1.8c1.03-1.03-2.62-4.93.26-6.97c2.16-1.53 5.96-4.38 13.22-4.97c7.65-.63 12.97 3.21 12.97 3.21s-3.27-5.53-1.92-11.81c1.07-4.97 4.75-9.24 8.21-11.68s8.09-4.37 10.14-4.37s6.04 8.21 6.04 8.21z';

const SakuraBadgeIcon: React.FC<{ state: 'done' | 'today' | 'empty'; label: string }> = ({
  state,
  label,
}) => {
  if (state === 'done') {
    return (
      <svg
        viewBox="0 0 128 128"
        className="w-7 h-7 lg-sakura-float"
        aria-label={`${label}已打卡`}
        style={{ filter: 'drop-shadow(0 1.5px 3px rgba(232, 128, 174, 0.42))' }}
      >
        <path d={NOTO_SAKURA_OUTLINE_PATH} fill="#f8c4da" />
        <path d="M79.68 46.37c1.38 1.59 4.29-.58 6.2-3.82c1.46-2.47 3.13-6.69 2.54-7.21c-.59-.52-5.14 3.02-6.68 4.77c-1.53 1.76-3.15 5-2.06 6.26z" fill="#f49fc2" />
        <path d="M87.42 77.33c-.37 2.36 5.51 4.03 8.64 4.4c2.97.35 10.13.75 10.15-.26c.03-1.01-5.65-4.94-10.15-5.89c-3.95-.83-8.32-.26-8.64 1.75z" fill="#f49fc2" />
        <path d="M65.26 92.39c-2.01-.12-2.76 4.56-2.39 8.16s1.14 8.3 2 8.39c.86.09 2.35-5.11 2.72-9.98c.23-3.06-.53-6.46-2.33-6.57z" fill="#f49fc2" />
        <path d="M23.66 81.86c.14.67 7.08.67 10.79-.39c3.71-1.06 6.04-3.23 5.62-4.82c-.42-1.59-5.08-1.14-7.69-.16c-3.39 1.27-8.85 4.71-8.72 5.37z" fill="#f49fc2" />
        <path d="M39.33 34.6c-.79.58 1.75 5.41 3.45 7.48c1.7 2.07 4.35 4.35 5.67 3.76c1.33-.58.11-4.77-2.81-7.58c-1.41-1.36-5.51-4.24-6.31-3.66z" fill="#f49fc2" />
        <path d="M78.4 45.99c-1.82-.94-7.53 6.76-14.19 6.49s-13.52-7.33-14.73-6.25s3.65 8.88 1.11 16.5c-2.32 6.97-10.46 11.61-9.58 13.33c.82 1.61 8.71-1.73 15.27 1.58c7.65 3.87 6.19 13.75 8.88 13.82c2.69.07 1.5-8.62 8.14-12.81c6.39-4.04 13.21-.9 13.79-2.96c.67-2.42-8-5.41-9.81-13.68c-2.11-9.55 3.01-15.05 1.12-16.02z" fill="#d7b2c9" />
        <path d="M59.73 58.83c-1.37.46-4.92 8.59-4.36 9.59c.56 1 7.85 7.29 9.78 7.29c1.93 0 8.28-6.1 8.34-7.04c.06-.93-3.11-9.22-4.17-9.84c-1.06-.62-8.28-.44-9.59 0z" fill="#f2a159" />
        <path d="M68.8 54.08c-1.57 1.46-1.72 4.26.18 5.83c2.03 1.67 4.79 1.04 5.96-.59c1.03-1.42 1.13-3.61-.59-5.15c-1.06-.95-3.56-1.94-5.55-.09z" fill="#fdd0b1" />
        <path d="M71.28 69.71c-.27 2.62 1.94 4.61 4.15 4.56c2.89-.06 3.96-2.47 3.93-4.11c-.05-2.21-1.58-4.11-4.02-4.02s-3.83 1.36-4.06 3.57z" fill="#fdd0b1" />
        <path d="M65.05 74.4c-1.94.05-3.97 1.35-3.93 4.2c.04 2.62 2.08 3.79 4.11 3.79c2.03 0 3.7-1.45 3.7-3.93c0-2.48-1.8-4.11-3.88-4.06z" fill="#fdd0b1" />
        <path d="M52.68 65.96c-2.89 0-4.11 1.99-4.11 4.25s1.67 3.9 4.34 3.79c2.3-.09 3.73-2.04 3.52-4.2c-.23-2.35-1.31-3.84-3.75-3.84z" fill="#fdd0b1" />
        <path d="M54.66 53.54c-1.66 1.61-1.72 4.38.05 5.83c1.38 1.14 3.84 1.54 5.46-.14c1.63-1.67 1.35-4.06-.09-5.46c-1.44-1.41-3.79-1.81-5.42-.23z" fill="#fdd0b1" />
      </svg>
    );
  }

  if (state === 'today') {
    return (
      <svg
        viewBox="0 0 128 128"
        className="w-7 h-7"
        aria-label={`${label}今日`}
        style={{ filter: 'drop-shadow(0 1.5px 3px rgba(84, 178, 242, 0.42))' }}
      >
        <path d={NOTO_SAKURA_OUTLINE_PATH} fill="#b8e2fc" />
        <path d="M79.68 46.37c1.38 1.59 4.29-.58 6.2-3.82c1.46-2.47 3.13-6.69 2.54-7.21c-.59-.52-5.14 3.02-6.68 4.77c-1.53 1.76-3.15 5-2.06 6.26z" fill="#6fbbf2" />
        <path d="M87.42 77.33c-.37 2.36 5.51 4.03 8.64 4.4c2.97.35 10.13.75 10.15-.26c.03-1.01-5.65-4.94-10.15-5.89c-3.95-.83-8.32-.26-8.64 1.75z" fill="#6fbbf2" />
        <path d="M65.26 92.39c-2.01-.12-2.76 4.56-2.39 8.16s1.14 8.3 2 8.39c.86.09 2.35-5.11 2.72-9.98c.23-3.06-.53-6.46-2.33-6.57z" fill="#6fbbf2" />
        <path d="M23.66 81.86c.14.67 7.08.67 10.79-.39c3.71-1.06 6.04-3.23 5.62-4.82c-.42-1.59-5.08-1.14-7.69-.16c-3.39 1.27-8.85 4.71-8.72 5.37z" fill="#6fbbf2" />
        <path d="M39.33 34.6c-.79.58 1.75 5.41 3.45 7.48c1.7 2.07 4.35 4.35 5.67 3.76c1.33-.58.11-4.77-2.81-7.58c-1.41-1.36-5.51-4.24-6.31-3.66z" fill="#6fbbf2" />
        <path d="M78.4 45.99c-1.82-.94-7.53 6.76-14.19 6.49s-13.52-7.33-14.73-6.25s3.65 8.88 1.11 16.5c-2.32 6.97-10.46 11.61-9.58 13.33c.82 1.61 8.71-1.73 15.27 1.58c7.65 3.87 6.19 13.75 8.88 13.82c2.69.07 1.5-8.62 8.14-12.81c6.39-4.04 13.21-.9 13.79-2.96c.67-2.42-8-5.41-9.81-13.68c-2.11-9.55 3.01-15.05 1.12-16.02z" fill="#8ec6eb" />
        <path d="M59.73 58.83c-1.37.46-4.92 8.59-4.36 9.59c.56 1 7.85 7.29 9.78 7.29c1.93 0 8.28-6.1 8.34-7.04c.06-.93-3.11-9.22-4.17-9.84c-1.06-.62-8.28-.44-9.59 0z" fill="#f2a159" />
        <path d="M68.8 54.08c-1.57 1.46-1.72 4.26.18 5.83c2.03 1.67 4.79 1.04 5.96-.59c1.03-1.42 1.13-3.61-.59-5.15c-1.06-.95-3.56-1.94-5.55-.09z" fill="#fdd0b1" />
        <path d="M71.28 69.71c-.27 2.62 1.94 4.61 4.15 4.56c2.89-.06 3.96-2.47 3.93-4.11c-.05-2.21-1.58-4.11-4.02-4.02s-3.83 1.36-4.06 3.57z" fill="#fdd0b1" />
        <path d="M65.05 74.4c-1.94.05-3.97 1.35-3.93 4.2c.04 2.62 2.08 3.79 4.11 3.79c2.03 0 3.7-1.45 3.7-3.93c0-2.48-1.8-4.11-3.88-4.06z" fill="#fdd0b1" />
        <path d="M52.68 65.96c-2.89 0-4.11 1.99-4.11 4.25s1.67 3.9 4.34 3.79c2.3-.09 3.73-2.04 3.52-4.2c-.23-2.35-1.31-3.84-3.75-3.84z" fill="#fdd0b1" />
        <path d="M54.66 53.54c-1.66 1.61-1.72 4.38.05 5.83c1.38 1.14 3.84 1.54 5.46-.14c1.63-1.67 1.35-4.06-.09-5.46c-1.44-1.41-3.79-1.81-5.42-.23z" fill="#fdd0b1" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 128 128" className="w-7 h-7" aria-label={`${label}未打卡`}>
      <path
        d={NOTO_SAKURA_OUTLINE_PATH}
        fill="rgba(255, 255, 255, 0.72)"
        stroke="#CF91A8"
        strokeWidth={4.5}
        strokeDasharray="10 8"
        strokeLinejoin="round"
      />
    </svg>
  );
};

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** 0 = Monday ... 6 = Sunday */
function getMondayIndex(date: Date): number {
  return (date.getDay() + 6) % 7;
}

function getMondayOfWeek(date: Date): Date {
  const copy = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  copy.setDate(copy.getDate() - getMondayIndex(copy));
  return copy;
}

function getWeekOfMonth(date: Date): number {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const firstWeekdayMon0 = getMondayIndex(firstDay);
  return Math.ceil((date.getDate() + firstWeekdayMon0) / 7);
}

/** Build smooth Catmull-Rom-like cubic bezier SVG path */
function buildSmoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
}

interface CoverScreenProps {
  userProfile: UserProfile;
  workoutLogs: WorkoutLog[];
  onUpdateProfile?: (profile: UserProfile) => void;
  onEnterView: (view: 'calendar' | 'overview' | 'deck' | 'library') => void;
}

export const CoverScreen: React.FC<CoverScreenProps> = ({
  userProfile,
  workoutLogs,
  onUpdateProfile,
  onEnterView,
}) => {
  const startRef = useRef<{ x: number; y: number; active: boolean } | null>(null);
  const didDragRef = useRef(false);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [exitDirection, setExitDirection] = useState<'left' | 'right' | null>(null);
  const [isStrengthModalOpen, setIsStrengthModalOpen] = useState(false);
  const [volumeCardMode, setVolumeCardMode] = useState<'trend' | 'week'>('trend');

  // Frosted blush-ivory glass with high legibility (Radix Mauve/Crimson light scale)
  const frostedGlassStyle: React.CSSProperties = {
    background:
      'linear-gradient(150deg, rgba(252, 251, 252, 0.80) 0%, rgba(254, 245, 249, 0.72) 55%, rgba(252, 250, 252, 0.78) 100%)',
    backdropFilter: 'blur(24px) saturate(160%)',
    WebkitBackdropFilter: 'blur(24px) saturate(160%)',
    borderColor: 'rgba(255, 255, 255, 0.88)',
    boxShadow:
      'inset 0 0.5px 1.5px rgba(255, 255, 255, 0.92), 0 8px 24px -10px rgba(84, 28, 56, 0.16)',
  };

  // Images decode lazily on demand when opening TarotDeckPage or CalendarPage to minimize memory usage

  const dashboardStats = useMemo(() => {
    const today = new Date();
    const todayStr = formatLocalDate(today);
    const currentYear = today.getFullYear();
    const currentMonth = today.getMonth() + 1;
    const currentWeekOfMonth = getWeekOfMonth(today);
    const todayMonday = getMondayOfWeek(today);
    const todayMonIdx = getMondayIndex(today);
    const monthPrefix = `${currentYear}-${String(currentMonth).padStart(2, '0')}`;

    const dailyMap = new Map<
      string,
      {
        date: string;
        volumeKg: number;
        loadAu: number;
        durationMinutes: number;
        count: number;
      }
    >();
    workoutLogs.forEach((log) => {
      const logLoad = Math.round(Math.max(1, log.durationMinutes || 0) * Math.max(1, log.rpe || 6));
      const existing = dailyMap.get(log.date);
      if (existing) {
        existing.volumeKg += log.totalVolumeKg || 0;
        existing.loadAu += logLoad;
        existing.durationMinutes += log.durationMinutes || 0;
        existing.count += 1;
      } else {
        dailyMap.set(log.date, {
          date: log.date,
          volumeKg: log.totalVolumeKg || 0,
          loadAu: logLoad,
          durationMinutes: log.durationMinutes || 0,
          count: 1,
        });
      }
    });

    const currentMonthLogsCount = new Set(
      workoutLogs.filter((l) => l.date.startsWith(monthPrefix)).map((l) => l.date)
    ).size;

    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(
        todayMonday.getFullYear(),
        todayMonday.getMonth(),
        todayMonday.getDate() + i
      );
      const dateStr = formatLocalDate(d);
      const dayRecord = dailyMap.get(dateStr);
      const logged = Boolean(dayRecord);
      const isToday = i === todayMonIdx;
      const state: 'done' | 'today' | 'empty' = logged
        ? 'done'
        : isToday
        ? 'today'
        : 'empty';
      return {
        label: WEEK_LABELS[i],
        dateStr,
        state,
        isToday,
        logged,
        volumeKg: dayRecord?.volumeKg || 0,
        loadAu: dayRecord?.loadAu || 0,
        durationMinutes: dayRecord?.durationMinutes || 0,
      };
    });

    const weeklyLoadAu = weekDays.reduce((acc, d) => acc + d.loadAu, 0);
    const weeklyDurationMin = weekDays.reduce((acc, d) => acc + d.durationMinutes, 0);
    const weeklyCheckedDays = weekDays.filter((d) => d.logged).length;
    const weeklyMaxDayLoad = Math.max(...weekDays.map((d) => d.loadAu), 1);

    const chartW = 148;
    const chartH = 54;
    const padX = 8;
    const padRight = 22;
    const padTop = 17;
    const padBottom = 10;
    const innerW = chartW - padX - padRight;
    const innerH = chartH - padTop - padBottom;

    // 7-day weekly sRPE load trend (Mon -> Sun)
    const maxLoad = Math.max(...weekDays.map((d) => d.loadAu), 240);
    const minLoad = 0;
    const span = Math.max(120, maxLoad - minLoad);

    const points = weekDays.map((item, idx) => {
      const x = padX + (idx / 6) * innerW;
      const norm = (item.loadAu - minLoad) / span;
      const y = padTop + (1 - norm) * innerH;
      return { x, y, val: item.loadAu, date: item.dateStr };
    });

    const linePath = buildSmoothPath(points);
    const lastPt = points[todayMonIdx] || points[points.length - 1] || null;
    const firstPt = points[0] || null;
    const areaPath =
      linePath && firstPt && points[points.length - 1]
        ? `${linePath} L ${points[points.length - 1].x.toFixed(2)} ${chartH} L ${firstPt.x.toFixed(2)} ${chartH} Z`
        : '';

    return {
      monthWeekTitle: `${currentMonth}月 第${currentWeekOfMonth}周`,
      monthBadgeLabel: `${currentMonth}月已练 ${currentMonthLogsCount} 次`,
      weekDays,
      weeklySummary: {
        checkedDays: weeklyCheckedDays,
        targetDays: userProfile.weeklyTargetSessions || 5,
        totalLoadAu: weeklyLoadAu,
        totalDurationMin: weeklyDurationMin,
        maxDayLoad: weeklyMaxDayLoad,
      },
      sparkline: {
        chartW,
        chartH,
        linePath,
        areaPath,
        lastPt,
        weeklyLoadAu,
        todayShortDate: todayStr.slice(5),
        totalCount: workoutLogs.length,
      },
    };
  }, [workoutLogs, userProfile.weeklyTargetSessions]);

  const navigate = (target: 'calendar' | 'overview' | 'deck' | 'library') => {
    if (exitDirection) return;
    playSfx(target === 'deck' ? 'pop' : 'swipe');
    triggerHaptic('light');
    if (target === 'deck' || target === 'library') {
      onEnterView(target);
      return;
    }
    setExitDirection(target === 'calendar' ? 'left' : 'right');
    setDragOffsetX(0);
    window.setTimeout(() => {
      onEnterView(target);
    }, 150);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (exitDirection || isStrengthModalOpen) return;
    const el = e.target as HTMLElement;
    if (el.closest('button, input, textarea, [role="dialog"]')) return;
    didDragRef.current = false;
    startRef.current = { x: e.clientX, y: e.clientY, active: true };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported pointer capture
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current?.active || exitDirection) return;
    const dx = e.clientX - startRef.current.x;
    const dy = e.clientY - startRef.current.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) {
      didDragRef.current = true;
    }
    if (Math.abs(dy) > Math.abs(dx) * 1.4 && Math.abs(dx) < 12) {
      startRef.current = null;
      setDragOffsetX(0);
      return;
    }
    setDragOffsetX(Math.max(-120, Math.min(120, dx * 0.45)));
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!startRef.current?.active || exitDirection) {
      setDragOffsetX(0);
      return;
    }
    const dx = e.clientX - startRef.current.x;
    startRef.current = null;

    const threshold = 48;
    if (dx <= -threshold) {
      navigate('calendar');
    } else if (dx >= threshold) {
      navigate('overview');
    } else {
      setDragOffsetX(0);
    }
  };

  const handleSaveStrengthProgress = (nextProgress: StrengthProgressEntry[]) => {
    if (!onUpdateProfile) return;
    onUpdateProfile({
      ...userProfile,
      strengthProgress: nextProgress,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      navigate('calendar');
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      navigate('overview');
    }
  };

  const exitTransform =
    exitDirection === 'left'
      ? 'translate3d(-16%, 0, 0) scale(1.03)'
      : exitDirection === 'right'
      ? 'translate3d(16%, 0, 0) scale(1.03)'
      : `translate3d(${dragOffsetX}px, 0, 0) scale(${dragOffsetX !== 0 ? 1.03 : 1})`;

  return (
    <div
      role="region"
      aria-label="首页"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="fixed inset-0 w-screen h-[100dvh] overflow-hidden select-none touch-pan-y outline-none bg-[#f6eef4]"
    >
      {/* Full-bleed WebGL MorphSlider background — clean upper area with no bubbles */}
      <div
        className="w-full h-full will-change-transform"
        style={{
          transform: exitTransform,
          opacity: exitDirection ? 0 : 1,
          transition:
            dragOffsetX === 0
              ? 'transform 250ms ease-out, opacity 220ms ease-out'
              : 'none',
        }}
      >
        <MorphSlider
          items={AMBIENT_BG_SLIDES}
          transition="melt"
          duration={1.3}
          intensity={0.5}
          scale={2.4}
          aberration={0.28}
          drift={0.32}
          autoplay={true}
          autoplayDelay={5}
          pauseOnHover={false}
          loop={true}
          radius={0}
          overlayOpacity={0}
          backgroundColor="#f6eef4"
          showCaptions={false}
          showControls={false}
          showIndicators={false}
          interactiveDrag={false}
        />
      </div>

      {/* Lower crystal-clear glass Bento cluster seated above persistent GlassTabBar */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 mx-auto max-w-md px-4 pb-[max(4.75rem,calc(env(safe-area-inset-bottom)+3.875rem))] space-y-3.5 lg-bounce-enter"
        style={{
          opacity: exitDirection ? 0 : 1,
          transform: `translate3d(${dragOffsetX * 0.45}px, 0, 0)`,
          transition:
            dragOffsetX === 0
              ? 'transform 280ms cubic-bezier(0.34, 1.56, 0.64, 1), opacity 200ms ease-out'
              : 'none',
        }}
      >
        {/* Top wide card: 当前月/周 + 月度打卡数 + 樱花打卡排 */}
        <GlassCard
          surface="frosted"
          adaptive={false}
          style={frostedGlassStyle}
          className="pointer-events-auto rounded-[24px] px-5 py-4 border-[0.5px]"
        >
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-bold text-[#7E5C4E] tracking-tight tabular-nums">
              {dashboardStats.monthWeekTitle}
            </h2>
            <span className="text-sm font-bold text-[#AB1E56] tabular-nums">
              {dashboardStats.monthBadgeLabel}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-1 pt-4">
            {dashboardStats.weekDays.map((day) => (
              <div
                key={day.dateStr}
                className="flex flex-col items-center gap-2"
              >
                <span
                  className={`text-xs font-medium ${
                    day.isToday ? 'text-[#AB1E56] font-bold' : 'text-[#9B7B6D]'
                  }`}
                >
                  {day.label}
                </span>
                <SakuraBadgeIcon state={day.state} label={day.label} />
              </div>
            ))}
          </div>
        </GlassCard>

        {/* Bottom 2-column Bento row: 樱花雷达图 + 容量趋势/一周概览 */}
        <div className="grid grid-cols-2 gap-3 pointer-events-auto">
          <GlassCard
            surface="frosted"
            adaptive={false}
            style={frostedGlassStyle}
            role="button"
            tabIndex={0}
            aria-label="编辑五维力量生长"
            onClick={() => {
              if (didDragRef.current) return;
              playSfx('sakura_bloom');
              triggerHaptic('light');
              setIsStrengthModalOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                playSfx('sakura_bloom');
                setIsStrengthModalOpen(true);
              }
            }}
            className="lg-spring-btn rounded-[22px] p-1.5 h-[148px] border-[0.5px] flex items-center justify-center cursor-pointer"
          >
            <StrengthRadarChart
              strengthProgress={userProfile.strengthProgress}
              strengthBenchmarks={userProfile.strengthBenchmarks}
              bodyWeightKg={userProfile.bodyMeasurements.weightKg}
              heightClass="h-[136px]"
              compact={true}
              textTone="dark"
            />
          </GlassCard>

          <GlassCard
            surface="frosted"
            adaptive={false}
            style={frostedGlassStyle}
            role="button"
            tabIndex={0}
            aria-label={volumeCardMode === 'trend' ? '查看本周情况' : '返回本周负荷'}
            onClick={() => {
              if (didDragRef.current) return;
              playSfx('pop');
              triggerHaptic('light');
              setVolumeCardMode((prev) => (prev === 'trend' ? 'week' : 'trend'));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                playSfx('pop');
                setVolumeCardMode((prev) => (prev === 'trend' ? 'week' : 'trend'));
              }
            }}
            className="lg-spring-btn rounded-[22px] p-4 h-[152px] border-[0.5px] flex flex-col justify-between overflow-hidden cursor-pointer"
          >
            {volumeCardMode === 'trend' ? (
              <>
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="text-xs font-medium text-[#9B7B6D] truncate">
                      本周负荷
                    </h3>
                    <span className="text-xs text-[#9B7B6D] tabular-nums shrink-0">
                      {dashboardStats.sparkline.todayShortDate}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-1 mt-2 leading-none">
                    <span className="text-2xl font-bold text-[#7E5C4E] tabular-nums">
                      {dashboardStats.sparkline.weeklyLoadAu.toLocaleString()}
                    </span>
                    <span className="text-xs font-medium text-[#9B7B6D]">sRPE</span>
                  </div>
                </div>

                <div className="relative -mx-4 -mb-4 mt-1 h-[54px] w-[calc(100%+2rem)]">
                  <svg
                    viewBox={`0 0 ${dashboardStats.sparkline.chartW} ${dashboardStats.sparkline.chartH}`}
                    preserveAspectRatio="none"
                    className="w-full h-full overflow-visible"
                    aria-label="本周训练负荷趋势图"
                  >
                    <defs>
                      <linearGradient id="sparkStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#F49FC2" />
                        <stop offset="55%" stopColor="#D56989" />
                        <stop offset="100%" stopColor="#AB1E56" />
                      </linearGradient>
                      <linearGradient id="sparkFillGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="rgba(213, 105, 137, 0.28)" />
                        <stop offset="100%" stopColor="rgba(244, 159, 194, 0.04)" />
                      </linearGradient>
                    </defs>
                    {dashboardStats.sparkline.areaPath && (
                      <path
                        d={dashboardStats.sparkline.areaPath}
                        fill="url(#sparkFillGrad)"
                      />
                    )}
                    {dashboardStats.sparkline.linePath && (
                      <path
                        d={dashboardStats.sparkline.linePath}
                        fill="none"
                        stroke="url(#sparkStrokeGrad)"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    )}
                  </svg>
                  {dashboardStats.sparkline.lastPt && (
                    <img
                      src="/assets/tarot/sakura_node.webp"
                      alt=""
                      aria-hidden="true"
                      decoding="async"
                      draggable={false}
                      className="pointer-events-none absolute -translate-x-1/2 -translate-y-[58%] w-[26px] h-[25px] object-contain select-none"
                      style={{
                        left: `${(dashboardStats.sparkline.lastPt.x / dashboardStats.sparkline.chartW) * 100}%`,
                        top: `${(dashboardStats.sparkline.lastPt.y / dashboardStats.sparkline.chartH) * 100}%`,
                        filter: 'drop-shadow(0 1px 2.5px rgba(171, 30, 86, 0.28))',
                      }}
                    />
                  )}
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col justify-between">
                <div className="flex items-center justify-between gap-1">
                  <h3 className="text-xs font-bold text-[#7E5C4E] truncate">本周情况</h3>
                  <span className="text-xs font-mono font-bold text-[#AB1E56] tabular-nums shrink-0">
                    {dashboardStats.weeklySummary.checkedDays}/{dashboardStats.weeklySummary.targetDays} 次
                  </span>
                </div>

                <div className="flex items-baseline justify-between gap-1 leading-none">
                  <div className="flex items-baseline gap-0.5">
                    <span className="text-base font-bold text-[#7E5C4E] font-mono tabular-nums">
                      {dashboardStats.weeklySummary.totalLoadAu.toLocaleString()}
                    </span>
                    <span className="text-xs text-[#9B7B6D]">sRPE</span>
                  </div>
                  <span className="text-xs font-mono text-[#9B7B6D] tabular-nums">
                    {dashboardStats.weeklySummary.totalDurationMin}m
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1 items-end pt-1">
                  {dashboardStats.weekDays.map((wd) => {
                    const barPct = wd.logged
                      ? Math.max(
                          28,
                          Math.round(
                            (wd.loadAu / dashboardStats.weeklySummary.maxDayLoad) * 100
                          )
                        )
                      : 16;
                    return (
                      <div key={wd.dateStr} className="flex flex-col items-center gap-1">
                        <div className="w-full h-9 flex items-end justify-center">
                          <span
                            className="w-2.5 rounded-full transition-all duration-200"
                            style={{
                              height: `${barPct}%`,
                              backgroundColor: wd.logged
                                ? '#D56989'
                                : wd.isToday
                                ? '#F49FC2'
                                : 'rgba(155, 123, 109, 0.22)',
                            }}
                          />
                        </div>
                        <span className="text-xs text-[#9B7B6D] leading-none">{wd.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </GlassCard>
        </div>
      </div>

      {/* 点击樱花雷达图后弹出的五维力量生长编辑弹窗 */}
      <StrengthGrowthModal
        isOpen={isStrengthModalOpen}
        strengthProgress={userProfile.strengthProgress}
        bodyWeightKg={userProfile.bodyMeasurements.weightKg}
        onClose={() => setIsStrengthModalOpen(false)}
        onSave={handleSaveStrengthProgress}
      />
    </div>
  );
};
