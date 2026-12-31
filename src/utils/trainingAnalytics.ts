import {
  ExerciseItem,
  MuscleCategory,
  PlanDay,
  TrainingGoalType,
  UserProfile,
  WorkoutLog,
} from '../types';

export interface GoalMeta {
  id: TrainingGoalType;
  shortLabel: string;
  fullLabel: string;
}

export const TRAINING_GOALS: GoalMeta[] = [
  { id: 'MAX_STRENGTH', shortLabel: '力量', fullLabel: '最大力量' },
  { id: 'POWER', shortLabel: '爆发', fullLabel: '爆发速度' },
  { id: 'HYPERTROPHY', shortLabel: '肌肥大', fullLabel: '肌肥大' },
  { id: 'ENDURANCE', shortLabel: '肌耐力', fullLabel: '局部肌耐力' },
  { id: 'CARDIO', shortLabel: '心肺', fullLabel: '心肺有氧' },
  { id: 'MOBILITY', shortLabel: '活动度', fullLabel: '活动度控制' },
];

export interface GoalKpiItem {
  label: string;
  value: string;
  unit?: string;
  accent?: boolean;
  hint?: string;
}

export interface GoalBarItem {
  id: string;
  label: string;
  valueText: string;
  percent: number; // 0..100
  tone: 'deep' | 'mid' | 'soft' | 'pale';
  markerStartPct?: number; // optional MAV/optimal band start
  markerEndPct?: number;   // optional MAV/optimal band end
}

export interface MovementHistoryPoint {
  date: string;
  metricValue: number;
  weightKg: number;
  reps: number;
  sets: number;
  volumeKg: number;
  durationMinutes: number;
  rpe: number;
  summary: string;
  isPr?: boolean;
}

export interface MovementProgression {
  key: string;
  exerciseName: string;
  category: MuscleCategory;
  bestValue: number;
  bestDisplay: string;
  metricLabel: string;
  deltaText: string;
  deltaPositive: boolean | null;
  daysAgo: number;
  sessionCount: number;
  prCount: number;
  sparkline: number[];
  history: MovementHistoryPoint[];
}

export interface SixGoalSnapshot {
  goal: TrainingGoalType;
  isEstimated: boolean;
  kpis: GoalKpiItem[];
  barsTitle: string;
  barsHint?: string;
  bars: GoalBarItem[];
  movements: MovementProgression[];
}

const MS_PER_DAY = 86_400_000;

function parseDateMs(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map((n) => parseInt(n, 10));
  if (!y || !m || !d) return new Date(dateStr).getTime() || 0;
  return new Date(y, m - 1, d).getTime();
}

function daysBetweenToday(dateStr: string): number {
  const now = new Date();
  const todayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.max(0, Math.round((todayMs - parseDateMs(dateStr)) / MS_PER_DAY));
}

function formatNum(val: number, decimals = 1): string {
  if (!Number.isFinite(val)) return '0';
  return decimals === 0 ? String(Math.round(val)) : val.toFixed(decimals).replace(/\.0$/, '');
}

/** Epley 1RM formula (reliable for <= 10 reps) */
export function estimateEpley1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return weightKg * (1 + reps / 30);
}

/** Conservative Brzycki 1RM formula (reliable for <= 10 reps) */
export function estimateBrzycki1RM(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  if (reps >= 37) return weightKg;
  return (weightKg * 36) / (37 - reps);
}

function normalizeCategory(cat: MuscleCategory, name: string): MuscleCategory {
  if (cat === 'LEGS_GLUTES') {
    return /臀|髋/.test(name) ? 'GLUTES' : 'LEGS';
  }
  return cat;
}

const MUSCLE_GROUP_META: Record<
  string,
  { label: string; mev: number; mav: number; mrv: number }
> = {
  BACK: { label: '背部', mev: 8, mav: 16, mrv: 22 },
  CHEST: { label: '胸部', mev: 8, mav: 14, mrv: 20 },
  GLUTES: { label: '臀部', mev: 6, mav: 14, mrv: 20 },
  LEGS: { label: '腿部', mev: 8, mav: 16, mrv: 22 },
  SHOULDERS: { label: '肩部', mev: 8, mav: 16, mrv: 22 },
  ARMS: { label: '手臂', mev: 6, mav: 12, mrv: 18 },
  CORE: { label: '核心', mev: 4, mav: 10, mrv: 16 },
};

function matchesGoalCategory(goal: TrainingGoalType, cat: MuscleCategory, name: string): boolean {
  if (goal === 'CARDIO') return cat === 'CARDIO' || /跑|骑|划船|跳绳|爬坡|HIIT|有氧/i.test(name);
  if (goal === 'MOBILITY') return cat === 'PILATES_STRETCH' || /拉伸|普拉提|呼吸|放松|猫牛|绕环|激活/i.test(name);
  if (goal === 'POWER') return /高翻|抓举|挺举|跳|抛|药球|爆发|冲刺|壶铃摆荡/i.test(name) || cat !== 'PILATES_STRETCH';
  return cat !== 'PILATES_STRETCH' && cat !== 'CARDIO';
}

