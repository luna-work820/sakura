import React, { useState, useMemo } from 'react';
import { BodyGender, UserProfile, BodyMeasurements, WorkoutLog, PlanDay } from '../../types';
import { triggerHaptic } from '../../utils/storage';
import { playSfx } from '../../utils/soundFx';
import { calculateMuscleRadarData } from '../../data/openSourceFitnessHub';
import { StrengthRadarChart } from '../common/StrengthRadarChart';
import { MuscleRadarChart } from '../common/MuscleRadarChart';
import { TrainingChartsPanel } from '../common/TrainingChartsPanel';
import {
  ChartEditorSection,
  ChartRecordEditorModal,
} from '../common/ChartRecordEditorModal';
import { ChevronLeft, Check, Minus, Plus } from 'lucide-react';

interface PersonalDataPageProps {
  userProfile: UserProfile;
  workoutLogs: WorkoutLog[];
  planDays: PlanDay[];
  onSave: (updatedProfile: UserProfile) => void;
  onUpdateProfile?: (updatedProfile: UserProfile) => void;
  onAddLog?: (log: WorkoutLog) => void;
  onUpdateLog?: (log: WorkoutLog) => void;
  onDeleteLog?: (logId: string) => void;
  onBack: () => void;
}

const BIG_FIVE_DEFAULTS = [
  { exercise: '深蹲', date1: '', val1: '0 kg', date2: '', val2: '0 kg', growth: '0%', previousKg: 0, currentKg: 0, targetKg: 0 },
  { exercise: '卧推', date1: '', val1: '0 kg', date2: '', val2: '0 kg', growth: '0%', previousKg: 0, currentKg: 0, targetKg: 0 },
  { exercise: '硬拉', date1: '', val1: '0 kg', date2: '', val2: '0 kg', growth: '0%', previousKg: 0, currentKg: 0, targetKg: 0 },
  { exercise: '高翻', date1: '', val1: '0 kg', date2: '', val2: '0 kg', growth: '0%', previousKg: 0, currentKg: 0, targetKg: 0 },
  { exercise: '地雷管', date1: '', val1: '0 kg', date2: '', val2: '0 kg', growth: '0%', previousKg: 0, currentKg: 0, targetKg: 0 },
];

const FROSTED_PANEL_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(150deg, rgba(252, 251, 252, 0.86) 0%, rgba(254, 245, 249, 0.80) 100%)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
  borderColor: 'rgba(220, 200, 210, 0.85)',
  boxShadow: '0 8px 24px -16px rgba(33, 28, 30, 0.14)',
};

interface NumberStepperRowProps {
  label: string;
  value: number;
  unit: string;
  step?: number;
  min?: number;
  max?: number;
  decimals?: number;
  onChange: (nextValue: number) => void;
}

const NumberStepperRow: React.FC<NumberStepperRowProps> = ({
  label,
  value,
  unit,
  step = 0.5,
  min = 0,
  max = 300,
  decimals = 1,
  onChange,
}) => {
  const clampRound = (num: number) => {
    const clamped = Math.min(max, Math.max(min, num));
    const factor = Math.pow(10, decimals);
    return Math.round(clamped * factor) / factor;
  };

  return (
    <div className="flex items-center justify-between py-2.5 border-b-[0.5px] border-[#E7DAE0] last:border-b-0 gap-2">
      <div className="flex items-baseline gap-1.5 min-w-0">
        <span className="text-xs font-medium text-[#7E5C4E]">{label}</span>
        <span className="text-xs text-[#9B7B6D] font-mono">{unit}</span>
      </div>

      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            playSfx('tap');
            onChange(clampRound(value - step));
          }}
          className="lg-spring-btn w-7 h-7 rounded-lg bg-white border-[0.5px] border-[#DFCFD7] flex items-center justify-center text-[#7E5C4E] cursor-pointer"
          aria-label={`减少${label}`}
        >
          <Minus className="w-3.5 h-3.5" />
        </button>

        <input
          type="number"
          step={step}
          min={min}
          max={max}
          value={Number.isNaN(value) ? '' : value}
          onChange={(e) => {
            const parsed = parseFloat(e.target.value);
            if (!Number.isNaN(parsed)) {
              onChange(clampRound(parsed));
            }
          }}
          className="w-16 h-7 px-1.5 rounded-lg bg-white border-[0.5px] border-[#DFCFD7] text-center font-mono text-xs font-bold text-[#7E5C4E] focus:outline-hidden focus:border-[#AB1E56]"
        />

        <button
          type="button"
          onClick={() => {
            triggerHaptic('light');
            playSfx('tap');
            onChange(clampRound(value + step));
          }}
          className="lg-spring-btn w-7 h-7 rounded-lg bg-white border-[0.5px] border-[#DFCFD7] flex items-center justify-center text-[#7E5C4E] cursor-pointer"
          aria-label={`增加${label}`}
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};

