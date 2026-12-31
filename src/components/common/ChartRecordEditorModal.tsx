import React, { useEffect, useMemo, useState } from 'react';
import {
  BodyweightSkillPoint,
  MuscleCategory,
  StrengthProgressEntry,
  UserProfile,
  WorkoutLog,
} from '../../types';
import { PinkFrameModal } from './PinkFrameModal';
import { playSfx } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/storage';
import { Plus, Trash2 } from 'lucide-react';

export type ChartEditorSection = 'trend' | 'skills' | 'muscle_sets' | 'strength';

interface ChartRecordEditorModalProps {
  isOpen: boolean;
  initialSection: ChartEditorSection;
  initialMuscleGroupIndex?: number;
  userProfile: UserProfile;
  workoutLogs: WorkoutLog[];
  onClose: () => void;
  onUpdateProfile: (profile: UserProfile) => void;
  onAddLog?: (log: WorkoutLog) => void;
  onUpdateLog?: (log: WorkoutLog) => void;
  onDeleteLog?: (logId: string) => void;
}

const SECTION_TABS: Array<{ key: ChartEditorSection; label: string }> = [
  { key: 'trend', label: '容量与强度' },
  { key: 'skills', label: '突破' },
  { key: 'muscle_sets', label: '肌群组数' },
  { key: 'strength', label: '五维突破' },
];

const BIG_FIVE_KEYS = ['深蹲', '卧推', '硬拉', '高翻', '地雷管'] as const;

const MUSCLE_OPTIONS: Array<{ key: MuscleCategory; label: string }> = [
  { key: 'GLUTES', label: '臀部' },
  { key: 'LEGS', label: '腿部' },
  { key: 'BACK', label: '背部' },
  { key: 'SHOULDERS', label: '肩部' },
  { key: 'CHEST', label: '胸部' },
  { key: 'ARMS', label: '手臂' },
  { key: 'CORE', label: '核心' },
  { key: 'CARDIO', label: '心肺' },
  { key: 'PILATES_STRETCH', label: '拉伸' },
];

const GROUP_DEFAULT_CATEGORY: MuscleCategory[] = ['GLUTES', 'BACK', 'CHEST', 'CORE'];

function getLocalToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const ChartRecordEditorModal: React.FC<ChartRecordEditorModalProps> = ({
  isOpen,
  initialSection,
  initialMuscleGroupIndex = 0,
  userProfile,
  workoutLogs,
  onClose,
  onUpdateProfile,
  onAddLog,
  onUpdateLog,
  onDeleteLog,
}) => {
  const [section, setSection] = useState<ChartEditorSection>(initialSection);

  // Trend form state (WorkoutLog)
  const [trendDate, setTrendDate] = useState(getLocalToday());
  const [trendDayName, setTrendDayName] = useState('');
  const [trendVolume, setTrendVolume] = useState('');
  const [trendDuration, setTrendDuration] = useState('');
  const [trendRpe, setTrendRpe] = useState('7.5');

  // Skills form state (BodyweightSkillPoint)
  const [skillDate, setSkillDate] = useState(getLocalToday());
  const [pullKg, setPullKg] = useState('');
  const [dipKg, setDipKg] = useState('');
  const [chestKg, setChestKg] = useState('');

  // Muscle sets form state
  const [muscleDate, setMuscleDate] = useState(getLocalToday());
  const [muscleCat, setMuscleCat] = useState<MuscleCategory>(
    GROUP_DEFAULT_CATEGORY[initialMuscleGroupIndex] || 'GLUTES'
  );
  const [muscleSets, setMuscleSets] = useState('');

  // Strength 5D history form state
  const [selectedLift, setSelectedLift] = useState<string>('深蹲');
  const [liftDate, setLiftDate] = useState(getLocalToday());
  const [liftKg, setLiftKg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setSection(initialSection);
    setMuscleCat(GROUP_DEFAULT_CATEGORY[initialMuscleGroupIndex] || 'GLUTES');
  }, [isOpen, initialSection, initialMuscleGroupIndex]);

  const sortedLogs = useMemo(
    () => [...workoutLogs].sort((a, b) => b.date.localeCompare(a.date)),
    [workoutLogs]
  );

  const skillPoints = useMemo(
    () =>
      [...(userProfile.bodyweightSkillHistory || [])].sort((a, b) =>
        b.date.localeCompare(a.date)
      ),
    [userProfile.bodyweightSkillHistory]
  );

  const activeStrengthEntry = useMemo(
    () =>
      userProfile.strengthProgress.find((p) => p.exercise === selectedLift) || {
        exercise: selectedLift,
        date1: '',
        val1: '0 kg',
        date2: '',
        val2: '0 kg',
        growth: '0%',
        previousKg: 0,
        currentKg: 0,
        targetKg: 40,
        history: [],
      },
    [userProfile.strengthProgress, selectedLift]
  );

  const liftHistory = useMemo(() => {
    const raw = Array.isArray(activeStrengthEntry.history)
      ? activeStrengthEntry.history
      : [];
    return [...raw].sort((a, b) => b.date.localeCompare(a.date));
  }, [activeStrengthEntry]);

  const muscleCategoryRows = useMemo(() => {
    const rows: Array<{
      logId: string;
      date: string;
      setsCount: number;
      exerciseIndex: number;
      isManual: boolean;
    }> = [];
    sortedLogs.forEach((log) => {
      log.exercises.forEach((ex, idx) => {
        const cat =
          ex.category === 'LEGS_GLUTES'
            ? /臀|髋/.test(ex.exerciseName)
              ? 'GLUTES'
              : 'LEGS'
            : ex.category;
        if (cat !== muscleCat) return;
        const done = ex.sets.filter((s) => s.completed).length;
        if (done > 0) {
          rows.push({
            logId: log.id,
            date: log.date,
            setsCount: done,
            exerciseIndex: idx,
            isManual: log.id.startsWith('manual_chart_'),
          });
        }
      });
    });
    return rows;
  }, [sortedLogs, muscleCat]);

  if (!isOpen) return null;

  const handleAddTrend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddLog) return;
    const volume = Math.max(0, parseFloat(trendVolume) || 0);
    const duration = Math.max(0, parseInt(trendDuration, 10) || 0);
    const rpe = Math.min(10, Math.max(1, parseFloat(trendRpe) || 7));
    if (volume === 0 && duration === 0) return;

    const newLog: WorkoutLog = {
      id: `manual_chart_trend_${Date.now()}`,
      date: trendDate || getLocalToday(),
      planName: '记录补录',
      dayName: trendDayName.trim() || '自由训练',
      durationMinutes: duration || 30,
      totalVolumeKg: Math.round(volume),
      exercises: [],
      rpe,
      mood: 'VIBRANT',
    };
    onAddLog(newLog);
    playSfx('success');
    triggerHaptic('light');
    setTrendDayName('');
    setTrendVolume('');
    setTrendDuration('');
  };

  const handleAddSkillPoint = (e: React.FormEvent) => {
    e.preventDefault();
    const pull = pullKg.trim() === '' ? undefined : Math.max(0, parseFloat(pullKg));
    const dip = dipKg.trim() === '' ? undefined : Math.max(0, parseFloat(dipKg));
    const chest = chestKg.trim() === '' ? undefined : Math.max(0, parseFloat(chestKg));
    if (pull === undefined && dip === undefined && chest === undefined) return;

    const targetDate = skillDate || getLocalToday();
    const list = [...(userProfile.bodyweightSkillHistory || [])];
    const idx = list.findIndex((p) => p.date === targetDate);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        ...(pull !== undefined && !Number.isNaN(pull) ? { pullSelfKg: pull } : {}),
        ...(dip !== undefined && !Number.isNaN(dip) ? { dipSelfKg: dip } : {}),
        ...(chest !== undefined && !Number.isNaN(chest) ? { chestPressKg: chest } : {}),
      };
    } else {
      list.push({
        date: targetDate,
        pullSelfKg: pull !== undefined && !Number.isNaN(pull) ? pull : undefined,
        dipSelfKg: dip !== undefined && !Number.isNaN(dip) ? dip : undefined,
        chestPressKg: chest !== undefined && !Number.isNaN(chest) ? chest : undefined,
      });
    }
    list.sort((a, b) => a.date.localeCompare(b.date));
    onUpdateProfile({ ...userProfile, bodyweightSkillHistory: list });
    playSfx('success');
    triggerHaptic('light');
    setPullKg('');
    setDipKg('');
    setChestKg('');
  };

  const handleDeleteSkillPoint = (date: string) => {
    const next = (userProfile.bodyweightSkillHistory || []).filter((p) => p.date !== date);
    onUpdateProfile({ ...userProfile, bodyweightSkillHistory: next });
    playSfx('delete');
  };

  const handleAddMuscleSets = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddLog) return;
    const count = Math.max(1, parseInt(muscleSets, 10) || 0);
    if (count <= 0) return;

    const label = MUSCLE_OPTIONS.find((m) => m.key === muscleCat)?.label || '训练';
    const targetDate = muscleDate || getLocalToday();
    const sets = Array.from({ length: count }, (_, i) => ({
      setNumber: i + 1,
      reps: 10,
      weightKg: 0,
      completed: true,
    }));

    const existingManual = workoutLogs.find(
      (l) => l.id.startsWith('manual_chart_sets_') && l.date === targetDate
    );
    if (existingManual && onUpdateLog) {
      const nextExercises = [...existingManual.exercises];
      const eIdx = nextExercises.findIndex((ex) => ex.category === muscleCat);
      if (eIdx >= 0) {
        nextExercises[eIdx] = { ...nextExercises[eIdx], sets };
      } else {
        nextExercises.push({
          exerciseId: `manual_${muscleCat}`,
          exerciseName: `${label}组数`,
          category: muscleCat,
          sets,
        });
      }
      onUpdateLog({ ...existingManual, exercises: nextExercises });
    } else {
      onAddLog({
        id: `manual_chart_sets_${Date.now()}`,
        date: targetDate,
        planName: '组数补录',
        dayName: `${label}组数`,
        durationMinutes: Math.max(10, count * 4),
        totalVolumeKg: 0,
        exercises: [
          {
            exerciseId: `manual_${muscleCat}`,
            exerciseName: `${label}组数`,
            category: muscleCat,
            sets,
          },
        ],
        rpe: 7,
        mood: 'GRACEFUL',
      });
    }
    playSfx('success');
    triggerHaptic('light');
    setMuscleSets('');
  };

  const handleDeleteMuscleRow = (logId: string, exerciseIndex: number) => {
    const target = workoutLogs.find((l) => l.id === logId);
    if (!target) return;
    playSfx('delete');
    if (target.exercises.length <= 1 && onDeleteLog) {
      onDeleteLog(logId);
      return;
    }
    if (onUpdateLog) {
      const nextExercises = target.exercises.filter((_, i) => i !== exerciseIndex);
      onUpdateLog({ ...target, exercises: nextExercises });
    }
  };

  const syncLiftHistory = (
    nextHistory: Array<{ date: string; kg: number }>,
    nextTargetKg?: number
  ) => {
    const sortedAsc = [...nextHistory].sort((a, b) => a.date.localeCompare(b.date));
    const latest = sortedAsc[sortedAsc.length - 1];
    const prev = sortedAsc[sortedAsc.length - 2];
    const updatedProgress: StrengthProgressEntry[] = userProfile.strengthProgress.map(
      (entry) => {
        if (entry.exercise !== selectedLift) return entry;
        const currKg = latest ? latest.kg : 0;
        const prevKg = prev ? prev.kg : entry.previousKg ?? currKg;
        const diffPct =
          prevKg > 0 ? Math.round(((currKg - prevKg) / prevKg) * 1000) / 10 : 0;
        return {
          ...entry,
          history: sortedAsc,
          currentKg: currKg,
          previousKg: prevKg,
          targetKg: nextTargetKg ?? entry.targetKg,
          date2: latest ? latest.date : '',
          val2: `${currKg} kg`,
          date1: prev ? prev.date : entry.date1,
          val1: `${prevKg} kg`,
          growth: `${diffPct > 0 ? '+' : ''}${diffPct}%`,
        };
      }
    );
    onUpdateProfile({ ...userProfile, strengthProgress: updatedProgress });
  };

  const handleAddLiftPoint = (e: React.FormEvent) => {
    e.preventDefault();
    const kg = parseFloat(liftKg);
    if (Number.isNaN(kg) || kg <= 0) return;
    const targetDate = liftDate || getLocalToday();
    const current = Array.isArray(activeStrengthEntry.history)
      ? [...activeStrengthEntry.history]
      : [];
    const idx = current.findIndex((p) => p.date === targetDate);
    if (idx >= 0) {
      current[idx] = { date: targetDate, kg };
    } else {
      current.push({ date: targetDate, kg });
    }
    syncLiftHistory(current);
    playSfx('success');
    triggerHaptic('light');
    setLiftKg('');
  };

  const handleDeleteLiftPoint = (date: string) => {
    const next = (activeStrengthEntry.history || []).filter((p) => p.date !== date);
    syncLiftHistory(next);
    playSfx('delete');
  };

  return (
    <PinkFrameModal
      isOpen={isOpen}
      onClose={onClose}
      title="编辑数据"
      zIndexClass="z-[85]"
      maxWidthClass="max-w-md"
      maxHeightClass="max-h-[86dvh]"
      bodyClassName="flex flex-col overflow-hidden px-4 py-3 space-y-3"
    >
      {/* Section tabs */}
      <div className="grid grid-cols-4 gap-1 p-0.5 rounded-[10px] bg-white/44 border-[0.5px] border-[#E7C2D2] shrink-0">
        {SECTION_TABS.map((t) => {
          const active = section === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                playSfx('tap');
                setSection(t.key);
              }}
              className={`py-1.5 rounded-[8px] text-xs font-bold transition-colors duration-200 ease-out cursor-pointer ${
                active
                  ? 'bg-[#FADAE7]/90 text-[#8E1B4A] border-[0.5px] border-[#E297B4]'
                  : 'text-[#9B7B6D] hover:text-[#7E5C4E]'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto space-y-3 pr-0.5">
          {section === 'trend' && (
            <>
              <form
                onSubmit={handleAddTrend}
                className="rounded-xl bg-white/48 border-[0.5px] border-[#E7C2D2] p-3 space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">日期</span>
                    <input
                      type="date"
                      value={trendDate}
                      onChange={(e) => setTrendDate(e.target.value)}
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">项目</span>
                    <input
                      type="text"
                      value={trendDayName}
                      onChange={(e) => setTrendDayName(e.target.value)}
                      placeholder="例如 臀腿"
                      className="w-full h-9 px-2.5 rounded-lg bg-[#FAF7F9] border-[0.5px] border-[#DFCFD7] text-xs text-[#7E5C4E] placeholder:text-[#8E8088] focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">容量(kg)</span>
                    <input
                      type="number"
                      min="0"
                      step="10"
                      value={trendVolume}
                      onChange={(e) => setTrendVolume(e.target.value)}
                      placeholder="0"
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] text-center focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">时长(分)</span>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      value={trendDuration}
                      onChange={(e) => setTrendDuration(e.target.value)}
                      placeholder="40"
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] text-center focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">RPE</span>
                    <input
                      type="number"
                      min="1"
                      max="10"
                      step="0.5"
                      value={trendRpe}
                      onChange={(e) => setTrendRpe(e.target.value)}
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] text-center focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="lg-spring-btn w-full h-9 rounded-lg border-[0.5px] border-[#F1B6CD] bg-[#FDECF3] text-xs font-bold text-[#AB1E56] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加记录</span>
                </button>
              </form>

              <div className="divide-y divide-[#EDE3E8] border-t-[0.5px] border-[#E7DAE0]">
                {sortedLogs.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#9B7B6D]">暂无记录</div>
                ) : (
                  sortedLogs.slice(0, 20).map((log) => (
                    <div
                      key={log.id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-[#7E5C4E] truncate">
                          {log.dayName}
                        </div>
                        <div className="text-xs font-mono text-[#9B7B6D] tabular-nums">
                          {log.date} {log.totalVolumeKg} kg {log.durationMinutes} 分 RPE {log.rpe}
                        </div>
                      </div>
                      {onDeleteLog && (
                        <button
                          type="button"
                          onClick={() => onDeleteLog(log.id)}
                          aria-label="删除记录"
                          className="lg-spring-btn p-2 rounded-lg text-[#9B7B6D] hover:text-[#CE2C31] cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {section === 'skills' && (
            <>
              <form
                onSubmit={handleAddSkillPoint}
                className="rounded-xl bg-white/48 border-[0.5px] border-[#E7C2D2] p-3 space-y-2.5"
              >
                <label className="block space-y-1">
                  <span className="text-xs text-[#9B7B6D]">日期</span>
                  <input
                    type="date"
                    value={skillDate}
                    onChange={(e) => setSkillDate(e.target.value)}
                    className="w-full h-9 px-2.5 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] focus:outline-hidden focus:border-[#AB1E56]"
                  />
                </label>

                <div className="grid grid-cols-3 gap-2">
                  <label className="block space-y-1">
                    <span className="text-xs text-[#AB1E56]">引体自承重</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={pullKg}
                      onChange={(e) => setPullKg(e.target.value)}
                      placeholder="kg"
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] text-center focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#2A7E3B]">双杠自承重</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={dipKg}
                      onChange={(e) => setDipKg(e.target.value)}
                      placeholder="kg"
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] text-center focus:outline-hidden focus:border-[#2A7E3B]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#00749E]">胸推加片</span>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={chestKg}
                      onChange={(e) => setChestKg(e.target.value)}
                      placeholder="kg"
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] text-center focus:outline-hidden focus:border-[#00749E]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="lg-spring-btn w-full h-9 rounded-lg border-[0.5px] border-[#F1B6CD] bg-[#FDECF3] text-xs font-bold text-[#AB1E56] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加节点</span>
                </button>
              </form>

              <div className="divide-y divide-[#EDE3E8] border-t-[0.5px] border-[#E7DAE0]">
                {skillPoints.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#9B7B6D]">暂无节点</div>
                ) : (
                  skillPoints.map((pt: BodyweightSkillPoint) => (
                    <div
                      key={pt.date}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-mono font-bold text-[#7E5C4E]">
                          {pt.date}
                        </div>
                        <div className="text-xs font-mono text-[#9B7B6D] tabular-nums flex flex-wrap gap-x-2.5">
                          <span>引体 {pt.pullSelfKg ?? '-'} kg</span>
                          <span>双杠 {pt.dipSelfKg ?? '-'} kg</span>
                          <span>胸推 {pt.chestPressKg ?? '-'} kg</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteSkillPoint(pt.date)}
                        aria-label="删除节点"
                        className="lg-spring-btn p-2 rounded-lg text-[#9B7B6D] hover:text-[#CE2C31] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {section === 'muscle_sets' && (
            <>
              <div className="flex flex-wrap gap-1.5">
                {MUSCLE_OPTIONS.map((opt) => {
                  const active = muscleCat === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        playSfx('tap');
                        setMuscleCat(opt.key);
                      }}
                      className={`px-2.5 py-1 rounded-lg border-[0.5px] text-xs font-medium cursor-pointer transition-colors duration-200 ease-out ${
                        active
                          ? 'bg-[#FADAE7]/85 border-[#D56989] text-[#8E1B4A] font-bold'
                          : 'bg-white/48 border-[#E7C2D2] text-[#9B7B6D] hover:text-[#7E5C4E]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleAddMuscleSets}
                className="rounded-xl bg-white/48 border-[0.5px] border-[#E7C2D2] p-3 space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">日期</span>
                    <input
                      type="date"
                      value={muscleDate}
                      onChange={(e) => setMuscleDate(e.target.value)}
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">完成组数</span>
                    <input
                      type="number"
                      min="1"
                      max="60"
                      step="1"
                      value={muscleSets}
                      onChange={(e) => setMuscleSets(e.target.value)}
                      placeholder="例如 12"
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] text-center focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="lg-spring-btn w-full h-9 rounded-lg border-[0.5px] border-[#F1B6CD] bg-[#FDECF3] text-xs font-bold text-[#AB1E56] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>记录组数</span>
                </button>
              </form>

              <div className="divide-y divide-[#EDE3E8] border-t-[0.5px] border-[#E7DAE0]">
                {muscleCategoryRows.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#9B7B6D]">该部位暂无记录</div>
                ) : (
                  muscleCategoryRows.map((row) => (
                    <div
                      key={`${row.logId}_${row.exerciseIndex}`}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-baseline gap-3">
                        <span className="text-xs font-mono text-[#9B7B6D]">{row.date}</span>
                        <span className="text-sm font-mono font-bold text-[#7E5C4E] tabular-nums">
                          {row.setsCount} 组
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteMuscleRow(row.logId, row.exerciseIndex)}
                        aria-label="删除组数"
                        className="lg-spring-btn p-2 rounded-lg text-[#9B7B6D] hover:text-[#CE2C31] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}

          {section === 'strength' && (
            <>
              <div className="grid grid-cols-5 gap-1">
                {BIG_FIVE_KEYS.map((lift) => {
                  const active = selectedLift === lift;
                  return (
                    <button
                      key={lift}
                      type="button"
                      onClick={() => {
                        playSfx('tap');
                        setSelectedLift(lift);
                      }}
                      className={`py-1.5 rounded-lg border-[0.5px] text-xs font-medium cursor-pointer transition-colors duration-200 ease-out ${
                        active
                          ? 'bg-[#FADAE7]/85 border-[#D56989] text-[#8E1B4A] font-bold'
                          : 'bg-white/48 border-[#E7C2D2] text-[#9B7B6D] hover:text-[#7E5C4E]'
                      }`}
                    >
                      {lift}
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={handleAddLiftPoint}
                className="rounded-xl bg-white/48 border-[0.5px] border-[#E7C2D2] p-3 space-y-2.5"
              >
                <div className="grid grid-cols-2 gap-2">
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">日期</span>
                    <input
                      type="date"
                      value={liftDate}
                      onChange={(e) => setLiftDate(e.target.value)}
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-xs text-[#9B7B6D]">{selectedLift}(kg)</span>
                    <input
                      type="number"
                      min="0.5"
                      step="0.5"
                      value={liftKg}
                      onChange={(e) => setLiftKg(e.target.value)}
                      placeholder="例如 32.5"
                      className="w-full h-9 px-2 rounded-lg bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs font-mono text-[#7E5C4E] text-center focus:outline-hidden focus:border-[#AB1E56]"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="lg-spring-btn w-full h-9 rounded-lg border-[0.5px] border-[#F1B6CD] bg-[#FDECF3] text-xs font-bold text-[#AB1E56] flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>添加重量记录</span>
                </button>
              </form>

              <div className="divide-y divide-[#EDE3E8] border-t-[0.5px] border-[#E7DAE0]">
                {liftHistory.length === 0 ? (
                  <div className="py-6 text-center text-xs text-[#9B7B6D]">
                    {selectedLift}暂无历史节点
                  </div>
                ) : (
                  liftHistory.map((pt) => (
                    <div
                      key={pt.date}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-baseline gap-3">
                        <span className="text-xs font-mono text-[#9B7B6D]">{pt.date}</span>
                        <span className="text-sm font-mono font-bold text-[#AB1E56] tabular-nums">
                          {pt.kg} kg
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteLiftPoint(pt.date)}
                        aria-label="删除重量记录"
                        className="lg-spring-btn p-2 rounded-lg text-[#9B7B6D] hover:text-[#CE2C31] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
    </PinkFrameModal>
  );
};
