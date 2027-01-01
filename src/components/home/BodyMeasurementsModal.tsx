import React, { useEffect, useMemo, useState } from 'react';
import Body, { ExtendedBodyPart, Slug } from '@mjcdev/react-body-highlighter';
import {
  BodyGender,
  BodyMeasurements,
  CoachContextProfile,
  ExperienceLevel,
  InjurySeverity,
  TrainingEnvironment,
  UserProfile,
} from '../../types';
import { playSfx } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/storage';
import {
  PINK_MODAL_BTN_PRIMARY_CLASS,
  PINK_MODAL_INPUT_CLASS,
  PinkFrameModal,
} from '../common/PinkFrameModal';
import { ChevronDown } from 'lucide-react';

export type ProfileModalTab = 'body' | 'context';

interface BodyMeasurementsModalProps {
  isOpen: boolean;
  initialTab?: ProfileModalTab;
  userProfile: UserProfile;
  onClose: () => void;
  onSave: (profile: UserProfile) => void;
}

interface NumericFieldDef {
  key: Exclude<keyof BodyMeasurements, 'bmi' | 'whr' | 'chest' | 'waistHistoryMinCm'>;
  label: string;
  unit: string;
  step: number;
}

const BODY_PREVIEW_COLORS = ['#F1E7EB', '#D6B7C6', '#F8EEF2'];

const BODY_PREVIEW_SLUGS: Slug[] = [
  'neck',
  'trapezius',
  'deltoids',
  'chest',
  'biceps',
  'triceps',
  'forearm',
  'hands',
  'upper-back',
  'abs',
  'obliques',
  'lower-back',
  'gluteal',
  'adductors',
  'quadriceps',
  'hamstring',
  'knees',
  'tibialis',
  'calves',
  'ankles',
  'feet',
];

const BODY_PREVIEW_DATA: ExtendedBodyPart[] = [
  ...BODY_PREVIEW_SLUGS.map((slug) => ({ slug, intensity: 1 })),
  { slug: 'hair', intensity: 2 },
  { slug: 'head', intensity: 3 },
];

const GENDER_OPTIONS: Array<{ value: BodyGender; label: string }> = [
  { value: 'female', label: '女' },
  { value: 'male', label: '男' },
];

const BASIC_PROFILE_FIELDS: Array<{
  key: 'heightCm' | 'weightKg';
  label: string;
  unit: string;
  step: number;
}> = [
  { key: 'heightCm', label: '身高', unit: 'cm', step: 0.5 },
  { key: 'weightKg', label: '体重', unit: 'kg', step: 0.1 },
];

const CIRCUMFERENCE_FIELDS: NumericFieldDef[] = [
  { key: 'waistCm', label: '腰围', unit: 'cm', step: 0.5 },
  { key: 'hipCm', label: '臀围', unit: 'cm', step: 0.5 },
  { key: 'shoulderWidthCm', label: '肩宽', unit: 'cm', step: 0.5 },
  { key: 'thighTopCm', label: '大腿上围', unit: 'cm', step: 0.5 },
  { key: 'thighMidCm', label: '大腿中围', unit: 'cm', step: 0.5 },
  { key: 'calfMaxCm', label: '小腿围', unit: 'cm', step: 0.5 },
  { key: 'armLengthCm', label: '臂长', unit: 'cm', step: 0.5 },
  { key: 'neckCm', label: '颈围', unit: 'cm', step: 0.5 },
  { key: 'headCm', label: '头围', unit: 'cm', step: 0.5 },
  { key: 'wristCm', label: '腕围', unit: 'cm', step: 0.1 },
  { key: 'ankleCm', label: '踝围', unit: 'cm', step: 0.1 },
  { key: 'crotchHeightCm', label: '会阴高', unit: 'cm', step: 0.5 },
  { key: 'sittingHeightCm', label: '坐高', unit: 'cm', step: 0.5 },
];

const SPORT_PREF_OPTIONS = [
  '力量举',
  '增肌塑形',
  '爆发体能',
  '跑步骑行',
  '普拉提瑜伽',
  '球类户外',
];

const EXPERIENCE_OPTIONS: Array<{ value: ExperienceLevel; label: string }> = [
  { value: 'beginner', label: '新手' },
  { value: 'intermediate', label: '进阶' },
  { value: 'advanced', label: '资深' },
];

