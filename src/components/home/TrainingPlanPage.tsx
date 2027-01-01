import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  BodyGender,
  ExerciseItem,
  LoggedExercise,
  LoggedSet,
  PlanDay,
  PlanExercise,
  TrainingGoalType,
  WeightBasis,
  WorkoutLog,
  WorkoutMood,
  WorkoutPlan,
} from '../../types';
import { TRAINING_GOALS } from '../../utils/trainingAnalytics';
import { MOOD_OPTIONS, getMoodKaomoji } from '../../data/moodOptions';
import { CheckInDanmaku } from '../common/CheckInDanmaku';
import {
  PINK_MODAL_BTN_PRIMARY_CLASS,
  PINK_MODAL_INPUT_CLASS,
  PinkFrameModal,
} from '../common/PinkFrameModal';
import { VINTAGE_STICKER_PRESETS } from '../../data/defaultExercises';
import {
  CARD_IMAGE_PALETTE,
  DayColorScheme,
  findPresetSchemeByImageUrl,
  getDayColorScheme,
} from '../../data/dayColors';
import { ExerciseDetailModal } from '../library/ExerciseDetailModal';
import { ExerciseFormModal } from '../library/ExerciseFormModal';
import { AddExerciseToDayModal } from '../plans/AddExerciseToDayModal';
import { BLUE_WHITE_DIFFUSED_STYLE, BLUE_WHITE_MESH_TOKEN } from './TarotDeckPage';
import { FloatingCrystalTimer, preloadCrystalTimerAssets } from './FloatingCrystalTimer';
import { playSfx } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/storage';
import {
  DiffusedPalette,
  extractDiffusedPaletteFromImage,
} from '../../utils/extractPalette';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';

interface InlineSetEntry {
  id: string;
  weightKg: number;
  reps: number;
  completed: boolean;
  setType?: 'WARMUP' | 'WORKING' | 'DROP';
  rpe?: number;
  rir?: number;
  restSecondsActual?: number;
  durationSeconds?: number;
  distanceKm?: number;
  avgHr?: number;
  side?: 'L' | 'R' | 'BOTH';
  qualityScore?: number;
  painScore?: number;
}

function resolveDayGoal(day: PlanDay | null): TrainingGoalType {
  if (!day) return 'HYPERTROPHY';
  if (day.goalType) return day.goalType;
  if (day.focusCategory === 'CARDIO') return 'CARDIO';
  if (day.focusCategory === 'PILATES_STRETCH') return 'MOBILITY';
  return 'HYPERTROPHY';
}

function parseDurationSeconds(repsText?: string): number {
  if (!repsText) return 60;
  const minMatch = repsText.match(/(\d+(?:\.\d+)?)\s*分/);
  if (minMatch) return Math.max(10, Math.round(parseFloat(minMatch[1]) * 60));
  const secMatch = repsText.match(/(\d+)\s*秒/);
  if (secMatch) return Math.max(5, parseInt(secMatch[1], 10));
  return 45;
}

function resolveHeroTheme(day: PlanDay, dayIndex: number): DayColorScheme {
  const matchedPreset =
    findPresetSchemeByImageUrl(day.customHeroImage) ||
    findPresetSchemeByImageUrl(day.customCardImage);
  if (matchedPreset) return matchedPreset;
  return getDayColorScheme(day.colorKey ?? dayIndex);
}

function getCleanDayLabel(dayName: string): string {
  const parts = dayName.split(/[—\-]/);
  return (parts.length > 1 ? parts.slice(1).join(' ').trim() : dayName).trim();
}

function parseDefaultReps(repsText?: string): number {
  if (!repsText) return 10;
  const match = repsText.match(/×\s*(\d+)/) || repsText.match(/(\d+)\s*次/) || repsText.match(/(\d+)/);
  const num = match ? parseInt(match[1], 10) : 10;
  return Number.isNaN(num) || num <= 0 ? 10 : num;
}