export function inferDefaultGoal(logs: WorkoutLog[], planDays: PlanDay[]): TrainingGoalType {
  // Check explicit goal on planDays first
  const explicitGoal = planDays.find((d) => d.goalType)?.goalType;
  if (explicitGoal) return explicitGoal;

  if (logs.length === 0) return 'HYPERTROPHY';

  const recent = [...logs].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  let lowRepSets = 0;
  let midRepSets = 0;
  let highRepSets = 0;
  let cardioCount = 0;
  let mobilityCount = 0;

  recent.forEach((log) => {
    log.exercises.forEach((ex) => {
      const done = ex.sets.filter((s) => s.completed);
      if (ex.category === 'CARDIO') cardioCount += done.length || 1;
      else if (ex.category === 'PILATES_STRETCH') mobilityCount += done.length || 1;
      done.forEach((s) => {
        if (s.reps <= 5 && s.weightKg > 0) lowRepSets += 1;
        else if (s.reps >= 13) highRepSets += 1;
        else midRepSets += 1;
      });
    });
  });

  const total = lowRepSets + midRepSets + highRepSets + cardioCount + mobilityCount;
  if (total === 0) return 'HYPERTROPHY';
  if (cardioCount > total * 0.45) return 'CARDIO';
  if (mobilityCount > total * 0.45) return 'MOBILITY';
  if (lowRepSets > total * 0.45) return 'MAX_STRENGTH';
  if (highRepSets > total * 0.45) return 'ENDURANCE';
  return 'HYPERTROPHY';
}

function computeStreakDays(dates: string[]): number {
  if (dates.length === 0) return 0;
  const unique = Array.from(new Set(dates)).sort((a, b) => b.localeCompare(a));
  let streak = 1;
  for (let i = 1; i < unique.length; i++) {
    const diff = Math.round((parseDateMs(unique[i - 1]) - parseDateMs(unique[i])) / MS_PER_DAY);
    if (diff <= 1) streak += 1;
    else break;
  }
  return streak;
}