const ENV_OPTIONS: Array<{ value: TrainingEnvironment; label: string }> = [
  { value: 'commercial_gym', label: '健身房' },
  { value: 'home_gym', label: '居家' },
  { value: 'bodyweight_only', label: '自重' },
];

const ENV_EQUIPMENT_PRESET: Record<TrainingEnvironment, string[]> = {
  commercial_gym: ['杠铃', '哑铃', '史密斯', '龙门架', '固定器械', '单杠'],
  home_gym: ['哑铃', '弹力带', '壶铃'],
  bodyweight_only: ['弹力带', '单杠'],
};

const INJURY_REGIONS = ['颈', '左肩', '右肩', '下背', '髋', '左膝', '右膝', '手腕'];

const EQUIPMENT_LIST = [
  '杠铃',
  '哑铃',
  '史密斯',
  '龙门架',
  '固定器械',
  '弹力带',
  '壶铃',
  '单杠',
];

const PARQ_ITEMS: Array<{
  key: keyof CoachContextProfile['parqFlags'];
  label: string;
}> = [
  { key: 'heartCondition', label: '心血管提示' },
  { key: 'chestPain', label: '运动胸痛' },
  { key: 'dizziness', label: '头晕或晕厥' },
  { key: 'jointRestriction', label: '骨关节医嘱限制' },
  { key: 'bloodPressureMeds', label: '血压/心脏处方药' },
  { key: 'chronicCondition', label: '呼吸或代谢慢病' },
  { key: 'recentSurgeryOrPregnancy', label: '近期手术或特殊恢复' },
];

function buildInitialContext(userProfile: UserProfile): CoachContextProfile {
  if (userProfile.coachContext) {
    return {
      ...userProfile.coachContext,
      equipment: [...(userProfile.coachContext.equipment || [])],
      sportPreferences: [...(userProfile.coachContext.sportPreferences || [])],
      injuries: [...(userProfile.coachContext.injuries || [])],
      parqFlags: {
        heartCondition: Boolean(userProfile.coachContext.parqFlags?.heartCondition),
        chestPain: Boolean(userProfile.coachContext.parqFlags?.chestPain),
        dizziness: Boolean(userProfile.coachContext.parqFlags?.dizziness),
        jointRestriction: Boolean(userProfile.coachContext.parqFlags?.jointRestriction),
        bloodPressureMeds: Boolean(userProfile.coachContext.parqFlags?.bloodPressureMeds),
        chronicCondition: Boolean(userProfile.coachContext.parqFlags?.chronicCondition),
        recentSurgeryOrPregnancy: Boolean(
          userProfile.coachContext.parqFlags?.recentSurgeryOrPregnancy
        ),
      },
      extraNote: userProfile.coachContext.extraNote || '',
    };
  }

  const legacyNotes = (userProfile.injuriesAndNotes || [])
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    experienceLevel: 'intermediate',
    environment: 'commercial_gym',
    daysPerWeek: Math.max(1, Math.min(7, userProfile.weeklyTargetSessions || 4)),
    sessionMinutes: 60,
    equipment: [...ENV_EQUIPMENT_PRESET.commercial_gym],
    sportPreferences: (userProfile.sportsPreferences || []).filter((p) =>
      SPORT_PREF_OPTIONS.includes(p)
    ),
    injuries: [],
    parqFlags: {
      heartCondition: false,
      chestPain: false,
      dizziness: false,
      jointRestriction: false,
      bloodPressureMeds: false,
      chronicCondition: false,
      recentSurgeryOrPregnancy: false,
    },
    extraNote: legacyNotes.join('；'),
  };
}

