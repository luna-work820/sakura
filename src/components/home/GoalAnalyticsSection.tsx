import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ExerciseItem, PlanDay, TrainingGoalType, UserProfile, WorkoutLog } from '../../types';
import {
  computeSixGoalSnapshot,
  GoalBarItem,
  inferDefaultGoal,
  TRAINING_GOALS,
} from '../../utils/trainingAnalytics';
import { playSfx } from '../../utils/soundFx';

interface GoalAnalyticsSectionProps {
  userProfile: UserProfile;
  workoutLogs: WorkoutLog[];
  planDays: PlanDay[];
  exercises?: ExerciseItem[];
}

const FROSTED_CARD_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(150deg, rgba(252, 251, 252, 0.84) 0%, rgba(254, 245, 249, 0.78) 100%)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
  borderColor: 'rgba(220, 200, 210, 0.85)',
  boxShadow: '0 8px 24px -16px rgba(33, 28, 30, 0.14)',
};

const POPOVER_STYLE: React.CSSProperties = {
  background: 'rgba(255, 252, 253, 0.96)',
  backdropFilter: 'blur(18px) saturate(160%)',
  WebkitBackdropFilter: 'blur(18px) saturate(160%)',
  borderColor: 'rgba(218, 196, 206, 0.88)',
  boxShadow: '0 10px 28px -12px rgba(84, 28, 56, 0.22)',
};

function getBarFillColor(tone: GoalBarItem['tone']): string {
  switch (tone) {
    case 'deep':
      return '#AB1E56';
    case 'mid':
      return '#D56989';
    case 'soft':
      return '#EC7BA5';
    case 'pale':
    default:
      return '#F49FC2';
  }
}