function formatTimer(secs: number): string {
  const mins = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const WEIGHT_BASIS_OPTIONS: Array<{ value: WeightBasis; label: string }> = [
  { value: 'TOTAL', label: '含杆总重' },
  { value: 'PLATE', label: '仅计加片' },
  { value: 'PER_SIDE', label: '单侧重量' },
  { value: 'ASSISTED', label: '辅助减重' },
];

function inferWeightBasis(pEx: PlanExercise, exDetail?: ExerciseItem): WeightBasis {
  if (pEx.weightBasis) return pEx.weightBasis;
  const text = `${exDetail?.name || ''} ${exDetail?.equipment || ''} ${pEx.customNotes || ''}`;
  if (/辅助/.test(text)) return 'ASSISTED';
  if (/哑铃|单臂|单腿|单侧|壶铃/.test(text)) return 'PER_SIDE';
  if (/悍马|T杠|挂片|加片/.test(text)) return 'PLATE';
  return 'TOTAL';
}

function getWeightBasisLabel(basis: WeightBasis): string {
  return WEIGHT_BASIS_OPTIONS.find((opt) => opt.value === basis)?.label || '含杆总重';
}

function splitRepsValueAndUnit(repsText?: string): { value: string; unit: '次' | '秒' } {
  const raw = (repsText || '').trim();
  const isSec = /秒/.test(raw);
  const cleaned = raw.replace(/\s*(次|秒)\s*$/g, '').trim();
  return { value: cleaned, unit: isSec ? '秒' : '次' };
}

interface TrainingPlanPageProps {
  activePlan: WorkoutPlan;
  dayId: string;
  exercises: ExerciseItem[];
  workoutLogs?: WorkoutLog[];
  bodyGender?: BodyGender;
  onUpdatePlan: (plan: WorkoutPlan) => void;
  onAddExercise: (exercise: ExerciseItem) => void;
  onUpdateExercise: (exercise: ExerciseItem) => void;
  onDeleteExercise: (id: string) => void;
  onEnsureExerciseSaved: (exercise: ExerciseItem) => void;
  onFinishWorkoutLog: (log: WorkoutLog) => void;
  onBack: () => void;
}

export const TrainingPlanPage: React.FC<TrainingPlanPageProps> = ({
  activePlan,
  dayId,
  exercises,
  workoutLogs,
  bodyGender = 'female',
  onUpdatePlan,
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onEnsureExerciseSaved,
  onFinishWorkoutLog,
  onBack,
}) => {
  const planDays = activePlan?.days || [];
  const dayIndex = planDays.findIndex((d) => d.id === dayId);
  const currentDay = dayIndex >= 0 ? planDays[dayIndex] : null;

  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null);
  const [previewExternal, setPreviewExternal] = useState<ExerciseItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseItem | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isBgPickerOpen, setIsBgPickerOpen] = useState(false);
  const [failedThumbIds, setFailedThumbIds] = useState<Record<string, boolean>>({});

  // Inline live training session state (no popup modal)
  const [isSessionActive, setIsSessionActive] = useState(false);
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sessionSets, setSessionSets] = useState<Record<string, InlineSetEntry[]>>({});

  // Rest countdown timer state (plays sounds during final 10 seconds)
  const [restRemaining, setRestRemaining] = useState<number | null>(null);
  const [activeRestTarget, setActiveRestTarget] = useState<{
    rowKey: string;
    setId: string;
  } | null>(null);
  const lastCompletedAtRef = useRef<number | null>(null);
  const [extractedPalettes, setExtractedPalettes] = useState<
    Record<string, DiffusedPalette>
  >({});
  const [openWeightBasisIdx, setOpenWeightBasisIdx] = useState<number | null>(null);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const [isEditingSubtitle, setIsEditingSubtitle] = useState(false);
  const [subtitleDraft, setSubtitleDraft] = useState('');

  // Finish check-in modal & danmaku state
  const [isFinishModalOpen, setIsFinishModalOpen] = useState(false);
  const [finishMood, setFinishMood] = useState<WorkoutMood>('VIBRANT');
  const [finishRpe, setFinishRpe] = useState(7.5);
  const [finishNotes, setFinishNotes] = useState('');
  const [danmakuPayload, setDanmakuPayload] = useState<{
    visible: boolean;
    dayLabel: string;
    kaomoji: string;
    volumeKg: number;
    completedSets: number;
  }>({ visible: false, dayLabel: '', kaomoji: MOOD_OPTIONS[0].kaomoji, volumeKg: 0, completedSets: 0 });

  const safeTheme = useMemo(
    () => (currentDay ? resolveHeroTheme(currentDay, dayIndex) : getDayColorScheme(0)),
    [currentDay, dayIndex]
  );
  const safePresetMatch = useMemo(
    () =>
      currentDay
        ? findPresetSchemeByImageUrl(currentDay.customHeroImage) ||
          findPresetSchemeByImageUrl(currentDay.customCardImage)
        : undefined,
    [currentDay]
  );
  const safeIsExternalCustom = Boolean(currentDay?.customHeroImage && !safePresetMatch);
  const safeHeroImage = currentDay
    ? safeIsExternalCustom
      ? currentDay.customHeroImage!
      : safeTheme.heroUrl
    : '';
  const safeFallbackPalette = useMemo<DiffusedPalette>(
    () =>
      safeHeroImage === BLUE_WHITE_MESH_TOKEN
        ? {
            base: '#9BC1E6',
            baseEnd: '#86B1DC',
            orbA: 'rgba(204, 230, 252, 0.78)',
            orbB: 'rgba(154, 198, 240, 0.70)',
            orbC: 'rgba(222, 240, 255, 0.68)',
          }
        : {
            base: safeTheme.solid,
            baseEnd: safeTheme.accent,
            orbA: safeTheme.surface.replace(/[\d.]+\)$/, '0.72)'),
            orbB: safeTheme.border.replace(/[\d.]+\)$/, '0.64)'),
            orbC: safeTheme.shadow.replace(/[\d.]+\)$/, '0.58)'),
          },
    [safeHeroImage, safeTheme]
  );

  useEffect(() => {
    preloadCrystalTimerAssets();
  }, []);

  useEffect(() => {
    if (!safeHeroImage || safeHeroImage === BLUE_WHITE_MESH_TOKEN) return;
    if (extractedPalettes[safeHeroImage]) return;
    let cancelled = false;
    extractDiffusedPaletteFromImage(safeHeroImage, safeFallbackPalette).then((palette) => {
      if (!cancelled) {
        setExtractedPalettes((prev) =>
          prev[safeHeroImage] ? prev : { ...prev, [safeHeroImage]: palette }
        );
      }
    });
    return () => {
      cancelled = true;
    };
  }, [safeHeroImage, safeFallbackPalette, extractedPalettes]);

  const exerciseMap = useMemo(() => {
    const map = new Map<string, ExerciseItem>();
    exercises.forEach((ex) => map.set(ex.id, ex));
    return map;
  }, [exercises]);

  const activeDetailExercise = useMemo(() => {
    if (selectedExerciseId) {
      return exerciseMap.get(selectedExerciseId) || previewExternal;
    }
    return previewExternal;
  }, [selectedExerciseId, exerciseMap, previewExternal]);

  // Reset inline session when switching day card
  useEffect(() => {
    setIsSessionActive(false);
    setIsTimerRunning(false);
    setElapsedSeconds(0);
    setRestRemaining(null);
    setActiveRestTarget(null);
    setSessionSets({});
    setIsEditingTitle(false);
    setIsEditingSubtitle(false);
    lastCompletedAtRef.current = null;
  }, [dayId]);

  // Session elapsed timer
  useEffect(() => {
    if (!isSessionActive || !isTimerRunning) return undefined;
    const timer = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isSessionActive, isTimerRunning]);

  // Rest countdown timer with final 10-second audio countdown
  useEffect(() => {
    if (restRemaining === null || restRemaining <= 0) return undefined;
    const timer = setTimeout(() => {
      const next = restRemaining - 1;
      if (next <= 0) {
        playSfx('rest_done');
        triggerHaptic('medium');
        setRestRemaining(null);
        setActiveRestTarget(null);
      } else {
        if (next <= 10) {
          playSfx(next <= 3 ? 'countdown_urgent' : 'countdown_tick');
          if (next <= 3) triggerHaptic('light');
        }
        setRestRemaining(next);
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [restRemaining]);

  const effectiveGoal = useMemo(() => resolveDayGoal(currentDay), [currentDay]);
  const effectiveGoalMeta = useMemo(
    () => TRAINING_GOALS.find((g) => g.id === effectiveGoal) || TRAINING_GOALS[2],
    [effectiveGoal]
  );

  const sessionStats = useMemo(() => {
    let completedSets = 0;
    let totalSets = 0;
    let volumeKg = 0;
    let totalDurationSec = 0;
    let totalDistanceKm = 0;
    Object.values(sessionSets).forEach((list) => {
      totalSets += list.length;
      list.forEach((s) => {
        if (s.completed) {
          completedSets += 1;
          if (s.weightKg > 0 && s.reps > 0) {
            volumeKg += s.weightKg * s.reps;
          }
          if (s.durationSeconds && s.durationSeconds > 0) {
            totalDurationSec += s.durationSeconds;
          }
          if (s.distanceKm && s.distanceKm > 0) {
            totalDistanceKm += s.distanceKm;
          }
        }
      });
    });
    return {
      completedSets,
      totalSets,
      volumeKg: Math.round(volumeKg),
      totalDurationSec,
      totalDistanceKm: Number(totalDistanceKm.toFixed(1)),
    };
  }, [sessionSets]);

  if (!currentDay) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 lg-canvas">
        <button
          type="button"
          onClick={onBack}
          className="lg-glass lg-glass-clear px-4 py-2 rounded-full text-xs font-bold text-[#9F2353]"
        >
          返回卡组
        </button>
      </div>
    );
  }

  const theme = resolveHeroTheme(currentDay, dayIndex);
  const presetMatch =
    findPresetSchemeByImageUrl(currentDay.customHeroImage) ||
    findPresetSchemeByImageUrl(currentDay.customCardImage);
  const isExternalCustomHero = Boolean(currentDay.customHeroImage && !presetMatch);
  const activeHeroImage = isExternalCustomHero ? currentDay.customHeroImage! : theme.heroUrl;
  const isBlueWhiteMesh = activeHeroImage === BLUE_WHITE_MESH_TOKEN;
  const cleanTitle = getCleanDayLabel(currentDay.dayName);

  const buildRowKey = (exerciseId: string, exIdx: number) => `${exerciseId}_${exIdx}`;

  const createInitialSets = (
    item: PlanDay['exercises'][number],
    rowKey: string
  ): InlineSetEntry[] => {
    const exMeta = exerciseMap.get(item.exerciseId);
    const setsCount = Math.max(1, item.sets || exMeta?.defaultSets || 3);
    const defaultWeight = item.weightKg ?? exMeta?.defaultWeightKg ?? 0;
    const defaultReps = parseDefaultReps(item.reps || exMeta?.defaultReps);
    const defaultDurationSec =
      effectiveGoal === 'CARDIO'
        ? Math.max(60, parseDurationSeconds(item.reps || exMeta?.defaultReps))
        : effectiveGoal === 'MOBILITY'
        ? parseDurationSeconds(item.reps || exMeta?.defaultReps)
        : undefined;
    return Array.from({ length: setsCount }, (_, sIdx) => ({
      id: `${rowKey}_s_${sIdx}_${Date.now()}`,
      weightKg: defaultWeight,
      reps: defaultReps,
      completed: false,
      setType: 'WORKING',
      durationSeconds: defaultDurationSec,
      side: effectiveGoal === 'MOBILITY' ? 'BOTH' : undefined,
    }));
  };

  const handleStartInlineSession = () => {
    playSfx('star_wand');
    triggerHaptic('medium');
    const nextSets: Record<string, InlineSetEntry[]> = {};
    currentDay.exercises.forEach((item, exIdx) => {
      const key = buildRowKey(item.exerciseId, exIdx);
      nextSets[key] = createInitialSets(item, key);
    });
    setSessionSets(nextSets);
    setElapsedSeconds(0);
    setIsTimerRunning(true);
    setIsSessionActive(true);
    setRestRemaining(null);
    setActiveRestTarget(null);
    lastCompletedAtRef.current = null;
  };

  const handleToggleTimerPause = () => {
    playSfx('tap');
    triggerHaptic('light');
    setIsTimerRunning((running) => !running);
  };

  const handleUpdateSetField = (
    rowKey: string,
    setId: string,
    field: 'weightKg' | 'reps' | 'rpe' | 'rir' | 'restSecondsActual' | 'durationSeconds' | 'distanceKm' | 'avgHr' | 'qualityScore' | 'painScore',
    raw: string
  ) => {
    const isOptional = field !== 'weightKg' && field !== 'reps';
    if (isOptional && raw.trim() === '') {
      setSessionSets((prev) => ({
        ...prev,
        [rowKey]: (prev[rowKey] || []).map((s) =>
          s.id === setId ? { ...s, [field]: undefined } : s
        ),
      }));
      return;
    }
    const isFloat = field === 'weightKg' || field === 'rpe' || field === 'distanceKm';
    const parsed = isFloat ? parseFloat(raw) : parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      if (isOptional) return;
      setSessionSets((prev) => ({
        ...prev,
        [rowKey]: (prev[rowKey] || []).map((s) =>
          s.id === setId ? { ...s, [field]: 0 } : s
        ),
      }));
      return;
    }
    let value = Math.max(0, parsed);
    if (field === 'rpe' || field === 'painScore') value = Math.min(10, value);
    if (field === 'rir') value = Math.min(10, value);
    if (field === 'qualityScore') value = Math.min(5, Math.max(1, value));
    if (field === 'avgHr') value = Math.min(230, value);
    setSessionSets((prev) => ({
      ...prev,
      [rowKey]: (prev[rowKey] || []).map((s) =>
        s.id === setId ? { ...s, [field]: value } : s
      ),
    }));
  };

  const handleCycleSetType = (rowKey: string, setId: string) => {
    playSfx('tap');
    setSessionSets((prev) => ({
      ...prev,
      [rowKey]: (prev[rowKey] || []).map((s) => {
        if (s.id !== setId) return s;
        const curr = s.setType || 'WORKING';
        const next: InlineSetEntry['setType'] =
          curr === 'WORKING' ? 'WARMUP' : curr === 'WARMUP' ? 'DROP' : 'WORKING';
        return { ...s, setType: next };
      }),
    }));
  };

  const handleCycleSetSide = (rowKey: string, setId: string) => {
    playSfx('tap');
    setSessionSets((prev) => ({
      ...prev,
      [rowKey]: (prev[rowKey] || []).map((s) => {
        if (s.id !== setId) return s;
        const curr = s.side || 'BOTH';
        const next: InlineSetEntry['side'] = curr === 'BOTH' ? 'L' : curr === 'L' ? 'R' : 'BOTH';
        return { ...s, side: next };
      }),
    }));
  };

  const handleToggleSetCompleted = (
    rowKey: string,
    setId: string,
    restSeconds: number
  ) => {
    const currentList = sessionSets[rowKey] || [];
    const target = currentList.find((s) => s.id === setId);
    if (!target) return;
    const willComplete = !target.completed;
    const now = Date.now();
    const autoRestSec =
      willComplete &&
      target.restSecondsActual === undefined &&
      lastCompletedAtRef.current !== null &&
      now - lastCompletedAtRef.current <= 600_000
        ? Math.max(5, Math.round((now - lastCompletedAtRef.current) / 1000))
        : undefined;

    setSessionSets((prev) => ({
      ...prev,
      [rowKey]: (prev[rowKey] || []).map((s) =>
        s.id === setId
          ? {
              ...s,
              completed: willComplete,
              ...(autoRestSec !== undefined ? { restSecondsActual: autoRestSec } : {}),
            }
          : s
      ),
    }));
    if (willComplete) {
      lastCompletedAtRef.current = now;
      playSfx('check_on');
      triggerHaptic('light');
      setRestRemaining(Math.max(5, restSeconds || 60));
      setActiveRestTarget({ rowKey, setId });
    } else {
      playSfx('check_off');
      if (activeRestTarget?.rowKey === rowKey && activeRestTarget?.setId === setId) {
        setRestRemaining(null);
        setActiveRestTarget(null);
      }
    }
  };

  const handleAddSet = (rowKey: string, fallbackWeight: number, fallbackReps: number) => {
    playSfx('pop');
    triggerHaptic('light');
    setSessionSets((prev) => {
      const list = prev[rowKey] || [];
      const last = list[list.length - 1];
      const newSet: InlineSetEntry = {
        id: `${rowKey}_s_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        weightKg: last ? last.weightKg : fallbackWeight,
        reps: last ? last.reps : fallbackReps,
        setType: 'WORKING',
        durationSeconds: last?.durationSeconds,
        distanceKm: last?.distanceKm,
        avgHr: last?.avgHr,
        side: last?.side,
        completed: false,
      };
      return { ...prev, [rowKey]: [...list, newSet] };
    });
  };

  const handleDeleteSet = (rowKey: string, setId: string) => {
    playSfx('delete');
    triggerHaptic('light');
    if (activeRestTarget?.rowKey === rowKey && activeRestTarget?.setId === setId) {
      setRestRemaining(null);
      setActiveRestTarget(null);
    }
    setSessionSets((prev) => ({
      ...prev,
      [rowKey]: (prev[rowKey] || []).filter((s) => s.id !== setId),
    }));
  };

  const defaultRestSeconds =
    currentDay.exercises[0]?.restSeconds ||
    exerciseMap.get(currentDay.exercises[0]?.exerciseId || '')?.restSeconds ||
    60;

  const handleAdjustRest = (deltaSeconds: number) => {
    const base = restRemaining !== null ? restRemaining : defaultRestSeconds;
    const next = Math.max(0, base + deltaSeconds);
    if (next === 0) {
      playSfx('rest_done');
      triggerHaptic('medium');
      setRestRemaining(null);
      setActiveRestTarget(null);
      return;
    }
    setRestRemaining(next);
  };

  const handleCompleteRest = () => {
    setRestRemaining(null);
    setActiveRestTarget(null);
  };

  const handleOpenFinishModal = () => {
    playSfx('expand');
    triggerHaptic('light');
    setIsTimerRunning(false);
    setRestRemaining(null);
    setActiveRestTarget(null);
    setIsFinishModalOpen(true);
  };

  const handleConfirmFinishSession = (saveLog = true) => {
    const completedRows: LoggedExercise[] = [];
    let totalVolume = 0;

    currentDay.exercises.forEach((item, exIdx) => {
      const key = buildRowKey(item.exerciseId, exIdx);
      const exMeta = exerciseMap.get(item.exerciseId);
      const setsData = sessionSets[key] || [];
      const completed = setsData.filter((s) => s.completed);
      if (completed.length === 0) return;

      const loggedSets: LoggedSet[] = completed.map((s, sIdx) => {
        if (s.weightKg > 0 && s.reps > 0) {
          totalVolume += s.weightKg * s.reps;
        }
        const entry: LoggedSet = {
          setNumber: sIdx + 1,
          reps: s.reps,
          weightKg: s.weightKg,
          completed: true,
        };
        if (s.setType && s.setType !== 'WORKING') entry.setType = s.setType;
        if (s.rpe !== undefined) entry.rpe = s.rpe;
        if (s.rir !== undefined) entry.rir = s.rir;
        if (s.restSecondsActual !== undefined) entry.restSecondsActual = s.restSecondsActual;
        if (s.durationSeconds !== undefined) entry.durationSeconds = s.durationSeconds;
        if (s.distanceKm !== undefined) entry.distanceKm = s.distanceKm;
        if (s.avgHr !== undefined) entry.avgHr = s.avgHr;
        if (s.side !== undefined) entry.side = s.side;
        if (s.qualityScore !== undefined) entry.qualityScore = s.qualityScore;
        if (s.painScore !== undefined) entry.painScore = s.painScore;
        return entry;
      });

      completedRows.push({
        exerciseId: item.exerciseId,
        exerciseName: exMeta?.name || '训练动作',
        category: exMeta?.category || currentDay.focusCategory || 'CORE',
        sets: loggedSets,
      });
    });

    const chosenKaomoji = getMoodKaomoji(finishMood);
    const roundedVolume = Math.round(totalVolume);
    const totalDoneSets = completedRows.reduce((acc, row) => acc + row.sets.length, 0);

    if (saveLog && completedRows.length > 0) {
      const now = new Date();
      const localDateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(now.getDate()).padStart(2, '0')}`;

      onFinishWorkoutLog({
        id: `log_${Date.now()}`,
        date: localDateStr,
        planName: activePlan.name,
        dayId: currentDay.id,
        dayColorKey: currentDay.colorKey,
        dayName: currentDay.dayName,
        goalType: resolveDayGoal(currentDay),
        durationMinutes: Math.max(1, Math.round(elapsedSeconds / 60)),
        totalVolumeKg: roundedVolume,
        exercises: completedRows,
        rpe: finishRpe,
        mood: finishMood,
        reflectionNotes: finishNotes.trim() || undefined,
        stampIcon: chosenKaomoji,
      });
    }

    if (saveLog) {
      playSfx('celebrate');
      triggerHaptic('success');
      confetti({
        particleCount: 72,
        spread: 66,
        origin: { y: 0.58 },
        colors: ['#D56989', '#EA9CAF', '#C2DC80', '#FCEEF4', '#FFD1DC'],
      });
      setDanmakuPayload({
        visible: true,
        dayLabel: cleanTitle,
        kaomoji: chosenKaomoji,
        volumeKg: roundedVolume,
        completedSets: totalDoneSets,
      });
    } else {
      playSfx('close');
    }

    setIsFinishModalOpen(false);
    setFinishNotes('');
    setIsSessionActive(false);
    setIsTimerRunning(false);
    setElapsedSeconds(0);
    setRestRemaining(null);
    setActiveRestTarget(null);
    setSessionSets({});
  };

  const handleSelectCardPreset = (presetKey: string) => {
    const updatedDays = planDays.map((day) =>
      day.id === currentDay.id
        ? {
            ...day,
            colorKey: presetKey,
            customHeroImage: undefined,
            customCardImage: undefined,
          }
        : day
    );
    onUpdatePlan({
      ...activePlan,
      days: updatedDays,
      updatedAt: new Date().toISOString(),
    });
    playSfx('card');
    triggerHaptic('light');
    setIsBgPickerOpen(false);
  };

  const handleSelectDayGoal = (nextGoal: TrainingGoalType) => {
    const updatedDays = planDays.map((day) =>
      day.id === currentDay.id ? { ...day, goalType: nextGoal } : day
    );
    onUpdatePlan({
      ...activePlan,
      days: updatedDays,
      updatedAt: new Date().toISOString(),
    });
    playSfx('tap');
    triggerHaptic('light');
  };

  const handleSaveDayTitle = () => {
    const trimmed = titleDraft.trim();
    setIsEditingTitle(false);
    if (!trimmed) return;
    const prefixMatch = currentDay.dayName.match(/^(.*?[—\-]\s*)/);
    const nextDayName = prefixMatch ? `${prefixMatch[1]}${trimmed}` : trimmed;
    if (nextDayName === currentDay.dayName) return;
    const updatedDays = planDays.map((day) =>
      day.id === currentDay.id ? { ...day, dayName: nextDayName } : day
    );
    onUpdatePlan({
      ...activePlan,
      days: updatedDays,
      updatedAt: new Date().toISOString(),
    });
    playSfx('tap');
    triggerHaptic('light');
  };

  const handleSaveDaySubtitle = () => {
    const trimmed = subtitleDraft.trim();
    setIsEditingSubtitle(false);
    const nextSubtitle = trimmed || undefined;
    if (nextSubtitle === currentDay.subtitle) return;
    const updatedDays = planDays.map((day) =>
      day.id === currentDay.id ? { ...day, subtitle: nextSubtitle } : day
    );
    onUpdatePlan({
      ...activePlan,
      days: updatedDays,
      updatedAt: new Date().toISOString(),
    });
    playSfx('tap');
    triggerHaptic('light');
  };

  const handleUpdatePlanExerciseField = (
    exIdx: number,
    patch: Partial<PlanDay['exercises'][number]>
  ) => {
    const updatedDays = planDays.map((day) => {
      if (day.id !== currentDay.id) return day;
      const nextList = day.exercises.map((item, idx) =>
        idx === exIdx ? { ...item, ...patch } : item
      );
      return { ...day, exercises: nextList };
    });
    onUpdatePlan({
      ...activePlan,
      days: updatedDays,
      updatedAt: new Date().toISOString(),
    });
  };

  const openExerciseDetail = (ex: ExerciseItem) => {
    playSfx('pop');
    triggerHaptic('light');
    if (exerciseMap.has(ex.id)) {
      setSelectedExerciseId(ex.id);
      setPreviewExternal(null);
    } else {
      setSelectedExerciseId(null);
      setPreviewExternal(ex);
    }
  };

  const handleRemoveExerciseFromDay = (exIdx: number) => {
    playSfx('delete');
    const updatedDays = planDays.map((day) => {
      if (day.id !== currentDay.id) return day;
      const nextList = [...day.exercises];
      nextList.splice(exIdx, 1);
      return { ...day, exercises: nextList };
    });
    onUpdatePlan({
      ...activePlan,
      days: updatedDays,
      updatedAt: new Date().toISOString(),
    });
    if (isSessionActive) {
      const nextSets: Record<string, InlineSetEntry[]> = {};
      currentDay.exercises
        .filter((_, idx) => idx !== exIdx)
        .forEach((item, newIdx) => {
          const oldIdx = newIdx >= exIdx ? newIdx + 1 : newIdx;
          const oldKey = buildRowKey(item.exerciseId, oldIdx);
          const newKey = buildRowKey(item.exerciseId, newIdx);
          nextSets[newKey] = sessionSets[oldKey] || createInitialSets(item, newKey);
        });
      setSessionSets(nextSets);
    }
  };

  const handleAddExerciseToDay = (
    exercise: ExerciseItem,
    sets: number,
    reps: string,
    weightKg?: number
  ) => {
    onEnsureExerciseSaved(exercise);
    const newEntry = {
      exerciseId: exercise.id,
      sets,
      reps,
      weightKg,
      restSeconds: exercise.restSeconds || 60,
    };
    const nextIdx = currentDay.exercises.length;
    const updatedDays = planDays.map((day) => {
      if (day.id !== currentDay.id) return day;
      return {
        ...day,
        exercises: [...day.exercises, newEntry],
      };
    });
    onUpdatePlan({
      ...activePlan,
      days: updatedDays,
      updatedAt: new Date().toISOString(),
    });
    if (isSessionActive) {
      const newKey = buildRowKey(exercise.id, nextIdx);
      setSessionSets((prev) => ({
        ...prev,
        [newKey]: createInitialSets(newEntry, newKey),
      }));
    }
    playSfx('success');
    triggerHaptic('success');
  };

  const handleSaveExerciseForm = (exercise: ExerciseItem) => {
    if (editingExercise && exerciseMap.has(editingExercise.id)) {
      onUpdateExercise(exercise);
    } else {
      onAddExercise({ ...exercise, isCustom: true });
    }
    setEditingExercise(null);
    if (selectedExerciseId === exercise.id) {
      setPreviewExternal(null);
    }
  };

  const handleDeleteCurrentDay = () => {
    if (planDays.length <= 1) return;
    playSfx('delete');
    const remaining = planDays.filter((d) => d.id !== currentDay.id);
    onUpdatePlan({
      ...activePlan,
      days: remaining,
      updatedAt: new Date().toISOString(),
    });
    onBack();
  };

  const meshPalette = extractedPalettes[activeHeroImage] || safeFallbackPalette;

  return (
    <div
      className="relative min-h-[100dvh] w-full flex flex-col overflow-x-hidden lg-bounce-enter"
      style={{
        backgroundColor: meshPalette.base,
      }}
    >
      {/* Fixed full-viewport soft diffused aurora glow sampled from current card artwork */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          background: isBlueWhiteMesh
            ? `radial-gradient(88% 58% at 14% 48%, rgba(210, 232, 255, 0.78) 0%, transparent 72%),
               radial-gradient(86% 56% at 88% 56%, rgba(160, 202, 242, 0.72) 0%, transparent 74%),
               radial-gradient(92% 60% at 50% 78%, rgba(242, 248, 255, 0.44) 0%, transparent 70%),
               radial-gradient(98% 64% at 44% 96%, rgba(196, 226, 252, 0.66) 0%, transparent 78%),
               linear-gradient(180deg, #9EC3E8 0%, #8BB6DF 56%, #7FAAD6 100%)`
            : `radial-gradient(92% 60% at 10% 48%, ${meshPalette.orbA} 0%, transparent 72%),
               radial-gradient(88% 58% at 92% 54%, ${meshPalette.orbB} 0%, transparent 74%),
               radial-gradient(86% 52% at 52% 72%, rgba(255, 250, 252, 0.36) 0%, transparent 68%),
               radial-gradient(96% 66% at 22% 94%, ${meshPalette.orbC} 0%, transparent 76%),
               radial-gradient(94% 64% at 84% 96%, ${meshPalette.orbA} 0%, transparent 76%),
               linear-gradient(180deg, ${meshPalette.base} 0%, ${meshPalette.base} 46%, ${meshPalette.baseEnd} 100%)`,
          transition: 'background 250ms ease-out',
        }}
      />

      {/* Artwork layer pinned to top of scroll flow — melts seamlessly into diffused color field */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-[56dvh] min-h-[360px] max-h-[520px] overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.88) 62%, rgba(0,0,0,0.52) 76%, rgba(0,0,0,0.16) 90%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 50%, rgba(0,0,0,0.88) 62%, rgba(0,0,0,0.52) 76%, rgba(0,0,0,0.16) 90%, rgba(0,0,0,0) 100%)',
        }}
      >
        {isBlueWhiteMesh ? (
          <div className="w-full h-full" style={BLUE_WHITE_DIFFUSED_STYLE} />
        ) : (
          <img
            src={activeHeroImage}
            alt=""
            decoding="async"
            className="w-full h-full object-cover"
            style={{
              objectPosition: isExternalCustomHero ? '50% 24%' : theme.heroObjectPosition,
              transform:
                !isExternalCustomHero && theme.heroTranslateY
                  ? `translateY(${theme.heroTranslateY}) scale(1.04)`
                  : undefined,
            }}
          />
        )}
        {/* Gentle optical diffusion only across the melting bottom edge */}
        <div
          className="absolute inset-x-0 bottom-0 h-[44%]"
          style={{
            backdropFilter: 'blur(12px) saturate(118%)',
            WebkitBackdropFilter: 'blur(12px) saturate(118%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.55) 48%, rgba(0,0,0,1) 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, rgba(0,0,0,0.55) 48%, rgba(0,0,0,1) 100%)',
          }}
        />
      </div>

      {/* Fixed compact top navigation pills */}
      <header className="fixed inset-x-0 top-0 z-30 mx-auto w-full max-w-md flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] gap-2 pointer-events-none">
        <button
          type="button"
          onClick={() => {
            playSfx('close');
            onBack();
          }}
          style={{
            background: 'rgba(255, 255, 255, 0.16)',
            backdropFilter: 'blur(16px) saturate(155%)',
            WebkitBackdropFilter: 'blur(16px) saturate(155%)',
            borderColor: 'rgba(255, 255, 255, 0.42)',
            textShadow: '0 1px 4px rgba(20, 12, 24, 0.22)',
          }}
          className="pointer-events-auto lg-spring-btn border-[0.5px] flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer shrink-0"
        >
          <ChevronLeft className="w-4 h-4 text-white" />
          <span>卡组</span>
        </button>

        <div className="pointer-events-auto flex items-center gap-1.5 shrink-0">
          {!isSessionActive ? (
            <button
              type="button"
              onClick={handleStartInlineSession}
              style={{
                background: 'rgba(255, 255, 255, 0.20)',
                backdropFilter: 'blur(16px) saturate(155%)',
                WebkitBackdropFilter: 'blur(16px) saturate(155%)',
                borderColor: 'rgba(255, 255, 255, 0.48)',
                textShadow: '0 1px 4px rgba(20, 12, 24, 0.22)',
              }}
              className="lg-spring-btn border-[0.5px] flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>开始</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={handleToggleTimerPause}
                aria-label={isTimerRunning ? '暂停计时' : '继续计时'}
                style={{
                  background: 'rgba(255, 255, 255, 0.20)',
                  backdropFilter: 'blur(16px) saturate(155%)',
                  WebkitBackdropFilter: 'blur(16px) saturate(155%)',
                  borderColor: 'rgba(255, 255, 255, 0.48)',
                  textShadow: '0 1px 4px rgba(20, 12, 24, 0.22)',
                }}
                className="lg-spring-btn border-[0.5px] flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold text-white tabular-nums cursor-pointer"
              >
                {isTimerRunning ? (
                  <Pause className="w-3 h-3" />
                ) : (
                  <Play className="w-3 h-3 fill-current" />
                )}
                <span>{formatTimer(elapsedSeconds)}</span>
              </button>
              <button
                type="button"
                onClick={handleOpenFinishModal}
                style={{
                  background: 'rgba(255, 255, 255, 0.28)',
                  backdropFilter: 'blur(16px) saturate(155%)',
                  WebkitBackdropFilter: 'blur(16px) saturate(155%)',
                  borderColor: 'rgba(255, 255, 255, 0.62)',
                  textShadow: '0 1px 4px rgba(20, 12, 24, 0.22)',
                }}
                className="lg-spring-btn border-[0.5px] flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold text-white cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{sessionStats.completedSets > 0 ? '打卡' : '结束'}</span>
              </button>
            </>
          )}
        </div>
      </header>

      {/* Open unobstructed artwork area — clickable to choose card */}
      <div
        role="button"
        tabIndex={0}
        aria-label="选择卡片"
        onClick={() => {
          playSfx('pop');
          setIsBgPickerOpen(true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            playSfx('pop');
            setIsBgPickerOpen(true);
          }
        }}
        className="relative z-10 w-full shrink-0 cursor-pointer outline-none h-[50dvh] min-h-[320px] max-h-[464px]"
      />

      {/* Content starts cleanly where the artwork finishes dissolving into diffused color */}
      <main className="relative z-10 flex-1 w-full max-w-md mx-auto px-5 pt-2 pb-[max(3.5rem,env(safe-area-inset-bottom))] text-white">
        {isSessionActive && restRemaining !== null && (
          <FloatingCrystalTimer
            restRemaining={restRemaining}
            defaultSeconds={defaultRestSeconds}
            onAdjust={handleAdjustRest}
            onComplete={handleCompleteRest}
          />
        )}
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            {isEditingTitle && !isSessionActive ? (
              <input
                type="text"
                autoFocus
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onBlur={handleSaveDayTitle}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveDayTitle();
                  } else if (e.key === 'Escape') {
                    setIsEditingTitle(false);
                  }
                }}
                aria-label="编辑卡片名称"
                className="min-w-0 flex-1 max-w-[200px] rounded-[8px] border-[0.5px] border-white/55 bg-white/18 px-2 py-0.5 text-2xl font-bold tracking-tight text-white outline-none placeholder:text-white/55"
              />
            ) : (
              <h1
                role={!isSessionActive ? 'button' : undefined}
                tabIndex={!isSessionActive ? 0 : undefined}
                title={!isSessionActive ? '点击编辑名称' : undefined}
                onClick={() => {
                  if (isSessionActive) return;
                  playSfx('tap');
                  setTitleDraft(cleanTitle);
                  setIsEditingTitle(true);
                }}
                onKeyDown={(e) => {
                  if (isSessionActive) return;
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    playSfx('tap');
                    setTitleDraft(cleanTitle);
                    setIsEditingTitle(true);
                  }
                }}
                className={`text-2xl font-bold tracking-tight truncate text-white ${
                  !isSessionActive ? 'cursor-text active:opacity-75' : ''
                }`}
                style={{ textShadow: '0 1px 8px rgba(20, 12, 24, 0.22)' }}
              >
                {cleanTitle}
              </h1>
            )}
            <button
              type="button"
              onClick={() => {
                playSfx('pop');
                setIsBgPickerOpen(true);
              }}
              className="lg-spring-btn shrink-0 h-6 px-2.5 rounded-full border-[0.5px] border-white/38 bg-white/14 text-xs font-medium text-white/92 cursor-pointer"
              aria-label="切换训练目标"
            >
              {effectiveGoalMeta.shortLabel}
            </button>
          </div>
          <span
            className="text-base font-bold tabular-nums shrink-0 text-white/95"
            style={{ textShadow: '0 1px 6px rgba(20, 12, 24, 0.18)' }}
          >
            {isSessionActive
              ? effectiveGoal === 'CARDIO'
                ? `${sessionStats.completedSets}/${sessionStats.totalSets}  ${
                    sessionStats.totalDistanceKm > 0
                      ? `${sessionStats.totalDistanceKm} km`
                      : `${Math.round(sessionStats.totalDurationSec / 60)} 分`
                  }`
                : effectiveGoal === 'MOBILITY'
                ? `${sessionStats.completedSets}/${sessionStats.totalSets}  ${Math.round(
                    sessionStats.totalDurationSec / 60
                  )} 分`
                : `${sessionStats.completedSets}/${sessionStats.totalSets}  ${sessionStats.volumeKg} kg`
              : `${currentDay.exercises.length} 项`}
          </span>
        </div>

        {!isSessionActive && (
          isEditingSubtitle ? (
            <input
              type="text"
              autoFocus
              value={subtitleDraft}
              onChange={(e) => setSubtitleDraft(e.target.value)}
              onBlur={handleSaveDaySubtitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveDaySubtitle();
                } else if (e.key === 'Escape') {
                  setIsEditingSubtitle(false);
                }
              }}
              placeholder="输入备注"
              aria-label="编辑卡片备注"
              className="w-full mb-6 rounded-[8px] border-[0.5px] border-white/45 bg-white/16 px-2.5 py-1.5 text-xs leading-relaxed text-white placeholder:text-white/55 outline-none"
            />
          ) : (
            <p
              role="button"
              tabIndex={0}
              title="点击编辑备注"
              onClick={() => {
                playSfx('tap');
                setSubtitleDraft(currentDay.subtitle || '');
                setIsEditingSubtitle(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  playSfx('tap');
                  setSubtitleDraft(currentDay.subtitle || '');
                  setIsEditingSubtitle(true);
                }
              }}
              className={`text-xs mb-6 leading-relaxed cursor-text active:opacity-75 ${
                currentDay.subtitle ? 'text-white/80' : 'text-white/48'
              }`}
            >
              {currentDay.subtitle || '添加备注'}
            </p>
          )
        )}

        {currentDay.exercises.length === 0 ? (
          <div className="py-14 text-center text-sm text-white/75">
            暂无动作
          </div>
        ) : (
          <div className="space-y-6">
            {currentDay.exercises.map((pEx, exIdx) => {
              const exDetail = exerciseMap.get(pEx.exerciseId);
              const rowKey = buildRowKey(pEx.exerciseId, exIdx);
              const isSticker = Boolean(
                exDetail &&
                  VINTAGE_STICKER_PRESETS.some((s) => s.emoji === exDetail.coverImage)
              );
              const expandedSets = sessionSets[rowKey] || [];
              const exCompletedSets = expandedSets.filter((s) => s.completed).length;
              const exCompletedVolume = Math.round(
                expandedSets.reduce(
                  (sum, s) =>
                    s.completed && s.weightKg > 0 && s.reps > 0
                      ? sum + s.weightKg * s.reps
                      : sum,
                  0
                )
              );
              const exCompletedDurSec = expandedSets.reduce(
                (sum, s) => (s.completed && s.durationSeconds ? sum + s.durationSeconds : sum),
                0
              );
              const exCompletedDistKm = Number(
                expandedSets
                  .reduce((sum, s) => (s.completed && s.distanceKm ? sum + s.distanceKm : sum), 0)
                  .toFixed(1)
              );
              const exActiveSummary =
                effectiveGoal === 'CARDIO'
                  ? exCompletedDistKm > 0
                    ? `${exCompletedSets}/${expandedSets.length}  ${exCompletedDistKm} km`
                    : `${exCompletedSets}/${expandedSets.length}  ${Math.round(exCompletedDurSec / 60)} 分`
                  : effectiveGoal === 'MOBILITY'
                  ? `${exCompletedSets}/${expandedSets.length}  ${exCompletedDurSec} 秒`
                  : `${exCompletedSets}/${expandedSets.length}  ${exCompletedVolume} kg`;
              const restSeconds = pEx.restSeconds || exDetail?.restSeconds || 60;
              const { value: repsNumValue, unit: repsUnit } = splitRepsValueAndUnit(pEx.reps);
              const weightBasis = inferWeightBasis(pEx, exDetail);
              const weightBasisLabel = getWeightBasisLabel(weightBasis);
              const showWeightBasis =
                (pEx.weightKg ?? 0) > 0 ||
                Boolean(pEx.weightBasis) ||
                /杠铃|史密斯|哑铃|壶铃|器械|悍马|辅助|绳索|T杠/.test(
                  `${exDetail?.name || ''} ${exDetail?.equipment || ''}`
                );
              const isBasisOpen = openWeightBasisIdx === exIdx;

              return (
                <div key={rowKey} className="space-y-3">
                  {/* Exercise summary row */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      if (exDetail) openExerciseDetail(exDetail);
                    }}
                    onKeyDown={(e) => {
                      if ((e.key === 'Enter' || e.key === ' ') && exDetail) {
                        e.preventDefault();
                        openExerciseDetail(exDetail);
                      }
                    }}
                    className="py-1.5 flex items-center gap-4 cursor-pointer transition-opacity duration-200 active:opacity-65"
                  >
                    <div
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.16)',
                        borderColor: 'rgba(255, 255, 255, 0.34)',
                      }}
                      className="w-14 h-14 rounded-2xl border-[0.5px] overflow-hidden backdrop-blur-md flex items-center justify-center shrink-0"
                    >
                      {exDetail?.coverImage && !isSticker && !failedThumbIds[exDetail.id] ? (
                        <img
                          src={exDetail.coverImage}
                          alt={exDetail.name}
                          loading="lazy"
                          decoding="async"
                          className={`w-full h-full ${
                            exDetail.coverImage.includes('hasaneyldrm/exercises-dataset')
                              ? 'object-cover object-center bg-[#F4F4F4]'
                              : 'object-contain bg-white'
                          }`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedThumbIds((prev) => ({ ...prev, [exDetail.id]: true }))
                          }
                        />
                      ) : exDetail?.videoUrl &&
                        /\.(mp4|webm|mov)(\?.*)?$/i.test(exDetail.videoUrl) ? (
                        <video
                          src={`${exDetail.videoUrl}#t=0.5`}
                          muted
                          playsInline
                          preload="metadata"
                          className="w-full h-full object-cover bg-black"
                        />
                      ) : (
                        <span className="text-2xl">
                          {isSticker ? exDetail?.coverImage : '🎀'}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-base font-bold text-white truncate">
                        {exDetail?.name || '未知动作'}
                      </div>
                      <div className="text-xs truncate mt-1 tabular-nums text-white/80 flex items-center gap-2">
                        <span className="truncate">
                          {isSessionActive
                            ? exActiveSummary
                            : exDetail?.targetMuscle || exDetail?.equipment || ''}
                        </span>
                        {isSessionActive && effectiveGoal !== 'CARDIO' && effectiveGoal !== 'MOBILITY' && showWeightBasis && (
                          <span className="shrink-0 text-white/70">{weightBasisLabel}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {!isSessionActive && (
                        <>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleRemoveExerciseFromDay(exIdx);
                            }}
                            className="lg-spring-btn p-2 rounded-full text-white/70 hover:text-white cursor-pointer"
                            aria-label="删减动作"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          <ChevronRight className="w-4 h-4 text-white/65" />
                        </>
                      )}
                    </div>
                  </div>

                  {/* Per-card editable prescription strip (sets / reps / kg / rest) */}
                  {!isSessionActive && (
                    <div
                      style={{
                        backgroundColor: 'rgba(255, 255, 255, 0.14)',
                        backdropFilter: 'blur(18px) saturate(150%)',
                        WebkitBackdropFilter: 'blur(18px) saturate(150%)',
                        borderColor: 'rgba(255, 255, 255, 0.30)',
                      }}
                      className="rounded-2xl border-[0.5px] px-2.5 py-2 space-y-1.5"
                    >
                      <div className="grid grid-cols-4 gap-1.5">
                        <label className="flex items-center gap-1 min-w-0">
                          <input
                            type="number"
                            min="1"
                            max="20"
                            value={pEx.sets}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              handleUpdatePlanExerciseField(exIdx, {
                                sets: Number.isNaN(val) ? 1 : Math.max(1, Math.min(20, val)),
                              });
                            }}
                            aria-label="组数"
                            className="w-full min-w-0 h-8 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/28 text-center text-xs font-bold text-white tabular-nums focus:outline-hidden focus:bg-white/28"
                          />
                          <span className="text-xs text-white/80 shrink-0">组</span>
                        </label>

                        <div className="flex items-center gap-1 min-w-0">
                          <input
                            type="text"
                            inputMode="decimal"
                            value={repsNumValue}
                            onChange={(e) => {
                              const raw = e.target.value;
                              if (/秒/.test(raw)) {
                                const cleaned = raw.replace(/秒/g, '').trim();
                                handleUpdatePlanExerciseField(exIdx, {
                                  reps: cleaned ? `${cleaned}秒` : '',
                                });
                                return;
                              }
                              const cleaned = raw.replace(/次/g, '').trim();
                              handleUpdatePlanExerciseField(exIdx, {
                                reps: cleaned ? `${cleaned}${repsUnit}` : '',
                              });
                            }}
                            placeholder="8-12"
                            aria-label="次数或时长"
                            className="w-full min-w-0 h-8 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/28 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const nextUnit = repsUnit === '次' ? '秒' : '次';
                              handleUpdatePlanExerciseField(exIdx, {
                                reps: repsNumValue ? `${repsNumValue}${nextUnit}` : '',
                              });
                            }}
                            aria-label="切换次数或秒"
                            className="text-xs text-white/85 hover:text-white shrink-0 cursor-pointer"
                          >
                            {repsUnit}
                          </button>
                        </div>

                        <label className="flex items-center gap-1 min-w-0">
                          <input
                            type="number"
                            step="0.5"
                            min="0"
                            value={pEx.weightKg ?? ''}
                            placeholder="-"
                            onChange={(e) => {
                              const raw = e.target.value;
                              handleUpdatePlanExerciseField(exIdx, {
                                weightKg:
                                  raw.trim() === '' ? undefined : Math.max(0, parseFloat(raw) || 0),
                              });
                            }}
                            aria-label="重量"
                            className="w-full min-w-0 h-8 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/28 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                          />
                          <span className="text-xs text-white/80 shrink-0">kg</span>
                        </label>

                        <label className="flex items-center gap-1 min-w-0">
                          <input
                            type="number"
                            step="5"
                            min="0"
                            max="600"
                            value={pEx.restSeconds ?? 60}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              handleUpdatePlanExerciseField(exIdx, {
                                restSeconds: Number.isNaN(val)
                                  ? 0
                                  : Math.max(0, Math.min(600, val)),
                              });
                            }}
                            aria-label="休息秒数"
                            className="w-full min-w-0 h-8 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/28 text-center text-xs font-bold text-white tabular-nums focus:outline-hidden focus:bg-white/28"
                          />
                          <span className="text-xs text-white/80 shrink-0">s</span>
                        </label>
                      </div>

                      {showWeightBasis && (
                        <div className="border-t-[0.5px] border-white/16 pt-1.5">
                          {!isBasisOpen ? (
                            <div className="flex justify-end">
                              <button
                                type="button"
                                onClick={() => setOpenWeightBasisIdx(exIdx)}
                                className="text-xs text-white/80 hover:text-white transition-colors duration-[250ms] ease-out cursor-pointer"
                              >
                                {weightBasisLabel} ▾
                              </button>
                            </div>
                          ) : (
                            <div className="grid grid-cols-4 gap-1 transition-opacity duration-[250ms] ease-out">
                              {WEIGHT_BASIS_OPTIONS.map((opt) => {
                                const active = weightBasis === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => {
                                      handleUpdatePlanExerciseField(exIdx, {
                                        weightBasis: opt.value,
                                      });
                                      setOpenWeightBasisIdx(null);
                                    }}
                                    className={`h-7 rounded-lg text-xs border-[0.5px] transition-colors duration-[250ms] ease-out cursor-pointer ${
                                      active
                                        ? 'bg-white/28 border-white/50 text-white font-bold'
                                        : 'bg-white/10 border-white/20 text-white/75 hover:bg-white/20'
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Inline expanded translucent frosted glass set cards during active session */}
                  {isSessionActive && (
                    <div className="space-y-2.5">
                      {expandedSets.map((setItem, sIdx) => {
                        const setTag =
                          setItem.setType === 'WARMUP'
                            ? 'W'
                            : setItem.setType === 'DROP'
                            ? 'D'
                            : String(sIdx + 1);
                        const sideLabel =
                          setItem.side === 'L' ? '左' : setItem.side === 'R' ? '右' : '双';
                        const isCardioGoal = effectiveGoal === 'CARDIO';
                        const isMobilityGoal = effectiveGoal === 'MOBILITY';
                        return (
                          <div
                            key={setItem.id}
                            style={{
                              backgroundColor: setItem.completed
                                ? 'rgba(255, 255, 255, 0.28)'
                                : 'rgba(255, 255, 255, 0.14)',
                              backdropFilter: 'blur(20px) saturate(155%)',
                              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
                              borderColor: setItem.completed
                                ? 'rgba(255, 255, 255, 0.56)'
                                : 'rgba(255, 255, 255, 0.34)',
                            }}
                            className="rounded-2xl border-[0.5px] px-3 py-2.5 flex items-center gap-2 transition-colors duration-[250ms] ease-out"
                          >
                            {isCardioGoal || isMobilityGoal ? (
                              <span className="text-xs font-bold text-white/85 w-6 shrink-0 text-center tabular-nums">
                                {sIdx + 1}
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleCycleSetType(rowKey, setItem.id)}
                                aria-label="切换组类型"
                                className={`lg-spring-btn w-6 h-7 rounded-lg text-xs font-bold shrink-0 cursor-pointer tabular-nums ${
                                  setItem.setType === 'WARMUP' || setItem.setType === 'DROP'
                                    ? 'bg-white/24 text-white border-[0.5px] border-white/40'
                                    : 'text-white/85 hover:bg-white/14'
                                }`}
                              >
                                {setTag}
                              </button>
                            )}

                            {isCardioGoal ? (
                              <div className="flex items-center gap-1 flex-1 min-w-0">
                                <input
                                  type="number"
                                  step="1"
                                  min="0"
                                  value={
                                    setItem.durationSeconds !== undefined
                                      ? Math.round(setItem.durationSeconds / 60)
                                      : ''
                                  }
                                  placeholder="分"
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    handleUpdateSetField(
                                      rowKey,
                                      setItem.id,
                                      'durationSeconds',
                                      raw.trim() === ''
                                        ? ''
                                        : String(Math.max(0, parseInt(raw, 10) || 0) * 60)
                                    );
                                  }}
                                  aria-label="时长(分钟)"
                                  className="w-11 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                />
                                <span className="text-xs text-white/80 shrink-0">分</span>
                                <input
                                  type="number"
                                  step="0.1"
                                  min="0"
                                  value={setItem.distanceKm ?? ''}
                                  placeholder="km"
                                  onChange={(e) =>
                                    handleUpdateSetField(rowKey, setItem.id, 'distanceKm', e.target.value)
                                  }
                                  aria-label="距离(公里)"
                                  className="w-12 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                />
                                <span className="text-xs text-white/80 shrink-0">km</span>
                                <input
                                  type="number"
                                  step="1"
                                  min="0"
                                  max="230"
                                  value={setItem.avgHr ?? ''}
                                  placeholder="心率"
                                  onChange={(e) =>
                                    handleUpdateSetField(rowKey, setItem.id, 'avgHr', e.target.value)
                                  }
                                  aria-label="平均心率"
                                  className="w-12 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                />
                              </div>
                            ) : isMobilityGoal ? (
                              <div className="flex items-center gap-1.5 flex-1 min-w-0">
                                <input
                                  type="number"
                                  step="5"
                                  min="0"
                                  value={setItem.durationSeconds ?? ''}
                                  placeholder="秒"
                                  onChange={(e) =>
                                    handleUpdateSetField(
                                      rowKey,
                                      setItem.id,
                                      'durationSeconds',
                                      e.target.value
                                    )
                                  }
                                  aria-label="保持秒数"
                                  className="w-12 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                />
                                <span className="text-xs text-white/80 shrink-0">秒</span>
                                <button
                                  type="button"
                                  onClick={() => handleCycleSetSide(rowKey, setItem.id)}
                                  aria-label="切换侧别"
                                  className="lg-spring-btn w-9 h-9 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-xs font-bold text-white cursor-pointer shrink-0"
                                >
                                  {sideLabel}
                                </button>
                                <input
                                  type="number"
                                  step="1"
                                  min="0"
                                  max="10"
                                  value={setItem.painScore ?? ''}
                                  placeholder="痛感"
                                  onChange={(e) =>
                                    handleUpdateSetField(rowKey, setItem.id, 'painScore', e.target.value)
                                  }
                                  aria-label="不适度 0-10"
                                  className="w-12 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                />
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 flex-1 min-w-0">
                                <input
                                  type="number"
                                  step="0.5"
                                  min="0"
                                  value={setItem.weightKg}
                                  onChange={(e) =>
                                    handleUpdateSetField(rowKey, setItem.id, 'weightKg', e.target.value)
                                  }
                                  aria-label="重量"
                                  className="w-12 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white tabular-nums focus:outline-hidden focus:bg-white/28"
                                />
                                <span className="text-xs text-white/80 shrink-0">kg</span>
                                <input
                                  type="number"
                                  step="1"
                                  min="0"
                                  value={setItem.reps}
                                  onChange={(e) =>
                                    handleUpdateSetField(rowKey, setItem.id, 'reps', e.target.value)
                                  }
                                  aria-label="次数"
                                  className="w-10 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white tabular-nums focus:outline-hidden focus:bg-white/28"
                                />
                                <span className="text-xs text-white/80 shrink-0">次</span>
                                {effectiveGoal === 'MAX_STRENGTH' && (
                                  <input
                                    type="number"
                                    step="0.5"
                                    min="1"
                                    max="10"
                                    value={setItem.rpe ?? ''}
                                    placeholder="RPE"
                                    onChange={(e) =>
                                      handleUpdateSetField(rowKey, setItem.id, 'rpe', e.target.value)
                                    }
                                    aria-label="RPE"
                                    className="w-11 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                  />
                                )}
                                {effectiveGoal === 'POWER' && (
                                  <input
                                    type="number"
                                    step="1"
                                    min="1"
                                    max="5"
                                    value={setItem.qualityScore ?? ''}
                                    placeholder="质量"
                                    onChange={(e) =>
                                      handleUpdateSetField(
                                        rowKey,
                                        setItem.id,
                                        'qualityScore',
                                        e.target.value
                                      )
                                    }
                                    aria-label="速度质量 1-5"
                                    className="w-11 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                  />
                                )}
                                {effectiveGoal === 'HYPERTROPHY' && (
                                  <input
                                    type="number"
                                    step="1"
                                    min="0"
                                    max="10"
                                    value={setItem.rir ?? ''}
                                    placeholder="RIR"
                                    onChange={(e) =>
                                      handleUpdateSetField(rowKey, setItem.id, 'rir', e.target.value)
                                    }
                                    aria-label="留存次数 RIR"
                                    className="w-11 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                  />
                                )}
                                {effectiveGoal === 'ENDURANCE' && (
                                  <input
                                    type="number"
                                    step="5"
                                    min="0"
                                    value={setItem.restSecondsActual ?? ''}
                                    placeholder="休s"
                                    onChange={(e) =>
                                      handleUpdateSetField(
                                        rowKey,
                                        setItem.id,
                                        'restSecondsActual',
                                        e.target.value
                                      )
                                    }
                                    aria-label="实际组休秒数"
                                    className="w-11 h-9 px-1 rounded-xl bg-white/16 border-[0.5px] border-white/30 text-center text-xs font-bold text-white placeholder:text-white/55 tabular-nums focus:outline-hidden focus:bg-white/28"
                                  />
                                )}
                              </div>
                            )}

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  handleToggleSetCompleted(rowKey, setItem.id, restSeconds)
                                }
                                aria-label={setItem.completed ? '取消完成' : '完成此组'}
                                className={`lg-spring-btn w-8 h-8 rounded-full border-[0.5px] flex items-center justify-center cursor-pointer transition-colors duration-200 ease-out ${
                                  setItem.completed
                                    ? 'bg-white text-[#7E5C4E] border-white'
                                    : 'bg-white/18 border-white/55 text-transparent'
                                }`}
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSet(rowKey, setItem.id)}
                                aria-label="删除此组"
                                className="lg-spring-btn w-7 h-8 rounded-lg flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      <button
                        type="button"
                        onClick={() =>
                          handleAddSet(
                            rowKey,
                            pEx.weightKg ?? exDetail?.defaultWeightKg ?? 0,
                            parseDefaultReps(pEx.reps || exDetail?.defaultReps)
                          )
                        }
                        style={{
                          backgroundColor: 'rgba(255, 255, 255, 0.14)',
                          backdropFilter: 'blur(16px)',
                          WebkitBackdropFilter: 'blur(16px)',
                          borderColor: 'rgba(255, 255, 255, 0.34)',
                        }}
                        className="lg-spring-btn w-full h-10 rounded-2xl border-[0.5px] text-xs font-bold text-white flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>增加组</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="pt-8 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              playSfx('pop');
              setIsAddModalOpen(true);
            }}
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.18)',
              backdropFilter: 'blur(20px) saturate(155%)',
              WebkitBackdropFilter: 'blur(20px) saturate(155%)',
              borderColor: 'rgba(255, 255, 255, 0.42)',
            }}
            className="lg-spring-btn border-[0.5px] flex-1 h-11 rounded-full text-xs font-bold text-white flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>添加动作</span>
          </button>

          {planDays.length > 1 && !isSessionActive && (
            <button
              type="button"
              onClick={handleDeleteCurrentDay}
              className="lg-spring-btn px-4 h-11 rounded-full text-xs font-medium text-white/75 hover:text-white cursor-pointer"
            >
              删除计划
            </button>
          )}
        </div>
      </main>

      {/* 卡片与目标弹窗 */}
      <PinkFrameModal
        isOpen={isBgPickerOpen}
        onClose={() => setIsBgPickerOpen(false)}
        title="卡片与目标"
        zIndexClass="z-[85]"
        hideHeaderBorder
        bodyClassName="px-4 pb-4 pt-1 space-y-3"
      >
        <div className="space-y-1.5">
          <div className="text-xs text-[#9B7B6D]">训练目标</div>
          <div className="grid grid-cols-3 gap-1.5">
            {TRAINING_GOALS.map((goal) => {
              const selected = effectiveGoal === goal.id;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => handleSelectDayGoal(goal.id)}
                  className={`lg-spring-btn h-8 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-200 ease-out ${
                    selected
                      ? 'bg-[#FADAE7]/85 border-[#D56989] font-bold text-[#8E1B4A]'
                      : 'bg-white/42 hover:bg-white/68 border-[#E7C2D2] font-medium text-[#9B7B6D]'
                  }`}
                >
                  {goal.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {CARD_IMAGE_PALETTE.map((preset) => {
            const selected = !isExternalCustomHero && theme.key === preset.key;
            return (
              <button
                key={preset.key}
                type="button"
                onClick={() => handleSelectCardPreset(preset.key)}
                aria-label="选择卡片"
                className={`lg-spring-btn rounded-[10px] p-1 border-[0.5px] flex items-center justify-center cursor-pointer transition-colors duration-200 ease-out ${
                  selected
                    ? 'bg-[#FADAE7]/80 border-[#D56989]'
                    : 'bg-white/42 hover:bg-white/70 border-[#E7C2D2]'
                }`}
              >
                <img
                  src={preset.cardUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-full aspect-[420/890] object-contain"
                />
              </button>
            );
          })}
        </div>
      </PinkFrameModal>

      <ExerciseDetailModal
        exercise={activeDetailExercise}
        workoutLogs={workoutLogs}
        bodyGender={bodyGender}
        onClose={() => {
          setSelectedExerciseId(null);
          setPreviewExternal(null);
        }}
        onEdit={(ex) => {
          setEditingExercise(ex);
          setIsFormOpen(true);
        }}
        onDelete={(ex) => {
          onDeleteExercise(ex.id);
          setSelectedExerciseId(null);
          setPreviewExternal(null);
        }}
      />

      <AddExerciseToDayModal
        isOpen={isAddModalOpen}
        exercises={exercises}
        currentExerciseIds={currentDay.exercises.map((e) => e.exerciseId)}
        onClose={() => setIsAddModalOpen(false)}
        onAdd={(ex, sets, reps, weightKg) => {
          handleAddExerciseToDay(ex, sets, reps, weightKg);
        }}
        onPreviewExercise={(ex) => openExerciseDetail(ex)}
        onCreateNewExercise={() => {
          setEditingExercise(null);
          setIsFormOpen(true);
        }}
      />

      <ExerciseFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingExercise(null);
        }}
        onSave={handleSaveExerciseForm}
        initialExercise={editingExercise}
      />

      {/* 结束训练打卡弹窗 */}
      <PinkFrameModal
        isOpen={isFinishModalOpen}
        onClose={() => {
          setIsFinishModalOpen(false);
          setIsTimerRunning(true);
        }}
        title={sessionStats.completedSets > 0 ? '打卡完成' : '结束训练'}
        closeAriaLabel="继续训练"
        zIndexClass="z-[92]"
        bodyClassName="px-4 py-3.5 space-y-4"
        footer={
          <button
            type="button"
            onClick={() => handleConfirmFinishSession(sessionStats.completedSets > 0)}
            className={`${PINK_MODAL_BTN_PRIMARY_CLASS} w-full h-9`}
          >
            {sessionStats.completedSets > 0 ? '完成打卡' : '结束'}
          </button>
        }
      >
        <div className="grid grid-cols-3 gap-2 text-center pb-3 border-b-[0.5px] border-[#D56989]/20">
          <div>
            <div className="text-xs text-[#9B7B6D]">用时</div>
            <div className="text-sm font-bold text-[#7E5C4E] tabular-nums mt-0.5">
              {formatTimer(elapsedSeconds)}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9B7B6D]">组数</div>
            <div className="text-sm font-bold text-[#7E5C4E] tabular-nums mt-0.5">
              {sessionStats.completedSets}
            </div>
          </div>
          <div>
            <div className="text-xs text-[#9B7B6D]">
              {effectiveGoal === 'CARDIO'
                ? sessionStats.totalDistanceKm > 0
                  ? '距离'
                  : '时长'
                : effectiveGoal === 'MOBILITY'
                ? '时长'
                : '容量'}
            </div>
            <div className="text-sm font-bold text-[#8E1B4A] tabular-nums mt-0.5">
              {effectiveGoal === 'CARDIO'
                ? sessionStats.totalDistanceKm > 0
                  ? `${sessionStats.totalDistanceKm} km`
                  : `${Math.round(sessionStats.totalDurationSec / 60)} 分`
                : effectiveGoal === 'MOBILITY'
                ? `${Math.round(sessionStats.totalDurationSec / 60)} 分`
                : `${sessionStats.volumeKg} kg`}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {MOOD_OPTIONS.map((option) => {
            const active = finishMood === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-label={option.label}
                onClick={() => {
                  playSfx('pop');
                  setFinishMood(option.id);
                }}
                className={`lg-spring-btn h-10 px-2 rounded-[10px] border-[0.5px] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors duration-200 ease-out ${
                  active
                    ? 'bg-[#FADAE7]/90 border-[#D56989] text-[#8E1B4A]'
                    : 'bg-white/50 border-[#E7C2D2] text-[#9B7B6D] hover:bg-white/72'
                }`}
              >
                {option.kaomoji}
              </button>
            );
          })}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="text-[#9B7B6D]">RPE</span>
            <span className="font-bold text-[#8E1B4A] tabular-nums">{finishRpe}</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            step={0.5}
            value={finishRpe}
            onChange={(e) => setFinishRpe(Number(e.target.value))}
            aria-label="强度 RPE"
            className="w-full accent-[#D56989] cursor-pointer"
          />
        </div>

        <textarea
          rows={2}
          value={finishNotes}
          onChange={(e) => setFinishNotes(e.target.value)}
          placeholder="备注"
          className={`${PINK_MODAL_INPUT_CLASS} px-3 py-2 resize-none`}
        />
      </PinkFrameModal>

      <CheckInDanmaku
        visible={danmakuPayload.visible}
        dayLabel={danmakuPayload.dayLabel}
        kaomoji={danmakuPayload.kaomoji}
        volumeKg={danmakuPayload.volumeKg}
        completedSets={danmakuPayload.completedSets}
        onDone={() => setDanmakuPayload((prev) => ({ ...prev, visible: false }))}
      />
    </div>
  );
};
