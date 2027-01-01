import React, { useMemo, useState } from 'react';
import {
  ExerciseItem,
  PlanDay,
  StrengthProgressEntry,
  UserProfile,
  WorkoutLog,
} from '../../types';
import { calculateMuscleRadarData } from '../../data/openSourceFitnessHub';
import {
  formatStrengthUnitLabel,
  StrengthRadarChart,
} from '../common/StrengthRadarChart';
import { StrengthGrowthModal } from '../common/StrengthGrowthModal';
import { MuscleRadarChart } from '../common/MuscleRadarChart';
import { BodyContourCard } from './BodyContourCard';
import { BodyMeasurementsModal, ProfileModalTab } from './BodyMeasurementsModal';
import { GoalAnalyticsSection } from './GoalAnalyticsSection';
import { playSfx } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/storage';
import { Download } from 'lucide-react';

interface OverviewPageProps {
  userProfile: UserProfile;
  workoutLogs: WorkoutLog[];
  planDays: PlanDay[];
  exercises?: ExerciseItem[];
  onUpdateProfile: (profile: UserProfile) => void;
  onAddLog?: (log: WorkoutLog) => void;
  onUpdateLog?: (log: WorkoutLog) => void;
  onDeleteLog?: (logId: string) => void;
  onShowToast?: (msg: string) => void;
  onOpenDetailPage: () => void;
}

const EXP_LABEL: Record<string, string> = {
  beginner: '新手',
  intermediate: '进阶',
  advanced: '资深',
};

const ENV_LABEL: Record<string, string> = {
  commercial_gym: '健身房',
  home_gym: '居家',
  bodyweight_only: '自重',
};