export function computeSixGoalSnapshot(
  goal: TrainingGoalType,
  logs: WorkoutLog[],
  userProfile: UserProfile,
  planDays?: PlanDay[],
  exercises?: ExerciseItem[]
): SixGoalSnapshot {
  const dayGoalMap = new Map<string, TrainingGoalType>();
  (planDays || []).forEach((d) => {
    if (d.id && d.goalType) dayGoalMap.set(d.id, d.goalType);
  });

  const exerciseGoalMap = new Map<string, TrainingGoalType[]>();
  (exercises || []).forEach((ex) => {
    if (ex.goalTags && ex.goalTags.length > 0) {
      if (ex.id) exerciseGoalMap.set(ex.id, ex.goalTags);
      exerciseGoalMap.set(ex.name.trim().toLowerCase(), ex.goalTags);
    }
  });

  const resolveLogGoal = (log: WorkoutLog): TrainingGoalType | undefined =>
    log.goalType || (log.dayId ? dayGoalMap.get(log.dayId) : undefined);

  const exerciseMatchesGoal = (exId: string, exName: string, cat: MuscleCategory): boolean => {
    const tagged = exerciseGoalMap.get(exId) || exerciseGoalMap.get(exName.trim().toLowerCase());
    if (tagged && tagged.length > 0) {
      return tagged.includes(goal);
    }
    return matchesGoalCategory(goal, cat, exName);
  };

  // Match explicitly tagged logs for this goal first; include untagged legacy logs that contain matching exercises
  const explicitGoalLogs = logs.filter((l) => resolveLogGoal(l) === goal);
  const goalFilteredLogs =
    explicitGoalLogs.length > 0
      ? explicitGoalLogs
      : logs.filter((l) => {
          const lg = resolveLogGoal(l);
          if (lg && lg !== goal) return false;
          return true;
        });

  const sortedLogs = [...goalFilteredLogs].sort((a, b) => a.date.localeCompare(b.date));
  const bodyWeight = userProfile.bodyMeasurements?.weightKg || userProfile.currentWeightKg || 55;
  const last7Logs = sortedLogs.filter((l) => daysBetweenToday(l.date) < 7);
  const last28Logs = sortedLogs.filter((l) => daysBetweenToday(l.date) < 28);

  // Track if logs include optional precision fields
  let hasSetRir = false;
  let hasQuality = false;
  let hasRestActual = false;
  let hasHr = false;
  let hasSide = false;
  let hasPain = false;

  // Build per-exercise historical peak e1RM map (<= 10 reps, working sets only) for INOL & intensity bands
  const exerciseBest1RM = new Map<string, number>();
  const exerciseBestWeight = new Map<string, number>();

  sortedLogs.forEach((log) => {
    log.exercises.forEach((ex) => {
      const key = ex.exerciseId || ex.exerciseName;
      ex.sets.forEach((s) => {
        if (!s.completed || s.setType === 'WARMUP') return;
        if (s.rir !== undefined || s.rpe !== undefined) hasSetRir = true;
        if (s.qualityScore !== undefined && s.qualityScore > 0) hasQuality = true;
        if (s.restSecondsActual !== undefined && s.restSecondsActual > 0) hasRestActual = true;
        if (s.avgHr !== undefined && s.avgHr > 0) hasHr = true;
        if (s.side !== undefined && s.side !== 'BOTH') hasSide = true;
        if (s.painScore !== undefined) hasPain = true;
        if (s.weightKg > 0) {
          const prevW = exerciseBestWeight.get(key) || 0;
          if (s.weightKg > prevW) exerciseBestWeight.set(key, s.weightKg);
          if (s.reps > 0 && s.reps <= 10) {
            const e1 = estimateEpley1RM(s.weightKg, s.reps);
            const prevE = exerciseBest1RM.get(key) || 0;
            if (e1 > prevE) exerciseBest1RM.set(key, e1);
          }
        }
      });
    });
  });

  // Build aggregated movement history cards tailored to current goal
  const moveMap = new Map<
    string,
    {
      exerciseName: string;
      category: MuscleCategory;
      history: MovementHistoryPoint[];
    }
  >();

  sortedLogs.forEach((log) => {
    log.exercises.forEach((ex) => {
      const done = ex.sets.filter((s) => s.completed);
      if (done.length === 0) return;
      const cat = normalizeCategory(ex.category, ex.exerciseName);
      if (!exerciseMatchesGoal(ex.exerciseId, ex.exerciseName, cat)) return;

      const key = ex.exerciseId || ex.exerciseName;
      const workingSets = done.filter((s) => s.setType !== 'WARMUP');
      const evalSets = workingSets.length > 0 ? workingSets : done;
      const topWeight = Math.max(...evalSets.map((s) => s.weightKg || 0), 0);
      const topReps = Math.max(...evalSets.map((s) => s.reps || 0), 0);
      const totalReps = evalSets.reduce((sum, s) => sum + (s.reps || 0), 0);
      const totalVol = evalSets.reduce((sum, s) => sum + (s.weightKg || 0) * (s.reps || 0), 0);
      const durationMin = Math.max(1, log.durationMinutes || 30);
      const exCountInLog = Math.max(1, log.exercises.length);
      const estExMin = Math.max(1, durationMin / exCountInLog);

      let metricValue = 0;
      let summary = '';

      if (goal === 'MAX_STRENGTH') {
        const heavy = evalSets.filter((s) => s.weightKg > 0 && s.reps > 0 && s.reps <= 10);
        if (heavy.length > 0) {
          metricValue = Math.max(...heavy.map((s) => estimateEpley1RM(s.weightKg, s.reps)));
        } else {
          metricValue = topWeight;
        }
        summary = `${formatNum(topWeight)}kg × ${topReps}`;
      } else if (goal === 'POWER') {
        const bestSetVol = Math.max(...evalSets.map((s) => (s.weightKg > 0 ? s.weightKg : 1) * (s.reps || 1)), 0);
        const speedQuality = evalSets.filter((s) => s.reps > 0 && s.reps <= 6).length;
        metricValue = topWeight > 0 ? topWeight : bestSetVol;
        summary = `${evalSets.length}组 ${speedQuality}组快区`;
      } else if (goal === 'HYPERTROPHY') {
        metricValue = totalVol > 0 ? Math.round(totalVol) : totalReps;
        summary = totalVol > 0 ? `${Math.round(totalVol)} kg` : `${totalReps} 次`;
      } else if (goal === 'ENDURANCE') {
        const setDurationSec = evalSets.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
        const effMin = setDurationSec > 0 ? Math.max(0.5, setDurationSec / 60) : estExMin;
        metricValue = totalVol > 0 ? totalVol / effMin : totalReps / effMin;
        summary = totalVol > 0 ? `${formatNum(metricValue, 0)} kg/分` : `${formatNum(metricValue, 1)} 次/分`;
      } else if (goal === 'CARDIO') {
        const dist = evalSets.reduce((sum, s) => sum + (s.distanceKm || 0), 0);
        const setDurationSec = evalSets.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
        const effMin = setDurationSec > 0 ? setDurationSec / 60 : estExMin;
        const sRpe = effMin * (log.rpe || 6);
        metricValue = dist > 0 ? dist : sRpe;
        summary =
          dist > 0
            ? `${formatNum(dist, 1)} km`
            : setDurationSec > 0
            ? `${formatNum(effMin, 0)} 分`
            : `${Math.round(sRpe)} sRPE`;
      } else {
        // MOBILITY
        const holdSec = evalSets.reduce((sum, s) => sum + (s.durationSeconds || s.reps * 4), 0);
        metricValue = holdSec / 60;
        summary = holdSec >= 60 ? `${formatNum(metricValue, 1)} 分` : `${Math.round(holdSec)} 秒`;
      }

      if (metricValue <= 0) return;

      const existing = moveMap.get(key) || {
        exerciseName: ex.exerciseName,
        category: cat,
        history: [],
      };
      existing.history.push({
        date: log.date,
        metricValue: Number(metricValue.toFixed(1)),
        weightKg: topWeight,
        reps: topReps,
        sets: evalSets.length,
        volumeKg: Math.round(totalVol),
        durationMinutes: Math.round(estExMin),
        rpe: log.rpe || 6,
        summary,
      });
      moveMap.set(key, existing);
    });
  });

  const metricLabel =
    goal === 'MAX_STRENGTH'
      ? 'e1RM'
      : goal === 'POWER'
      ? '峰值'
      : goal === 'HYPERTROPHY'
      ? '容量'
      : goal === 'ENDURANCE'
      ? '密度'
      : goal === 'CARDIO'
      ? '负荷'
      : '时长';

  const unitSuffix =
    goal === 'MAX_STRENGTH'
      ? ' kg'
      : goal === 'POWER'
      ? ' kg'
      : goal === 'HYPERTROPHY'
      ? ' kg'
      : goal === 'ENDURANCE'
      ? '/分'
      : goal === 'CARDIO'
      ? ''
      : ' 分';

  const movements: MovementProgression[] = Array.from(moveMap.entries())
    .map(([key, entry]) => {
      let runningBest = 0;
      let prCount = 0;
      const markedHistory = entry.history.map((pt) => {
        if (pt.metricValue > runningBest) {
          runningBest = pt.metricValue;
          prCount += 1;
          return { ...pt, isPr: true };
        }
        return { ...pt, isPr: false };
      });
      const bestValue = runningBest;
      const latest = markedHistory[markedHistory.length - 1];
      const prev = markedHistory.length >= 2 ? markedHistory[markedHistory.length - 2] : null;
      const diff = prev ? latest.metricValue - prev.metricValue : 0;
      let deltaText = '首次';
      let deltaPositive: boolean | null = null;
      if (prev) {
        if (Math.abs(diff) < 0.1) {
          deltaText = '持平';
          deltaPositive = null;
        } else {
          deltaText = `${diff > 0 ? '+' : ''}${formatNum(diff, diff % 1 === 0 ? 0 : 1)}`;
          deltaPositive = diff > 0;
        }
      }
      const bestDisplay =
        goal === 'HYPERTROPHY'
          ? bestValue >= 1000
            ? `${formatNum(bestValue / 1000, 1)} t`
            : `${Math.round(bestValue)} kg`
          : `${formatNum(bestValue, bestValue >= 20 ? 0 : 1)}${unitSuffix}`;

      return {
        key,
        exerciseName: entry.exerciseName,
        category: entry.category,
        bestValue,
        bestDisplay,
        metricLabel,
        deltaText,
        deltaPositive,
        daysAgo: daysBetweenToday(latest.date),
        sessionCount: markedHistory.length,
        prCount,
        sparkline: markedHistory.slice(-8).map((p) => p.metricValue),
        history: [...markedHistory].reverse(),
      };
    })
    .sort((a, b) => a.daysAgo - b.daysAgo || b.sessionCount - a.sessionCount);

  // Compute goal-specific KPIs & bars
  if (goal === 'MAX_STRENGTH') {
    const weightedMoves = movements.filter((m) => m.bestValue > 0);
    const peak1RM = weightedMoves.length > 0 ? Math.max(...weightedMoves.map((m) => m.bestValue)) : 0;
    const relStrength = bodyWeight > 0 ? peak1RM / bodyWeight : 0;

    // Intensity zones & INOL on last 7 days (fallback to all logs if last 7 empty)
    const scopeLogs = last7Logs.length > 0 ? last7Logs : sortedLogs.slice(-5);
    let low = 0;
    let mid = 0;
    let high = 0;
    let inolSum = 0;

    scopeLogs.forEach((log) => {
      log.exercises.forEach((ex) => {
        const key = ex.exerciseId || ex.exerciseName;
        const maxRef = exerciseBest1RM.get(key) || exerciseBestWeight.get(key) || 0;
        if (maxRef <= 0) return;
        ex.sets.forEach((s) => {
          if (!s.completed || s.setType === 'WARMUP' || s.weightKg <= 0 || s.reps <= 0) return;
          const pct = Math.min(98, (s.weightKg / maxRef) * 100);
          if (pct >= 85) high += 1;
          else if (pct >= 70) mid += 1;
          else low += 1;
          if (pct >= 55) {
            inolSum += s.reps / Math.max(4, 100 - pct);
          }
        });
      });
    });
    const totalZone = Math.max(1, low + mid + high);
    const brzyckiPeak = (() => {
      let best = 0;
      sortedLogs.forEach((l) =>
        l.exercises.forEach((ex) =>
          ex.sets.forEach((s) => {
            if (s.completed && s.setType !== 'WARMUP' && s.weightKg > 0 && s.reps > 0 && s.reps <= 10) {
              best = Math.max(best, estimateBrzycki1RM(s.weightKg, s.reps));
            }
          })
        )
      );
      return best;
    })();

    return {
      goal,
      isEstimated: !hasSetRir,
      kpis: [
        {
          label: 'Epley e1RM',
          value: formatNum(peak1RM, 0),
          unit: 'kg',
          accent: true,
          hint: '按 ≤10 次有效重组估算单次极限重量（重量×(1+次数÷30)），越高代表绝对力量越强。',
        },
        {
          label: '相对力量',
          value: formatNum(relStrength, 2),
          unit: '×BW',
          hint: '预估极限除以体重倍数（BW = 体重），适合横向比较自身力量水平。',
        },
        {
          label: 'INOL 负荷',
          value: formatNum(inolSum, 2),
          hint: '神经疲劳指数（次数÷(100-强度%)）。单周通常 0.4–2.0 适中，偏高需注意恢复。',
        },
      ],
      barsTitle: `强度分布 (Brzycki ${formatNum(brzyckiPeak, 0)} kg)`,
      barsHint: '按占历史最高 e1RM 的百分比分组统计，Brzycki 为另一种偏保守的 1RM 估算公式。',
      bars: [
        { id: 'z_high', label: '85%+ 主力', valueText: `${high} 组`, percent: Math.round((high / totalZone) * 100), tone: 'deep' },
        { id: 'z_mid', label: '70–84% 强化', valueText: `${mid} 组`, percent: Math.round((mid / totalZone) * 100), tone: 'mid' },
        { id: 'z_low', label: '<70% 蓄力', valueText: `${low} 组`, percent: Math.round((low / totalZone) * 100), tone: 'pale' },
      ],
      movements,
    };
  }

  if (goal === 'POWER') {
    const scopeLogs = last28Logs.length > 0 ? last28Logs : sortedLogs;
    let fastSets = 0;
    let totalSets = 0;
    let powerTonnage = 0;
    let peakLoad = 0;
    let qualitySum = 0;
    let qualityCount = 0;

    scopeLogs.forEach((log) => {
      log.exercises.forEach((ex) => {
        ex.sets.forEach((s) => {
          if (!s.completed || s.setType === 'WARMUP') return;
          totalSets += 1;
          if (s.qualityScore !== undefined && s.qualityScore > 0) {
            qualitySum += s.qualityScore;
            qualityCount += 1;
          }
          if (s.reps > 0 && s.reps <= 6) {
            fastSets += 1;
            if (s.weightKg > 0) {
              powerTonnage += s.weightKg * s.reps;
              peakLoad = Math.max(peakLoad, s.weightKg);
            }
          }
        });
      });
    });
    const fastRatio = totalSets > 0 ? Math.round((fastSets / totalSets) * 100) : 0;
    const avgQuality = qualityCount > 0 ? qualitySum / qualityCount : 0;

    return {
      goal,
      isEstimated: !hasQuality,
      kpis: [
        {
          label: '爆发组占比',
          value: `${fastRatio}%`,
          accent: true,
          hint: '近 28 天 1–6 次低次数快速度组占总完成组的比例。',
        },
        {
          label: '峰值负荷',
          value: formatNum(peakLoad, 0),
          unit: 'kg',
          hint: '快速度区间内使用过的最大单次负重。',
        },
        qualityCount > 0
          ? {
              label: '动作质量',
              value: formatNum(avgQuality, 1),
              unit: '/5',
              hint: '你在训练卡中记录的爆发速度质量评分平均值（1–5 分）。',
            }
          : {
              label: '目标休做比',
              value: scopeLogs.length > 0 ? '1:8' : '-',
              hint: '爆发训练建议做功与休息比例约 1:8，以保证每组速度不衰减。',
            },
      ],
      barsTitle: '速度区间结构',
      barsHint: '反映近 28 天爆发训练的频次、快区组占比与有效爆发吨位。',
      bars: [
        { id: 'p_fast', label: '1–5 次快区', valueText: `${fastSets} 组`, percent: fastRatio, tone: 'deep' },
        { id: 'p_tonnage', label: '有效爆发量', valueText: `${formatNum(powerTonnage / 1000, 1)} t`, percent: Math.min(100, Math.round((powerTonnage / 8000) * 100)), tone: 'mid' },
        qualityCount > 0
          ? { id: 'p_qual', label: '平均速度质量', valueText: `${formatNum(avgQuality, 1)} / 5`, percent: Math.round((avgQuality / 5) * 100), tone: 'soft' }
          : { id: 'p_freq', label: '28天频次', valueText: `${scopeLogs.length} 次`, percent: Math.min(100, Math.round((scopeLogs.length / 16) * 100)), tone: 'soft' },
      ],
      movements,
    };
  }

  if (goal === 'HYPERTROPHY') {
    const scopeLogs = last7Logs.length > 0 ? last7Logs : sortedLogs.slice(-4);
    const scopeLabel = last7Logs.length > 0 ? '本周' : '近期';
    const muscleHardSets: Record<string, number> = {
      BACK: 0,
      CHEST: 0,
      GLUTES: 0,
      LEGS: 0,
      SHOULDERS: 0,
      ARMS: 0,
      CORE: 0,
    };
    let hardTotal = 0;
    let totalVol = 0;

    scopeLogs.forEach((log) => {
      const isHardSession = (log.rpe || 7) >= 7;
      log.exercises.forEach((ex) => {
        const key = ex.exerciseId || ex.exerciseName;
        const maxW = exerciseBestWeight.get(key) || 0;
        const cat = normalizeCategory(ex.category, ex.exerciseName);
        ex.sets.forEach((s) => {
          if (!s.completed || s.setType === 'WARMUP') return;
          totalVol += (s.weightKg || 0) * (s.reps || 0);
          const countsAsHard =
            s.rir !== undefined
              ? s.rir <= 3
              : isHardSession || maxW === 0 || s.weightKg >= maxW * 0.7;
          if (countsAsHard) {
            hardTotal += 1;
            if (muscleHardSets[cat] !== undefined) {
              muscleHardSets[cat] += 1;
            }
          }
        });
      });
    });

    const totalPrs = movements.reduce((sum, m) => sum + m.prCount, 0);
    const bars: GoalBarItem[] = Object.entries(MUSCLE_GROUP_META).map(([cat, meta]) => {
      const val = muscleHardSets[cat] || 0;
      const pct = Math.min(100, Math.round((val / meta.mrv) * 100));
      const tone = val >= meta.mrv ? 'deep' : val >= meta.mev ? 'mid' : val > 0 ? 'soft' : 'pale';
      return {
        id: cat,
        label: meta.label,
        valueText: `${val}/${meta.mav} 组`,
        percent: pct,
        tone,
        markerStartPct: Math.round((meta.mev / meta.mrv) * 100),
        markerEndPct: Math.round((meta.mav / meta.mrv) * 100),
      };
    });

    return {
      goal,
      isEstimated: !hasSetRir,
      kpis: [
        {
          label: `${scopeLabel}有效组`,
          value: String(hardTotal),
          unit: '组',
          accent: true,
          hint: '有效组指接近力竭的工作组（RIR ≤ 3），不含热身组；肌肥大通常看各肌群每周累计组数。',
        },
        {
          label: `${scopeLabel}容量`,
          value: formatNum(totalVol / 1000, 1),
          unit: 't',
          hint: '总容量 = 重量 × 次数 之和（吨），用于观察训练总量是否随周期平稳推进。',
        },
        {
          label: '累计突破',
          value: String(totalPrs),
          unit: '次',
          hint: '各动作历史刷新的最高估计 1RM（e1RM）或最佳表现累计次数。',
        },
      ],
      barsTitle: `${scopeLabel}肌群容量地标`,
      barsHint: '浅色阴影区间表示各肌群的 MEV 至 MAV（最低有效量到最大适应量），满格对应 MRV（最大可恢复量）。',
      bars,
      movements,
    };
  }

  if (goal === 'ENDURANCE') {
    const scopeLogs = last28Logs.length > 0 ? last28Logs : sortedLogs;
    let totalVol = 0;
    let totalMin = 0;
    let highRepSets = 0;
    let totalSets = 0;
    let maxRepsPr = 0;
    let restSum = 0;
    let restCount = 0;
    const dropOffs: number[] = [];

    scopeLogs.forEach((log) => {
      totalMin += Math.max(1, log.durationMinutes || 0);
      totalVol += log.totalVolumeKg || 0;
      log.exercises.forEach((ex) => {
        const done = ex.sets.filter((s) => s.completed);
        if (done.length >= 2 && done[0].reps > 0) {
          const drop = ((done[0].reps - done[done.length - 1].reps) / done[0].reps) * 100;
          if (drop >= -20 && drop <= 80) dropOffs.push(Math.max(0, drop));
        }
        done.forEach((s) => {
          totalSets += 1;
          if (s.reps >= 12) highRepSets += 1;
          if (s.reps > maxRepsPr) maxRepsPr = s.reps;
          if (s.restSecondsActual !== undefined && s.restSecondsActual > 0) {
            restSum += s.restSecondsActual;
            restCount += 1;
          }
        });
      });
    });

    const density = totalMin > 0 ? totalVol / totalMin : 0;
    const highRepPct = totalSets > 0 ? Math.round((highRepSets / totalSets) * 100) : 0;
    const avgDrop =
      dropOffs.length > 0
        ? Math.round(dropOffs.reduce((a, b) => a + b, 0) / dropOffs.length)
        : 0;
    const avgRest = restCount > 0 ? Math.round(restSum / restCount) : 0;

    return {
      goal,
      isEstimated: !hasRestActual,
      kpis: [
        {
          label: '做功密度',
          value: formatNum(density, 0),
          unit: 'kg/分',
          accent: true,
          hint: '总容量除以总训练分钟数，数值越高说明单位时间内输出越多。',
        },
        {
          label: '组间衰减',
          value: `${avgDrop}%`,
          hint: '同动作最后一组相比第一组少做的次数比例，越低代表耐力保持越稳。',
        },
        restCount > 0
          ? {
              label: '平均组休',
              value: String(avgRest),
              unit: '秒',
              hint: '根据打卡记录统计的平均实际组间休息秒数。',
            }
          : {
              label: '单组最高',
              value: String(maxRepsPr),
              unit: '次',
              hint: '近 28 天单组完成过的最高重复次数。',
            },
      ],
      barsTitle: '耐力结构指标',
      barsHint: '展示高次数耐力组比例、组间保持率与累计练习时长。',
      bars: [
        { id: 'e_high', label: '12次+ 耐力组', valueText: `${highRepSets} 组`, percent: highRepPct, tone: 'deep' },
        { id: 'e_keep', label: '耐力保持率', valueText: `${Math.max(0, 100 - avgDrop)}%`, percent: Math.max(0, 100 - avgDrop), tone: 'mid' },
        { id: 'e_min', label: '累计时长', valueText: `${totalMin} 分`, percent: Math.min(100, Math.round((totalMin / 480) * 100)), tone: 'soft' },
      ],
      movements,
    };
  }

  if (goal === 'CARDIO') {
    // Foster sRPE load (duration * RPE) + 7d/28d ACWR safety ratio + real HR zones when logged
    const load7 = last7Logs.reduce((sum, l) => sum + (l.durationMinutes || 0) * (l.rpe || 6), 0);
    const load28 = last28Logs.reduce((sum, l) => sum + (l.durationMinutes || 0) * (l.rpe || 6), 0);
    const chronicWeekly = load28 / 4;
    const acwr = chronicWeekly > 0 ? load7 / chronicWeekly : 0;

    const maxHr = userProfile.maxHr || 190;
    let totalMin28 = 0;
    let zEasy = 0;
    let zMod = 0;
    let zHard = 0;

    last28Logs.forEach((l) => {
      let hrMinEasy = 0;
      let hrMinMod = 0;
      let hrMinHard = 0;
      let usedSetHr = false;
      l.exercises.forEach((ex) => {
        ex.sets.forEach((s) => {
          if (!s.completed || !s.avgHr || s.avgHr <= 0) return;
          usedSetHr = true;
          const m = s.durationSeconds && s.durationSeconds > 0 ? s.durationSeconds / 60 : Math.max(1, (l.durationMinutes || 1) / Math.max(1, l.exercises.length));
          const pct = s.avgHr / maxHr;
          if (pct < 0.7) hrMinEasy += m;
          else if (pct < 0.8) hrMinMod += m;
          else hrMinHard += m;
        });
      });

      if (usedSetHr) {
        const roundedSum = Math.round(hrMinEasy + hrMinMod + hrMinHard);
        totalMin28 += roundedSum;
        zEasy += Math.round(hrMinEasy);
        zMod += Math.round(hrMinMod);
        zHard += Math.round(hrMinHard);
      } else {
        const min = l.durationMinutes || 0;
        totalMin28 += min;
        const r = l.rpe || 6;
        if (r <= 5) zEasy += min;
        else if (r <= 7) zMod += min;
        else zHard += min;
      }
    });
    const zDenom = Math.max(1, zEasy + zMod + zHard);

    return {
      goal,
      isEstimated: !hasHr,
      kpis: [
        {
          label: '本周 sRPE',
          value: String(Math.round(load7)),
          accent: true,
          hint: 'Foster 训练负荷 = 训练时长（分）× 体感强度 RPE，用于衡量心肺与整体压力。',
        },
        {
          label: 'ACWR 比值',
          value: acwr > 0 ? formatNum(acwr, 2) : '-',
          hint: '急性/慢性负荷比（本周负荷÷近4周周均）。0.8–1.3 较稳妥，超过 1.5 注意过度疲劳。',
        },
        {
          label: '28天时长',
          value: String(totalMin28),
          unit: '分',
          hint: '近 28 天累计训练时长总和。',
        },
      ],
      barsTitle: hasHr ? '心率区间分布' : '强度区间分布 (80/20 参考)',
      barsHint: hasHr
        ? '按录入的平均心率占最大心率比例自动划分为 Zone 1–5 区间。'
        : '尚未录入心率，暂按 RPE 估算分布；建议约 80% 为低强度打基础。',
      bars: [
        { id: 'c_easy', label: '低强度 Zone 1–2', valueText: `${zEasy} 分`, percent: Math.round((zEasy / zDenom) * 100), tone: 'pale' },
        { id: 'c_mod', label: '中等 Zone 3', valueText: `${zMod} 分`, percent: Math.round((zMod / zDenom) * 100), tone: 'mid' },
        { id: 'c_hard', label: '高强度 Zone 4–5', valueText: `${zHard} 分`, percent: Math.round((zHard / zDenom) * 100), tone: 'deep' },
      ],
      movements,
    };
  }

  // MOBILITY
  const mobLogs28 = last28Logs.filter((l) =>
    l.exercises.some((ex) => ex.category === 'PILATES_STRETCH' || /拉伸|普拉提|放松|呼吸/.test(ex.exerciseName))
  );
  const effectiveLogs = mobLogs28.length > 0 ? mobLogs28 : last28Logs;
  let totalMobMinutes = 0;
  let leftSec = 0;
  let rightSec = 0;
  let painSetsTotal = 0;
  let painFreeSets = 0;

  effectiveLogs.forEach((l) => {
    const mobEx = l.exercises.filter(
      (ex) => ex.category === 'PILATES_STRETCH' || /拉伸|普拉提|放松|呼吸/.test(ex.exerciseName)
    );
    let loggedSecForLog = 0;
    l.exercises.forEach((ex) => {
      ex.sets.forEach((s) => {
        if (!s.completed) return;
        const sec = s.durationSeconds || 0;
        if (s.side === 'L') leftSec += sec > 0 ? sec : 30;
        else if (s.side === 'R') rightSec += sec > 0 ? sec : 30;
        if (s.painScore !== undefined) {
          painSetsTotal += 1;
          if (s.painScore <= 2) painFreeSets += 1;
        }
        if (ex.category === 'PILATES_STRETCH' || /拉伸|普拉提|放松|呼吸/.test(ex.exerciseName)) {
          loggedSecForLog += sec;
        }
      });
    });
    if (loggedSecForLog > 0) {
      totalMobMinutes += Math.round(loggedSecForLog / 60);
    } else if (mobEx.length > 0) {
      totalMobMinutes += Math.round((l.durationMinutes || 0) * (mobEx.length / Math.max(1, l.exercises.length)));
    }
  });

  const mobStreak = computeStreakDays(effectiveLogs.map((l) => l.date));
  const bars: GoalBarItem[] = [
    {
      id: 'm_freq',
      label: '28天打卡',
      valueText: `${mobLogs28.length} 次`,
      percent: Math.min(100, Math.round((mobLogs28.length / 16) * 100)),
      tone: 'deep',
    },
    {
      id: 'm_tut',
      label: '有效停留',
      valueText: `${totalMobMinutes} 分`,
      percent: Math.min(100, Math.round((totalMobMinutes / 240) * 100)),
      tone: 'mid',
    },
  ];
  if (hasSide && (leftSec > 0 || rightSec > 0)) {
    const symPct =
      Math.max(leftSec, rightSec) > 0
        ? Math.round((Math.min(leftSec, rightSec) / Math.max(leftSec, rightSec)) * 100)
        : 100;
    bars.push({
      id: 'm_sym',
      label: '左右对称度',
      valueText: `${symPct}%`,
      percent: symPct,
      tone: 'soft',
    });
  }
  if (hasPain && painSetsTotal > 0) {
    const freePct = Math.round((painFreeSets / painSetsTotal) * 100);
    bars.push({
      id: 'm_pain',
      label: '无痛占比',
      valueText: `${freePct}%`,
      percent: freePct,
      tone: 'pale',
    });
  }

  return {
    goal,
    isEstimated: !hasSide && !hasPain,
    kpis: [
      {
        label: '28天频次',
        value: String(mobLogs28.length),
        unit: '次',
        accent: true,
        hint: '近 28 天包含拉伸、普拉提、呼吸或放松类动作的打卡次数。',
      },
      {
        label: '停留时长',
        value: String(totalMobMinutes),
        unit: '分',
        hint: '优先按单组保持秒数累计，未录秒数时按课程时长比例估算。',
      },
      {
        label: '连击节奏',
        value: String(mobStreak),
        unit: '天',
        hint: '近期连续完成活动度或恢复练习的天数。',
      },
    ],
    barsTitle: '控制与一致性',
    barsHint: '记录左右侧与不适度后，会自动计算两侧时长对称度与无痛组占比。',
    bars,
    movements,
  };
}