export const BodyMeasurementsModal: React.FC<BodyMeasurementsModalProps> = ({
  isOpen,
  initialTab = 'body',
  userProfile,
  onClose,
  onSave,
}) => {
  const [activeTab, setActiveTab] = useState<ProfileModalTab>(initialTab);
  const [gender, setGender] = useState<BodyGender>(
    userProfile.gender === 'male' ? 'male' : 'female'
  );
  const [measurements, setMeasurements] = useState<BodyMeasurements>(userProfile.bodyMeasurements);
  const [ctx, setCtx] = useState<CoachContextProfile>(() => buildInitialContext(userProfile));
  const [parqOpen, setParqOpen] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setGender(userProfile.gender === 'male' ? 'male' : 'female');
    setMeasurements(userProfile.bodyMeasurements);
    setCtx(buildInitialContext(userProfile));
    setParqOpen(false);
  }, [isOpen, initialTab, userProfile]);

  const computed = useMemo(() => {
    const bmi =
      measurements.heightCm > 0
        ? Math.round((measurements.weightKg / Math.pow(measurements.heightCm / 100, 2)) * 10) / 10
        : measurements.bmi;
    const whr =
      measurements.hipCm > 0
        ? Math.round((measurements.waistCm / measurements.hipCm) * 100) / 100
        : measurements.whr;
    const legRatio =
      measurements.heightCm > 0 && measurements.crotchHeightCm > 0
        ? Math.round((measurements.crotchHeightCm / measurements.heightCm) * 1000) / 10
        : 0;
    return { bmi, whr, legRatio };
  }, [measurements]);

  const setNumericField = (
    key: Exclude<keyof BodyMeasurements, 'bmi' | 'whr' | 'chest' | 'waistHistoryMinCm'>,
    raw: string
  ) => {
    const value = parseFloat(raw);
    const safe = Number.isNaN(value) ? 0 : Math.max(0, value);
    setMeasurements((prev) => ({ ...prev, [key]: safe }));
  };

  const handleToggleSportPref = (item: string) => {
    playSfx('tap');
    setCtx((prev) => {
      const list = prev.sportPreferences || [];
      return {
        ...prev,
        sportPreferences: list.includes(item)
          ? list.filter((p) => p !== item)
          : [...list, item],
      };
    });
  };

  const handleSetEnvironment = (env: TrainingEnvironment) => {
    playSfx('tap');
    setCtx((prev) => ({
      ...prev,
      environment: env,
      equipment: [...ENV_EQUIPMENT_PRESET[env]],
    }));
  };

  const handleToggleEquipment = (item: string) => {
    playSfx('tap');
    setCtx((prev) => ({
      ...prev,
      equipment: prev.equipment.includes(item)
        ? prev.equipment.filter((e) => e !== item)
        : [...prev.equipment, item],
    }));
  };

  const getInjurySeverity = (region: string): InjurySeverity | null =>
    ctx.injuries.find((i) => i.region === region)?.severity ?? null;

  const handleCycleInjury = (region: string) => {
    playSfx('tap');
    setCtx((prev) => {
      const current = prev.injuries.find((i) => i.region === region)?.severity ?? null;
      let nextInjuries = prev.injuries.filter((i) => i.region !== region);
      if (current === null) {
        nextInjuries = [...nextInjuries, { region, severity: 'mild' }];
      } else if (current === 'mild') {
        nextInjuries = [...nextInjuries, { region, severity: 'avoid' }];
      }
      return { ...prev, injuries: nextInjuries };
    });
  };

  const handleToggleParq = (key: keyof CoachContextProfile['parqFlags']) => {
    playSfx('tap');
    setCtx((prev) => ({
      ...prev,
      parqFlags: {
        ...prev.parqFlags,
        [key]: !prev.parqFlags[key],
      },
    }));
  };

  const activeParqCount = Object.values(ctx.parqFlags).filter(Boolean).length;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedMeasurements: BodyMeasurements = {
      ...measurements,
      bmi: computed.bmi,
      whr: computed.whr,
    };
    const cleanedCtx: CoachContextProfile = {
      ...ctx,
      extraNote: ctx.extraNote.trim(),
    };
    onSave({
      ...userProfile,
      gender,
      heightCm: updatedMeasurements.heightCm,
      currentWeightKg: updatedMeasurements.weightKg,
      weeklyTargetSessions: cleanedCtx.daysPerWeek,
      bodyMeasurements: updatedMeasurements,
      coachContext: cleanedCtx,
      sportsPreferences: cleanedCtx.sportPreferences || userProfile.sportsPreferences,
    });
    playSfx('success');
    triggerHaptic('success');
    onClose();
  };

  return (
    <PinkFrameModal
      isOpen={isOpen}
      onClose={onClose}
      title={null}
      hideHeaderBorder
      asForm
      onSubmit={handleSave}
      maxWidthClass="max-w-sm"
      maxHeightClass="max-h-[84dvh]"
      bodyClassName="px-4 pt-0 pb-3.5 space-y-4"
      footer={
        <button
          type="submit"
          className={`${PINK_MODAL_BTN_PRIMARY_CLASS} w-full h-9`}
        >
          保存
        </button>
      }
    >
      {/* 二折页切换：身体维度 / 训练与偏好 */}
      <div
        className="grid grid-cols-2 border-b-[0.5px]"
        style={{ borderColor: 'rgba(213, 105, 137, 0.24)' }}
      >
        {(
          [
            { id: 'body', label: '身体维度' },
            { id: 'context', label: '训练与偏好' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (activeTab === tab.id) return;
                playSfx('tap');
                setActiveTab(tab.id);
              }}
              className={`relative pb-2 text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                isActive
                  ? 'font-bold text-[#AB1E56]'
                  : 'font-medium text-[#9B7B6D] hover:text-[#7E5C4E]'
              }`}
            >
              {tab.label}
              <span
                aria-hidden="true"
                className={`absolute left-4 right-4 bottom-0 h-[1.5px] bg-[#AB1E56] transition-opacity duration-[250ms] ease-out ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>

      {activeTab === 'body' ? (
        <div className="space-y-4">
          {/* 顶部自动计算指标：BMI / 腰臀比 / 身腿比 */}
          <div className="grid grid-cols-3 gap-2 text-center pb-3 border-b-[0.5px] border-[#D56989]/20">
            <div>
              <div className="text-xs text-[#9B7B6D]">BMI</div>
              <div className="text-sm font-bold text-[#8E1B4A] tabular-nums mt-0.5">
                {computed.bmi.toFixed(1)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9B7B6D]">腰臀比</div>
              <div className="text-sm font-bold text-[#8E1B4A] tabular-nums mt-0.5">
                {computed.whr.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#9B7B6D]">身腿比</div>
              <div className="text-sm font-bold text-[#8E1B4A] tabular-nums mt-0.5">
                {computed.legRatio > 0 ? `${computed.legRatio.toFixed(1)}%` : '-'}
              </div>
            </div>
          </div>

          {/* 性别与身体图示 */}
          <section className="space-y-2.5 pb-3 border-b-[0.5px] border-[#D56989]/20">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-[#9B7B6D] shrink-0">性别</span>
              <div className="inline-flex items-center gap-1.5">
                {GENDER_OPTIONS.map((opt) => {
                  const active = gender === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        playSfx('tap');
                        setGender(opt.value);
                      }}
                      className={`min-w-[44px] px-3 py-1 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                        active
                          ? 'bg-[#FADAE7]/85 border-[#E297B4] text-[#8E1B4A] font-bold'
                          : 'bg-white/55 border-[#E5D3DC] text-[#7E5C4E] hover:bg-white/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 items-center justify-items-center pt-0.5 select-none">
              <div className="flex flex-col items-center">
                <Body
                  data={BODY_PREVIEW_DATA}
                  gender={gender}
                  side="front"
                  scale={0.34}
                  colors={BODY_PREVIEW_COLORS}
                  border="#B39689"
                />
                <span className="text-xs text-[#9B7B6D] mt-0.5">正面</span>
              </div>
              <div className="flex flex-col items-center">
                <Body
                  data={BODY_PREVIEW_DATA}
                  gender={gender}
                  side="back"
                  scale={0.34}
                  colors={BODY_PREVIEW_COLORS}
                  border="#B39689"
                />
                <span className="text-xs text-[#9B7B6D] mt-0.5">背面</span>
              </div>
            </div>
          </section>

          {/* 基础指标 */}
          <section className="space-y-2">
            <div className="text-xs font-bold text-[#9B7B6D]">基础指标</div>
            <div className="space-y-1.5">
              {BASIC_PROFILE_FIELDS.map((field) => (
                <div key={field.key} className="flex items-center justify-between gap-2 py-0.5">
                  <span className="text-xs text-[#7E5C4E] shrink-0">{field.label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step={field.step}
                      min={0}
                      inputMode="decimal"
                      value={measurements[field.key] === 0 ? '' : measurements[field.key]}
                      placeholder="0"
                      onChange={(e) => setNumericField(field.key, e.target.value)}
                      aria-label={field.label}
                      className={`${PINK_MODAL_INPUT_CLASS} !w-20 h-8 text-center font-bold tabular-nums px-2`}
                    />
                    <span className="text-xs text-[#9B7B6D] w-6 text-right shrink-0">
                      {field.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 身体围度 */}
          <section className="space-y-2 pt-3 border-t-[0.5px] border-[#D56989]/20">
            <div className="text-xs font-bold text-[#9B7B6D]">身体围度</div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 py-0.5">
                <span className="text-xs text-[#7E5C4E] shrink-0">胸围</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={measurements.chest}
                    onChange={(e) =>
                      setMeasurements((prev) => ({ ...prev, chest: e.target.value }))
                    }
                    aria-label="胸围"
                    className={`${PINK_MODAL_INPUT_CLASS} !w-20 h-8 px-2 text-center font-bold`}
                  />
                  <span className="w-6 shrink-0" />
                </div>
              </div>

              {CIRCUMFERENCE_FIELDS.map((field) => (
                <div key={field.key} className="flex items-center justify-between gap-2 py-0.5">
                  <span className="text-xs text-[#7E5C4E] shrink-0">{field.label}</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      step={field.step}
                      min={0}
                      inputMode="decimal"
                      value={
                        (measurements[field.key] as number) === 0
                          ? ''
                          : (measurements[field.key] as number)
                      }
                      placeholder="0"
                      onChange={(e) => setNumericField(field.key, e.target.value)}
                      aria-label={field.label}
                      className={`${PINK_MODAL_INPUT_CLASS} !w-20 h-8 text-center font-bold tabular-nums px-2`}
                    />
                    <span className="text-xs text-[#9B7B6D] w-6 text-right shrink-0">
                      {field.unit}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 运动偏好筛查 */}
          <section className="space-y-2">
            <div className="text-xs font-bold text-[#7E5C4E]">运动偏好</div>
            <div className="grid grid-cols-3 gap-1.5">
              {SPORT_PREF_OPTIONS.map((item) => {
                const active = (ctx.sportPreferences || []).includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleToggleSportPref(item)}
                    className={`h-8 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                      active
                        ? 'bg-[#FADAE7]/85 border-[#E297B4] text-[#8E1B4A] font-bold'
                        : 'bg-white/55 border-[#E5D3DC] text-[#7E5C4E] hover:bg-white/80'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 经验 / 场地 / 频次 */}
          <section className="space-y-3 pt-3 border-t-[0.5px] border-[#D56989]/20">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#9B7B6D] shrink-0">经验</span>
              <div className="inline-flex items-center gap-1.5">
                {EXPERIENCE_OPTIONS.map((opt) => {
                  const active = ctx.experienceLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        playSfx('tap');
                        setCtx((prev) => ({ ...prev, experienceLevel: opt.value }));
                      }}
                      className={`px-2.5 py-1 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                        active
                          ? 'bg-[#FADAE7]/85 border-[#E297B4] text-[#8E1B4A] font-bold'
                          : 'bg-white/55 border-[#E5D3DC] text-[#7E5C4E] hover:bg-white/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-[#9B7B6D] shrink-0">场地</span>
              <div className="inline-flex items-center gap-1.5">
                {ENV_OPTIONS.map((opt) => {
                  const active = ctx.environment === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleSetEnvironment(opt.value)}
                      className={`px-2.5 py-1 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                        active
                          ? 'bg-[#FADAE7]/85 border-[#E297B4] text-[#8E1B4A] font-bold'
                          : 'bg-white/55 border-[#E5D3DC] text-[#7E5C4E] hover:bg-white/80'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[#9B7B6D] shrink-0">周练</span>
                <input
                  type="number"
                  min={1}
                  max={7}
                  inputMode="numeric"
                  value={ctx.daysPerWeek}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) {
                      setCtx((prev) => ({ ...prev, daysPerWeek: Math.max(1, Math.min(7, n)) }));
                    }
                  }}
                  aria-label="每周训练天数"
                  className={`${PINK_MODAL_INPUT_CLASS} !w-12 h-7 text-center font-bold tabular-nums`}
                />
                <span className="text-[#9B7B6D]">天</span>
              </div>

              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-[#9B7B6D] shrink-0">单次</span>
                <input
                  type="number"
                  min={15}
                  max={180}
                  step={5}
                  inputMode="numeric"
                  value={ctx.sessionMinutes}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    if (!Number.isNaN(n)) {
                      setCtx((prev) => ({
                        ...prev,
                        sessionMinutes: Math.max(15, Math.min(180, n)),
                      }));
                    }
                  }}
                  aria-label="单次训练分钟数"
                  className={`${PINK_MODAL_INPUT_CLASS} !w-14 h-7 text-center font-bold tabular-nums`}
                />
                <span className="text-[#9B7B6D]">分</span>
              </div>
            </div>
          </section>

          {/* 伤病与受限 */}
          <section className="space-y-2 pt-3 border-t-[0.5px] border-[#D56989]/20">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-[#7E5C4E]">伤病与受限</span>
              <span className="text-[#B39689]">轻 / 避</span>
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {INJURY_REGIONS.map((region) => {
                const severity = getInjurySeverity(region);
                const cls =
                  severity === 'avoid'
                    ? 'bg-[#FFE8EC] border-[#E5484D]/55 text-[#CE2C31] font-bold'
                    : severity === 'mild'
                    ? 'bg-[#FFF5D6] border-[#E2A93B]/55 text-[#9A5B00] font-bold'
                    : 'bg-white/55 border-[#E5D3DC] text-[#7E5C4E] hover:bg-white/80';
                return (
                  <button
                    key={region}
                    type="button"
                    onClick={() => handleCycleInjury(region)}
                    className={`h-8 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-[250ms] ease-out flex items-center justify-center gap-0.5 ${cls}`}
                  >
                    <span>{region}</span>
                    {severity === 'mild' && <span>轻</span>}
                    {severity === 'avoid' && <span>避</span>}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 可用器械 */}
          <section className="space-y-2 pt-3 border-t-[0.5px] border-[#D56989]/20">
            <span className="block text-xs font-bold text-[#7E5C4E]">可用器械</span>
            <div className="grid grid-cols-4 gap-1.5">
              {EQUIPMENT_LIST.map((item) => {
                const active = ctx.equipment.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => handleToggleEquipment(item)}
                    className={`h-8 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                      active
                        ? 'bg-[#FADAE7]/85 border-[#E297B4] text-[#8E1B4A] font-bold'
                        : 'bg-white/55 border-[#E5D3DC] text-[#9B7B6D] hover:bg-white/80'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </section>

          {/* PAR-Q 健康筛查 */}
          <section className="pt-3 border-t-[0.5px] border-[#D56989]/20">
            <button
              type="button"
              onClick={() => {
                playSfx('tap');
                setParqOpen((prev) => !prev);
              }}
              className="w-full flex items-center justify-between text-xs cursor-pointer"
            >
              <span className="font-bold text-[#7E5C4E]">健康筛查 (PAR-Q)</span>
              <span className="flex items-center gap-1 text-[#9B7B6D]">
                {activeParqCount > 0 && (
                  <span className="text-[#AB1E56] font-bold">{activeParqCount} 项</span>
                )}
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-[250ms] ease-out ${
                    parqOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </button>

            {parqOpen && (
              <div className="mt-2.5 space-y-1.5">
                {PARQ_ITEMS.map((item) => {
                  const checked = ctx.parqFlags[item.key];
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-2 py-1 text-xs"
                    >
                      <span className="text-[#7E5C4E]">{item.label}</span>
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            if (!checked) handleToggleParq(item.key);
                          }}
                          className={`px-2.5 py-0.5 rounded-[8px] border-[0.5px] cursor-pointer transition-colors duration-[250ms] ease-out ${
                            checked
                              ? 'bg-[#FFE8EC] border-[#E5484D]/55 text-[#CE2C31] font-bold'
                              : 'bg-white/55 border-[#E5D3DC] text-[#9B7B6D]'
                          }`}
                        >
                          是
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (checked) handleToggleParq(item.key);
                          }}
                          className={`px-2.5 py-0.5 rounded-[8px] border-[0.5px] cursor-pointer transition-colors duration-[250ms] ease-out ${
                            !checked
                              ? 'bg-[#FADAE7]/85 border-[#E297B4] text-[#8E1B4A] font-bold'
                              : 'bg-white/55 border-[#E5D3DC] text-[#9B7B6D]'
                          }`}
                        >
                          否
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* 单行可选补充 */}
          <section className="pt-3 border-t-[0.5px] border-[#D56989]/20">
            <input
              type="text"
              value={ctx.extraNote}
              onChange={(e) => setCtx((prev) => ({ ...prev, extraNote: e.target.value }))}
              placeholder="可选补充"
              aria-label="训练档案可选补充"
              className={`${PINK_MODAL_INPUT_CLASS} h-9 px-3`}
            />
          </section>
        </div>
      )}
    </PinkFrameModal>
  );
};