export const PersonalDataPage: React.FC<PersonalDataPageProps> = ({
  userProfile,
  workoutLogs,
  planDays,
  onSave,
  onUpdateProfile,
  onAddLog,
  onUpdateLog,
  onDeleteLog,
  onBack,
}) => {
  const [chartEditor, setChartEditor] = useState<{
    open: boolean;
    section: ChartEditorSection;
  }>({ open: false, section: 'trend' });
  const [name, setName] = useState(userProfile.name);
  const [gender, setGender] = useState<BodyGender>(
    userProfile.gender === 'male' ? 'male' : 'female'
  );
  const [targetGoal, setTargetGoal] = useState(userProfile.targetGoal);
  const [weeklyTargetSessions, setWeeklyTargetSessions] = useState(
    userProfile.weeklyTargetSessions
  );
  const [measurements, setMeasurements] = useState<BodyMeasurements>({
    ...userProfile.bodyMeasurements,
  });

  const [strengthProgress, setStrengthProgress] = useState(() =>
    BIG_FIVE_DEFAULTS.map((def, idx) => {
      const existing =
        userProfile.strengthProgress.find((p) => p.exercise === def.exercise) ||
        userProfile.strengthProgress[idx];
      return existing ? { ...def, ...existing, exercise: def.exercise } : { ...def };
    })
  );

  const computedBmi = useMemo(() => {
    if (!measurements.heightCm || measurements.heightCm <= 0) return measurements.bmi;
    const heightM = measurements.heightCm / 100;
    return Math.round((measurements.weightKg / (heightM * heightM)) * 10) / 10;
  }, [measurements.heightCm, measurements.weightKg, measurements.bmi]);

  const computedWhr = useMemo(() => {
    if (!measurements.hipCm || measurements.hipCm <= 0) return measurements.whr;
    return Math.round((measurements.waistCm / measurements.hipCm) * 100) / 100;
  }, [measurements.waistCm, measurements.hipCm, measurements.whr]);

  const muscleRadarData = useMemo(() => {
    const counts: Record<string, number> = {
      BACK: 0,
      CHEST: 0,
      SHOULDERS: 0,
      CORE: 0,
      GLUTES: 0,
      LEGS: 0,
      ARMS: 0,
      PILATES_STRETCH: 0,
    };
    workoutLogs.forEach((log) => {
      log.exercises.forEach((ex) => {
        const done = ex.sets.filter((s) => s.completed).length;
        if (done <= 0) return;
        const cat =
          ex.category === 'LEGS_GLUTES'
            ? /臀|髋/.test(ex.exerciseName)
              ? 'GLUTES'
              : 'LEGS'
            : ex.category;
        if (counts[cat] !== undefined) {
          counts[cat] += done;
        }
      });
    });
    return calculateMuscleRadarData(counts);
  }, [workoutLogs]);

  const updateMeasurement = <K extends keyof BodyMeasurements>(
    key: K,
    val: BodyMeasurements[K]
  ) => {
    setMeasurements((prev) => ({
      ...prev,
      [key]: val,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerHaptic('success');
    playSfx('celebrate');

    const updatedMeasurements: BodyMeasurements = {
      ...measurements,
      bmi: computedBmi,
      whr: computedWhr,
    };

    onSave({
      ...userProfile,
      gender,
      name: name.trim() || userProfile.name,
      targetGoal: targetGoal.trim() || userProfile.targetGoal,
      heightCm: updatedMeasurements.heightCm,
      currentWeightKg: updatedMeasurements.weightKg,
      weeklyTargetSessions,
      bodyMeasurements: updatedMeasurements,
      strengthProgress,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-3 pb-10 text-[#7E5C4E]">
      {/* 顶部返回与保存栏 */}
      <div className="flex items-center justify-between py-1">
        <button
          type="button"
          onClick={() => {
            playSfx('tap');
            onBack();
          }}
          style={FROSTED_PANEL_STYLE}
          className="lg-spring-btn border-[0.5px] flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold text-[#7E5C4E] cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 text-[#AB1E56]" />
          <span>返回</span>
        </button>

        <h1 className="font-serif text-sm font-bold text-[#7E5C4E]">身体与训练数据</h1>

        <button
          type="submit"
          className="lg-spring-btn border-[0.5px] border-[#F1B6CD] bg-[#FDECF3] flex items-center gap-1 px-3 py-1.5 rounded-full text-[#AB1E56] text-xs font-serif font-bold cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>保存</span>
        </button>
      </div>

      {/* 核心围度与比例概览 */}
      <div style={FROSTED_PANEL_STYLE} className="rounded-[20px] border-[0.5px] p-3.5 lg-bounce-enter">
        <div className="grid grid-cols-2 gap-2 text-center">
          <div className="p-2 rounded-xl bg-white/90 border-[0.5px] border-[#E7DAE0]">
            <span className="text-xs text-[#9B7B6D] block">BMI</span>
            <span className="font-mono text-sm font-bold text-[#AB1E56]">{computedBmi}</span>
          </div>
          <div className="p-2 rounded-xl bg-white/90 border-[0.5px] border-[#E7DAE0]">
            <span className="text-xs text-[#9B7B6D] block">腰臀比</span>
            <span className="font-mono text-sm font-bold text-[#AB1E56]">{computedWhr}</span>
          </div>
        </div>
      </div>

      {/* 多维度趋势图表 */}
      <TrainingChartsPanel
        workoutLogs={workoutLogs}
        planDays={planDays}
        skillHistory={userProfile.bodyweightSkillHistory}
        onEditChart={
          onUpdateProfile
            ? (section) => setChartEditor({ open: true, section })
            : undefined
        }
      />

      {/* 雷达图：五维力量 + 肌群分布 */}
      <div style={FROSTED_PANEL_STYLE} className="rounded-[20px] border-[0.5px] p-3.5 space-y-4 lg-bounce-enter">
        <div>
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-serif text-xs font-bold text-[#7E5C4E]">五维力量雷达</h2>
            <div className="flex items-center gap-3 text-xs font-serif">
              <span className="flex items-center gap-1 text-[#7E5C4E]">
                <span className="w-2 h-2 rounded-full bg-[#D64C82]" />当前
              </span>
              <span className="flex items-center gap-1 text-[#9B7B6D]">
                <span className="w-2.5 h-0.5 border-b border-dashed border-[#9B7B6D]" />目标
              </span>
            </div>
          </div>
          <StrengthRadarChart
            strengthProgress={strengthProgress}
            strengthBenchmarks={userProfile.strengthBenchmarks}
            heightClass="h-56"
            textTone="dark"
          />
        </div>

        <div className="pt-3 border-t-[0.5px] border-[#E7DAE0]">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-serif text-xs font-bold text-[#7E5C4E]">肌群分布雷达</h2>
            <span className="text-xs font-mono text-[#9B7B6D]">历史分布</span>
          </div>
          <div className="h-56 w-full">
            <MuscleRadarChart data={muscleRadarData} size="expanded" showComparison={false} textTone="dark" />
          </div>
        </div>
      </div>

      {/* 五维重量编辑 */}
      <div style={FROSTED_PANEL_STYLE} className="rounded-[20px] border-[0.5px] p-3.5 lg-bounce-enter">
        <h2 className="font-serif text-xs font-bold text-[#7E5C4E] mb-2">五维力量重量</h2>
        <div className="divide-y divide-[#EDE3E8]">
          {strengthProgress.map((item, idx) => (
            <div
              key={item.exercise}
              className="py-2.5 flex items-center justify-between gap-2"
            >
              <span className="text-xs font-bold text-[#7E5C4E] w-14 shrink-0">{item.exercise}</span>
              <div className="flex items-center gap-2 flex-1 justify-end">
                <label className="flex items-center gap-1 text-xs text-[#AB1E56]">
                  <span>当前</span>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={item.currentKg ?? 0}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      const kg = Number.isNaN(val) ? 0 : Math.max(0, val);
                      const today = new Date().toISOString().split('T')[0];
                      const next = [...strengthProgress];
                      const hist = Array.isArray(next[idx].history) ? [...next[idx].history!] : [];
                      const tIdx = hist.findIndex((h) => h.date === today);
                      if (tIdx >= 0) hist[tIdx] = { date: today, kg };
                      else hist.push({ date: today, kg });
                      next[idx] = {
                        ...next[idx],
                        currentKg: kg,
                        val2: `${kg} kg`,
                        date2: today,
                        history: hist.sort((a, b) => a.date.localeCompare(b.date)),
                      };
                      setStrengthProgress(next);
                    }}
                    className="w-16 px-2 py-1 rounded-lg bg-white border-[0.5px] border-[#DFCFD7] text-center font-mono text-xs font-bold text-[#AB1E56] focus:outline-hidden focus:border-[#AB1E56]"
                  />
                </label>
                <label className="flex items-center gap-1 text-xs text-[#AB1E56]">
                  <span>目标</span>
                  <input
                    type="number"
                    step="0.5"
                    min="1"
                    value={item.targetKg ?? 1}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      const kg = Number.isNaN(val) ? 1 : Math.max(1, val);
                      const next = [...strengthProgress];
                      next[idx] = { ...next[idx], targetKg: kg };
                      setStrengthProgress(next);
                    }}
                    className="w-16 px-2 py-1 rounded-lg bg-white border-[0.5px] border-[#F1B6CD] text-center font-mono text-xs font-bold text-[#AB1E56] focus:outline-hidden focus:border-[#AB1E56]"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 基础指标 */}
      <div style={FROSTED_PANEL_STYLE} className="rounded-[20px] border-[0.5px] p-3.5 lg-bounce-enter">
        <h2 className="font-serif text-xs font-bold text-[#7E5C4E] mb-2">基础指标</h2>

        <div className="flex items-center justify-between py-2 border-b-[0.5px] border-[#E7DAE0] gap-3">
          <span className="text-xs font-medium text-[#7E5C4E] shrink-0">昵称</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-40 px-2.5 py-1 rounded-lg bg-white border-[0.5px] border-[#DFCFD7] text-xs text-right text-[#7E5C4E] focus:outline-hidden focus:border-[#AB1E56]"
          />
        </div>

        <div className="flex items-center justify-between py-2 border-b-[0.5px] border-[#E7DAE0] gap-3">
          <span className="text-xs font-medium text-[#7E5C4E] shrink-0">性别</span>
          <div className="inline-flex items-center gap-1.5">
            {(
              [
                { value: 'female', label: '女' },
                { value: 'male', label: '男' },
              ] as const
            ).map((opt) => {
              const active = gender === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setGender(opt.value);
                  }}
                  className={`min-w-[44px] px-3 py-1 rounded-lg border-[0.5px] text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                    active
                      ? 'bg-[#FADAE7]/85 border-[#E297B4] text-[#8E1B4A] font-bold'
                      : 'bg-white border-[#DFCFD7] text-[#7E5C4E]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <NumberStepperRow
          label="身高"
          value={measurements.heightCm}
          unit="cm"
          step={0.5}
          min={100}
          max={230}
          onChange={(v) => updateMeasurement('heightCm', v)}
        />
        <NumberStepperRow
          label="当前体重"
          value={measurements.weightKg}
          unit="kg"
          step={0.1}
          min={30}
          max={150}
          onChange={(v) => updateMeasurement('weightKg', v)}
        />
        <NumberStepperRow
          label="每周目标"
          value={weeklyTargetSessions}
          unit="次"
          step={1}
          min={1}
          max={14}
          decimals={0}
          onChange={setWeeklyTargetSessions}
        />

        <div className="flex items-center justify-between pt-2.5 gap-3">
          <span className="text-xs font-medium text-[#7E5C4E] shrink-0">训练目标</span>
          <input
            type="text"
            value={targetGoal}
            onChange={(e) => setTargetGoal(e.target.value)}
            className="flex-1 px-2.5 py-1 rounded-lg bg-white border-[0.5px] border-[#DFCFD7] text-xs text-right text-[#7E5C4E] focus:outline-hidden focus:border-[#AB1E56]"
          />
        </div>
      </div>

      {/* 身体围度 */}
      <div style={FROSTED_PANEL_STYLE} className="rounded-[20px] border-[0.5px] p-3.5 lg-bounce-enter">
        <h2 className="font-serif text-xs font-bold text-[#7E5C4E] mb-2">身体围度</h2>

        <NumberStepperRow
          label="腰围"
          value={measurements.waistCm}
          unit="cm"
          step={0.5}
          min={40}
          max={160}
          onChange={(v) => updateMeasurement('waistCm', v)}
        />
        <NumberStepperRow
          label="臀围"
          value={measurements.hipCm}
          unit="cm"
          step={0.5}
          min={50}
          max={180}
          onChange={(v) => updateMeasurement('hipCm', v)}
        />
        <NumberStepperRow
          label="大腿围"
          value={measurements.thighTopCm}
          unit="cm"
          step={0.5}
          min={30}
          max={100}
          onChange={(v) => updateMeasurement('thighTopCm', v)}
        />
        <NumberStepperRow
          label="小腿围"
          value={measurements.calfMaxCm}
          unit="cm"
          step={0.5}
          min={20}
          max={70}
          onChange={(v) => updateMeasurement('calfMaxCm', v)}
        />
        <NumberStepperRow
          label="肩宽"
          value={measurements.shoulderWidthCm}
          unit="cm"
          step={0.5}
          min={25}
          max={70}
          onChange={(v) => updateMeasurement('shoulderWidthCm', v)}
        />
        <NumberStepperRow
          label="单臂长"
          value={measurements.armLengthCm}
          unit="cm"
          step={0.5}
          min={30}
          max={100}
          onChange={(v) => updateMeasurement('armLengthCm', v)}
        />
        <NumberStepperRow
          label="颈围"
          value={measurements.neckCm}
          unit="cm"
          step={0.5}
          min={20}
          max={60}
          onChange={(v) => updateMeasurement('neckCm', v)}
        />
        <NumberStepperRow
          label="头围"
          value={measurements.headCm}
          unit="cm"
          step={0.5}
          min={40}
          max={75}
          onChange={(v) => updateMeasurement('headCm', v)}
        />
        <NumberStepperRow
          label="腕围"
          value={measurements.wristCm}
          unit="cm"
          step={0.5}
          min={10}
          max={30}
          onChange={(v) => updateMeasurement('wristCm', v)}
        />
        <NumberStepperRow
          label="踝围"
          value={measurements.ankleCm}
          unit="cm"
          step={0.5}
          min={12}
          max={40}
          onChange={(v) => updateMeasurement('ankleCm', v)}
        />

        <div className="flex items-center justify-between pt-2.5 gap-3">
          <span className="text-xs font-medium text-[#7E5C4E] shrink-0">胸围</span>
          <input
            type="text"
            value={measurements.chest}
            onChange={(e) => updateMeasurement('chest', e.target.value)}
            className="w-32 px-2.5 py-1 rounded-lg bg-white border-[0.5px] border-[#DFCFD7] text-xs text-right font-mono text-[#7E5C4E] focus:outline-hidden focus:border-[#AB1E56]"
          />
        </div>
      </div>

      {onUpdateProfile && (
        <ChartRecordEditorModal
          isOpen={chartEditor.open}
          initialSection={chartEditor.section}
          userProfile={userProfile}
          workoutLogs={workoutLogs}
          onClose={() => setChartEditor((prev) => ({ ...prev, open: false }))}
          onUpdateProfile={onUpdateProfile}
          onAddLog={onAddLog}
          onUpdateLog={onUpdateLog}
          onDeleteLog={onDeleteLog}
        />
      )}
    </form>
  );
};