export interface ExerciseHistorySnapshot {
  bestValue: number;
  bestDisplay: string;
  metricLabel: string;
  prCount: number;
  sessionCount: number;
  history: MovementHistoryPoint[];
}

export function computeExerciseHistory(
  exerciseId: string,
  exerciseName: string,
  logs: WorkoutLog[]
): ExerciseHistorySnapshot {
  const normName = exerciseName.trim().toLowerCase();
  const sortedLogs = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const rawPoints: MovementHistoryPoint[] = [];
  let hasWeight = false;
  let hasDuration = false;
  let hasDistance = false;

  sortedLogs.forEach((log) => {
    log.exercises.forEach((ex) => {
      const idMatch = ex.exerciseId && exerciseId && ex.exerciseId === exerciseId;
      const nameMatch = ex.exerciseName.trim().toLowerCase() === normName;
      if (!idMatch && !nameMatch) return;

      const done = ex.sets.filter((s) => s.completed);
      if (done.length === 0) return;
      const working = done.filter((s) => s.setType !== 'WARMUP');
      const evalSets = working.length > 0 ? working : done;

      const topWeight = Math.max(...evalSets.map((s) => s.weightKg || 0), 0);
      const topReps = Math.max(...evalSets.map((s) => s.reps || 0), 0);
      const totalReps = evalSets.reduce((sum, s) => sum + (s.reps || 0), 0);
      const totalVol = evalSets.reduce((sum, s) => sum + (s.weightKg || 0) * (s.reps || 0), 0);
      const totalSec = evalSets.reduce((sum, s) => sum + (s.durationSeconds || 0), 0);
      const totalDist = evalSets.reduce((sum, s) => sum + (s.distanceKm || 0), 0);

      if (topWeight > 0) hasWeight = true;
      if (totalSec > 0) hasDuration = true;
      if (totalDist > 0) hasDistance = true;

      let metricValue = 0;
      let summary = '';
      if (totalDist > 0) {
        metricValue = totalDist;
        summary = `${formatNum(totalDist, 1)} km`;
      } else if (topWeight > 0) {
        const heavy = evalSets.filter((s) => s.weightKg > 0 && s.reps > 0 && s.reps <= 10);
        metricValue =
          heavy.length > 0
            ? Math.max(...heavy.map((s) => estimateEpley1RM(s.weightKg, s.reps)))
            : topWeight;
        summary = `${formatNum(topWeight)}kg × ${topReps}`;
      } else if (totalSec > 0) {
        metricValue = totalSec;
        summary = totalSec >= 60 ? `${formatNum(totalSec / 60, 1)} 分` : `${Math.round(totalSec)} 秒`;
      } else {
        metricValue = totalReps;
        summary = `${totalReps} 次`;
      }

      if (metricValue <= 0) return;

      rawPoints.push({
        date: log.date,
        metricValue: Number(metricValue.toFixed(1)),
        weightKg: topWeight,
        reps: topReps,
        sets: evalSets.length,
        volumeKg: Math.round(totalVol),
        durationMinutes: Math.max(1, Math.round((totalSec > 0 ? totalSec / 60 : log.durationMinutes / Math.max(1, log.exercises.length)))),
        rpe: log.rpe || 6,
        summary,
      });
    });
  });

  let runningBest = 0;
  let prCount = 0;
  const marked = rawPoints.map((pt) => {
    if (pt.metricValue > runningBest) {
      runningBest = pt.metricValue;
      prCount += 1;
      return { ...pt, isPr: true };
    }
    return { ...pt, isPr: false };
  });

  const metricLabel = hasDistance ? '距离' : hasWeight ? 'e1RM' : hasDuration ? '时长' : '次数';
  const bestDisplay =
    runningBest <= 0
      ? '-'
      : hasDistance
      ? `${formatNum(runningBest, 1)} km`
      : hasWeight
      ? `${formatNum(runningBest, runningBest >= 20 ? 0 : 1)} kg`
      : hasDuration
      ? runningBest >= 60
        ? `${formatNum(runningBest / 60, 1)} 分`
        : `${Math.round(runningBest)} 秒`
      : `${Math.round(runningBest)} 次`;

  return {
    bestValue: runningBest,
    bestDisplay,
    metricLabel,
    prCount,
    sessionCount: marked.length,
    history: [...marked].reverse(),
  };
}