function buildOverviewMarkdown(
  userProfile: UserProfile,
  workoutLogs: WorkoutLog[]
): string {
  const m = userProfile.bodyMeasurements;
  const heightM = m.heightCm > 0 ? m.heightCm / 100 : 1;
  const bmi = m.heightCm > 0 ? (m.weightKg / (heightM * heightM)).toFixed(1) : String(m.bmi);
  const whr = m.hipCm > 0 ? (m.waistCm / m.hipCm).toFixed(2) : String(m.whr);
  const legRatio =
    m.heightCm > 0 && m.crotchHeightCm > 0
      ? `${((m.crotchHeightCm / m.heightCm) * 100).toFixed(1)}%`
      : '-';

  const totalVolume = workoutLogs.reduce((acc, l) => acc + (l.totalVolumeKg || 0), 0);
  const totalMinutes = workoutLogs.reduce((acc, l) => acc + (l.durationMinutes || 0), 0);
  const totalSets = workoutLogs.reduce(
    (acc, l) =>
      acc + l.exercises.reduce((ea, ex) => ea + ex.sets.filter((s) => s.completed).length, 0),
    0
  );
  const avgRpe =
    workoutLogs.length > 0
      ? (workoutLogs.reduce((acc, l) => acc + (l.rpe || 0), 0) / workoutLogs.length).toFixed(1)
      : '0.0';

  const today = new Date();
  const dateTag = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
    today.getDate()
  ).padStart(2, '0')}`;

  const lines: string[] = [
    `# ${userProfile.name} 训练与身体数据`,
    '',
    `导出日期: ${dateTag}`,
    `训练目标: ${userProfile.targetGoal}`,
    '',
    '## 核心概览',
    '',
    '| 指标 | 数值 |',
    '| --- | --- |',
    `| 性别 | ${userProfile.gender === 'male' ? '男' : '女'} |`,
    `| 身高 | ${m.heightCm} cm |`,
    `| 当前体重 | ${m.weightKg} kg |`,
    `| BMI | ${bmi} |`,
    `| 腰臀比 (WHR) | ${whr} |`,
    `| 身腿比 | ${legRatio} |`,
    `| 累计训练 | ${workoutLogs.length} 次 |`,
    `| 累计负荷 | ${(totalVolume / 1000).toFixed(1)} t |`,
    `| 累计组数 | ${totalSets} 组 |`,
    `| 累计时长 | ${totalMinutes} 分钟 |`,
    `| 平均 RPE | ${avgRpe} |`,
    '',
    '## 身体围度',
    '',
    '| 部位 | 数值 |',
    '| --- | --- |',
    `| 胸围 | ${m.chest} |`,
    `| 腰围 | ${m.waistCm} cm |`,
    `| 臀围 | ${m.hipCm} cm |`,
    `| 肩宽 | ${m.shoulderWidthCm} cm |`,
    `| 大腿上围 | ${m.thighTopCm} cm |`,
    `| 大腿中围 | ${m.thighMidCm} cm |`,
    `| 小腿围 | ${m.calfMaxCm} cm |`,
    `| 臂长 | ${m.armLengthCm} cm |`,
    `| 颈围 | ${m.neckCm} cm |`,
    `| 头围 | ${m.headCm} cm |`,
    `| 腕围 | ${m.wristCm} cm |`,
    `| 踝围 | ${m.ankleCm} cm |`,
    `| 会阴高 | ${m.crotchHeightCm} cm |`,
    `| 坐高 | ${m.sittingHeightCm} cm |`,
    '',
    '## 五维突破',
    '',
    '| 项目 | 当前 | 目标 |',
    '| --- | --- | --- |',
    ...userProfile.strengthProgress.map((p) => {
      const unitText = formatStrengthUnitLabel(p.unit);
      return `| ${p.exercise} | ${p.currentKg ?? p.val2} ${unitText} | ${p.targetKg ?? '-'} ${unitText} |`;
    }),
  ];

  const ctx = userProfile.coachContext;
  if (ctx) {
    lines.push(
      '',
      '## 训练档案 (AI Context)',
      '',
      `- 经验: ${EXP_LABEL[ctx.experienceLevel] || ctx.experienceLevel}`,
      `- 场地: ${ENV_LABEL[ctx.environment] || ctx.environment}`,
      `- 频次: 每周 ${ctx.daysPerWeek} 天 / 单次 ${ctx.sessionMinutes} 分钟`,
      `- 运动偏好: ${
        ctx.sportPreferences && ctx.sportPreferences.length > 0
          ? ctx.sportPreferences.join('、')
          : '未设置'
      }`,
      `- 可用器械: ${ctx.equipment.length > 0 ? ctx.equipment.join('、') : '无'}`,
      `- 伤病与受限: ${
        ctx.injuries.length > 0
          ? ctx.injuries
              .map((i) => `${i.region}(${i.severity === 'avoid' ? '规避' : '轻微不适'})`)
              .join('、')
          : '无'
      }`,
      `- PAR-Q 提示: 心血管=${ctx.parqFlags.heartCondition ? '是' : '否'}, 胸痛=${
        ctx.parqFlags.chestPain ? '是' : '否'
      }, 头晕晕厥=${ctx.parqFlags.dizziness ? '是' : '否'}, 骨关节医嘱=${
        ctx.parqFlags.jointRestriction ? '是' : '否'
      }, 血压/心脏用药=${ctx.parqFlags.bloodPressureMeds ? '是' : '否'}, 慢病=${
        ctx.parqFlags.chronicCondition ? '是' : '否'
      }, 术后或特殊恢复=${ctx.parqFlags.recentSurgeryOrPregnancy ? '是' : '否'}`
    );
    if (ctx.extraNote.trim()) {
      lines.push(`- 补充: ${ctx.extraNote.trim()}`);
    }
  } else {
    if (userProfile.injuriesAndNotes.length > 0) {
      lines.push('', '## 身体备注', '');
      userProfile.injuriesAndNotes.forEach((n) => lines.push(`- ${n}`));
    }
    if (userProfile.sportsPreferences.length > 0) {
      lines.push('', '## 数据与偏好', '');
      userProfile.sportsPreferences.forEach((p) => lines.push(`- ${p}`));
    }
  }

  if (workoutLogs.length > 0) {
    const recent = [...workoutLogs]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 15);
    lines.push(
      '',
      '## 近期训练记录',
      '',
      '| 日期 | 项目 | 时长 | 负荷 | RPE | 备注 |',
      '| --- | --- | --- | --- | --- | --- |',
      ...recent.map(
        (l) =>
          `| ${l.date} | ${l.dayName} | ${l.durationMinutes}m | ${l.totalVolumeKg} kg | ${l.rpe} | ${(
            l.reflectionNotes || ''
          )
            .replace(/\|/g, '/')
            .replace(/\n/g, ' ')} |`
      )
    );
  }

  lines.push('');
  return lines.join('\n');
}