export const GoalAnalyticsSection: React.FC<GoalAnalyticsSectionProps> = ({
  userProfile,
  workoutLogs,
  planDays,
  exercises,
}) => {
  const defaultGoal = useMemo(
    () => inferDefaultGoal(workoutLogs, planDays),
    [workoutLogs, planDays]
  );
  const [selectedGoal, setSelectedGoal] = useState<TrainingGoalType | null>(null);
  const [activeHintKey, setActiveHintKey] = useState<string | null>(null);
  const containerRef = useRef<HTMLElement | null>(null);

  const activeGoal = selectedGoal ?? defaultGoal;

  const snapshot = useMemo(
    () => computeSixGoalSnapshot(activeGoal, workoutLogs, userProfile, planDays, exercises),
    [activeGoal, workoutLogs, userProfile, planDays, exercises]
  );

  useEffect(() => {
    if (!activeHintKey) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setActiveHintKey(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [activeHintKey]);

  const handleSelectGoal = (goal: TrainingGoalType) => {
    if (goal === activeGoal) return;
    playSfx('tap');
    setSelectedGoal(goal);
    setActiveHintKey(null);
  };

  return (
    <section
      ref={containerRef}
      style={FROSTED_CARD_STYLE}
      className="w-full rounded-[20px] border-[0.5px] px-5 py-4 space-y-4"
    >
      {/* 6 目标切换条（纯文字下划线） */}
      <div
        className="flex items-center justify-between gap-2 overflow-x-auto border-b-[0.5px]"
        style={{ borderColor: 'rgba(220, 200, 210, 0.72)' }}
      >
        {TRAINING_GOALS.map((goal) => {
          const isActive = goal.id === activeGoal;
          return (
            <button
              key={goal.id}
              type="button"
              onClick={() => handleSelectGoal(goal.id)}
              className={`relative shrink-0 whitespace-nowrap pb-2 pt-0.5 text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                isActive
                  ? 'font-bold text-[#AB1E56]'
                  : 'font-medium text-[#B39689] hover:text-[#7E5C4E]'
              }`}
            >
              {goal.shortLabel}
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 bottom-0 h-[1.5px] bg-[#AB1E56] transition-opacity duration-[250ms] ease-out ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* 3 项核心指标（悬停/点击显示专业术语释义） */}
      <div className="grid grid-cols-3 gap-2 pt-0.5">
        {snapshot.kpis.map((kpi) => {
          const hintKey = `kpi_${kpi.label}`;
          const isHintOpen = Boolean(kpi.hint) && activeHintKey === hintKey;

          return (
            <div
              key={kpi.label}
              className="relative min-w-0 space-y-0.5"
              onMouseEnter={() => {
                if (kpi.hint) setActiveHintKey(hintKey);
              }}
              onMouseLeave={() => {
                setActiveHintKey((prev) => (prev === hintKey ? null : prev));
              }}
            >
              <button
                type="button"
                onClick={() => {
                  if (!kpi.hint) return;
                  playSfx('tap');
                  setActiveHintKey((prev) => (prev === hintKey ? null : hintKey));
                }}
                className={`block max-w-full text-left text-xs text-[#9B7B6D] truncate ${
                  kpi.hint
                    ? 'cursor-pointer underline decoration-dotted decoration-[#C99AB0] underline-offset-4'
                    : ''
                }`}
              >
                {kpi.label}
              </button>

              <div className="flex items-baseline gap-1 min-w-0">
                <span
                  className={`text-lg font-bold tabular-nums leading-tight truncate ${
                    kpi.accent ? 'text-[#AB1E56]' : 'text-[#7E5C4E]'
                  }`}
                >
                  {kpi.value}
                </span>
                {kpi.unit && (
                  <span className="text-xs text-[#9B7B6D] shrink-0">{kpi.unit}</span>
                )}
              </div>

              {kpi.hint && (
                <div
                  role="tooltip"
                  style={POPOVER_STYLE}
                  className={`absolute left-0 top-full mt-1.5 z-30 w-52 rounded-[12px] border-[0.5px] px-3 py-2 text-xs leading-relaxed text-[#7E5C4E] transition-all duration-[250ms] ease-out ${
                    isHintOpen
                      ? 'opacity-100 translate-y-0 pointer-events-auto'
                      : 'opacity-0 -translate-y-1 pointer-events-none'
                  }`}
                >
                  {kpi.hint}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 分布与地标条形图 */}
      <div
        className="space-y-2.5 pt-1 border-t-[0.5px]"
        style={{ borderColor: 'rgba(220, 200, 210, 0.65)' }}
      >
        <div className="relative flex items-center justify-between gap-2 pt-2">
          <div
            className="min-w-0"
            onMouseEnter={() => {
              if (snapshot.barsHint) setActiveHintKey('bars_title');
            }}
            onMouseLeave={() => {
              setActiveHintKey((prev) => (prev === 'bars_title' ? null : prev));
            }}
          >
            <button
              type="button"
              onClick={() => {
                if (!snapshot.barsHint) return;
                playSfx('tap');
                setActiveHintKey((prev) => (prev === 'bars_title' ? null : 'bars_title'));
              }}
              className={`text-xs font-bold text-[#7E5C4E] truncate ${
                snapshot.barsHint
                  ? 'cursor-pointer underline decoration-dotted decoration-[#C99AB0] underline-offset-4'
                  : ''
              }`}
            >
              {snapshot.barsTitle}
            </button>

            {snapshot.barsHint && (
              <div
                role="tooltip"
                style={POPOVER_STYLE}
                className={`absolute left-0 top-full mt-1.5 z-30 w-64 max-w-[calc(100vw-4rem)] rounded-[12px] border-[0.5px] px-3 py-2 text-xs leading-relaxed text-[#7E5C4E] transition-all duration-[250ms] ease-out ${
                  activeHintKey === 'bars_title'
                    ? 'opacity-100 translate-y-0 pointer-events-auto'
                    : 'opacity-0 -translate-y-1 pointer-events-none'
                }`}
              >
                {snapshot.barsHint}
              </div>
            )}
          </div>

          {snapshot.isEstimated && (
            <span className="text-xs text-[#B39689] shrink-0">估算</span>
          )}
        </div>

        <div className="space-y-2.5">
          {snapshot.bars.map((bar) => (
            <div key={bar.id} className="space-y-1">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#7E5C4E] truncate">{bar.label}</span>
                <span className="text-[#9B7B6D] tabular-nums shrink-0">{bar.valueText}</span>
              </div>
              <div className="relative h-2 w-full rounded-full overflow-hidden bg-[#F3E7EC]">
                {bar.markerStartPct !== undefined && bar.markerEndPct !== undefined && (
                  <div
                    aria-hidden="true"
                    className="absolute top-0 bottom-0 bg-[#E6C9D6]/65 border-x-[0.5px] border-[#C99AB0]/60"
                    style={{
                      left: `${Math.max(0, Math.min(100, bar.markerStartPct))}%`,
                      width: `${Math.max(
                        0,
                        Math.min(100, bar.markerEndPct) -
                          Math.max(0, Math.min(100, bar.markerStartPct))
                      )}%`,
                    }}
                  />
                )}
                <div
                  className="relative z-10 h-full rounded-full transition-all duration-[250ms] ease-out"
                  style={{
                    width: `${Math.max(bar.percent > 0 ? 4 : 0, Math.min(100, bar.percent))}%`,
                    backgroundColor: getBarFillColor(bar.tone),
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
