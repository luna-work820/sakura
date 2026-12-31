import React, { useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';

export interface CheckInDanmakuProps {
  visible: boolean;
  dayLabel: string;
  kaomoji: string;
  volumeKg: number;
  completedSets: number;
  onDone: () => void;
}

interface DanmakuItem {
  id: string;
  text: string;
  topPct: number;
  delayMs: number;
  durationMs: number;
  emphasis?: boolean;
}

export const CheckInDanmaku: React.FC<CheckInDanmakuProps> = ({
  visible,
  dayLabel,
  kaomoji,
  volumeKg,
  completedSets,
  onDone,
}) => {
  const items = useMemo<DanmakuItem[]>(() => {
    if (!visible) return [];
    const safeLabel = dayLabel || '今日训练';
    return [
      {
        id: 'dm_1',
        text: `打卡成功 ${kaomoji}`,
        topPct: 14,
        delayMs: 0,
        durationMs: 3600,
        emphasis: true,
      },
      {
        id: 'dm_2',
        text: `${safeLabel} 完成`,
        topPct: 24,
        delayMs: 260,
        durationMs: 3400,
      },
      {
        id: 'dm_3',
        text: completedSets > 0 ? `拿下 ${completedSets} 组 (ง •̀_•́)ง` : `坚持打卡 (๑•̀ㅂ•́)و✧`,
        topPct: 35,
        delayMs: 140,
        durationMs: 3800,
      },
      {
        id: 'dm_4',
        text: volumeKg > 0 ? `容量 ${volumeKg} kg ✨` : `状态在线 ( ˘͈ ᵕ ˘͈ )`,
        topPct: 46,
        delayMs: 480,
        durationMs: 3500,
        emphasis: true,
      },
      {
        id: 'dm_5',
        text: `今天也很棒 ${kaomoji}`,
        topPct: 57,
        delayMs: 680,
        durationMs: 3700,
      },
      {
        id: 'dm_6',
        text: `记得补水和拉伸`,
        topPct: 67,
        delayMs: 360,
        durationMs: 3900,
      },
      {
        id: 'dm_7',
        text: `打卡成功 (≧▽≦)/`,
        topPct: 20,
        delayMs: 920,
        durationMs: 3500,
      },
      {
        id: 'dm_8',
        text: `能量满格 ${kaomoji}`,
        topPct: 41,
        delayMs: 1120,
        durationMs: 3600,
      },
    ];
  }, [visible, dayLabel, kaomoji, volumeKg, completedSets]);

  useEffect(() => {
    if (!visible) return undefined;
    const timer = window.setTimeout(() => {
      onDone();
    }, 4800);
    return () => window.clearTimeout(timer);
  }, [visible, onDone]);

  if (!visible || typeof document === 'undefined') return null;

  return createPortal(
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-0 z-[120] overflow-hidden"
    >
      {items.map((item) => (
        <div
          key={item.id}
          className="lg-danmaku-item absolute left-0 whitespace-nowrap rounded-full border-[0.5px] px-4 py-1.5 text-xs font-bold text-white"
          style={{
            top: `${item.topPct}%`,
            animationDelay: `${item.delayMs}ms`,
            animationDuration: `${item.durationMs}ms`,
            background: item.emphasis
              ? 'linear-gradient(135deg, rgba(255, 157, 192, 0.42), rgba(255, 255, 255, 0.28))'
              : 'rgba(255, 255, 255, 0.22)',
            borderColor: item.emphasis
              ? 'rgba(255, 255, 255, 0.68)'
              : 'rgba(255, 255, 255, 0.42)',
            backdropFilter: 'blur(14px) saturate(150%)',
            WebkitBackdropFilter: 'blur(14px) saturate(150%)',
            textShadow: '0 1px 4px rgba(32, 14, 28, 0.28)',
          }}
        >
          {item.text}
        </div>
      ))}
    </div>,
    document.body
  );
};