export const OverviewPage: React.FC<OverviewPageProps> = ({
  userProfile,
  workoutLogs,
  planDays,
  exercises,
  onUpdateProfile,
  onShowToast,
}) => {
  const m = userProfile.bodyMeasurements;
  const [radarTab, setRadarTab] = useState<'strength' | 'muscle'>('strength');
  const [isStrengthModalOpen, setIsStrengthModalOpen] = useState(false);
  const [isMeasurementsModalOpen, setIsMeasurementsModalOpen] = useState(false);
  const [profileModalTab, setProfileModalTab] = useState<ProfileModalTab>('body');

  const radarData = useMemo(() => {
    const counts: Record<string, number> = {
      BACK: 0,
      CHEST: 0,
      SHOULDERS: 0,
      CORE: 0,
      GLUTES: 0,
      LEGS: 0,
      ARMS: 0,
      CARDIO: 0,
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

  const handleSaveStrengthProgress = (nextProgress: StrengthProgressEntry[]) => {
    onUpdateProfile({
      ...userProfile,
      strengthProgress: nextProgress,
    });
  };

  const handleExportMarkdown = () => {
    playSfx('success');
    triggerHaptic('light');
    const md = buildOverviewMarkdown(userProfile, workoutLogs);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const today = new Date();
    const dateTag = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(today.getDate()).padStart(2, '0')}`;
    const link = document.createElement('a');
    link.href = url;
    link.download = `训练与身体数据_${dateTag}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onShowToast?.('已导出 Markdown');
  };

  return (
    <div className="space-y-4 pb-10 lg-bounce-enter text-[#7E5C4E]">
      {/* 1. 身体轮廓与个人档案（点击编辑身体维度与数据偏好） */}
      <BodyContourCard
        userProfile={userProfile}
        onOpenDetailPage={() => {
          setProfileModalTab('body');
          setIsMeasurementsModalOpen(true);
        }}
        onOpenPreferences={() => {
          setProfileModalTab('context');
          setIsMeasurementsModalOpen(true);
        }}
      />

      {/* 2. 樱花五维突破 / 肌群平衡 */}
      <div
        style={{
          background:
            'linear-gradient(150deg, rgba(252, 251, 252, 0.84) 0%, rgba(254, 245, 249, 0.78) 100%)',
          backdropFilter: 'blur(24px) saturate(160%)',
          WebkitBackdropFilter: 'blur(24px) saturate(160%)',
          borderColor: 'rgba(220, 200, 210, 0.85)',
          boxShadow: '0 8px 24px -16px rgba(33, 28, 30, 0.14)',
        }}
        className="w-full rounded-[20px] border-[0.5px] px-5 py-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="inline-flex items-center gap-4">
            <button
              type="button"
              onClick={() => {
                playSfx('tap');
                setRadarTab('strength');
              }}
              className={`lg-spring-btn text-sm font-bold cursor-pointer transition-colors duration-[250ms] ease-out ${
                radarTab === 'strength'
                  ? 'text-[#AB1E56]'
                  : 'text-[#B39689] hover:text-[#7E5C4E]'
              }`}
            >
              五维突破
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('tap');
                setRadarTab('muscle');
              }}
              className={`lg-spring-btn text-sm font-bold cursor-pointer transition-colors duration-[250ms] ease-out ${
                radarTab === 'muscle'
                  ? 'text-[#AB1E56]'
                  : 'text-[#B39689] hover:text-[#7E5C4E]'
              }`}
            >
              肌群平衡
            </button>
          </div>
          {radarTab === 'strength' && (
            <button
              type="button"
              onClick={() => {
                playSfx('sakura_bloom');
                setIsStrengthModalOpen(true);
              }}
              className="lg-spring-btn text-xs font-medium text-[#AB1E56] hover:opacity-75 cursor-pointer"
            >
              编辑
            </button>
          )}
        </div>

        <div className="h-52 w-full py-1">
          {radarTab === 'strength' ? (
            <div
              role="button"
              tabIndex={0}
              onClick={() => {
                playSfx('sakura_bloom');
                setIsStrengthModalOpen(true);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  playSfx('sakura_bloom');
                  setIsStrengthModalOpen(true);
                }
              }}
              className="h-full w-full cursor-pointer"
            >
              <StrengthRadarChart
                strengthProgress={userProfile.strengthProgress}
                strengthBenchmarks={userProfile.strengthBenchmarks}
                bodyWeightKg={m.weightKg}
                heightClass="h-52"
                compact={false}
                textTone="dark"
              />
            </div>
          ) : (
            <MuscleRadarChart
              data={radarData}
              size="normal"
              showComparison={false}
              textTone="dark"
            />
          )}
        </div>
      </div>

      {/* 3. 六大训练目标综合指标 */}
      <GoalAnalyticsSection
        userProfile={userProfile}
        workoutLogs={workoutLogs}
        planDays={planDays}
        exercises={exercises}
      />

      {/* 数据备份 */}
      <div
        style={{
          background:
            'linear-gradient(150deg, rgba(252, 251, 252, 0.84) 0%, rgba(254, 245, 249, 0.78) 100%)',
          backdropFilter: 'blur(24px) saturate(160%)',
          WebkitBackdropFilter: 'blur(24px) saturate(160%)',
          borderColor: 'rgba(220, 200, 210, 0.85)',
          boxShadow: '0 8px 24px -16px rgba(33, 28, 30, 0.14)',
        }}
        className="w-full rounded-[20px] border-[0.5px] px-5 py-3.5 flex items-center justify-between gap-3"
      >
        <span className="text-sm font-bold text-[#7E5C4E]">数据备份</span>
        <button
          type="button"
          onClick={handleExportMarkdown}
          className="lg-spring-btn flex items-center gap-1.5 text-xs font-bold text-[#AB1E56] hover:opacity-75 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#AB1E56]" />
          <span>导出 MD</span>
        </button>
      </div>

      <StrengthGrowthModal
        isOpen={isStrengthModalOpen}
        strengthProgress={userProfile.strengthProgress}
        bodyWeightKg={m.weightKg}
        onClose={() => setIsStrengthModalOpen(false)}
        onSave={handleSaveStrengthProgress}
      />

      <BodyMeasurementsModal
        isOpen={isMeasurementsModalOpen}
        initialTab={profileModalTab}
        userProfile={userProfile}
        onClose={() => setIsMeasurementsModalOpen(false)}
        onSave={(nextProfile) => {
          onUpdateProfile(nextProfile);
          onShowToast?.('已保存');
        }}
      />
    </div>
  );
};
