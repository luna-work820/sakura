import { AppDatabaseState, UserProfile } from '../types';
import { DEFAULT_EXERCISES } from '../data/defaultExercises';
import { DEFAULT_WORKOUT_PLANS } from '../data/defaultPlans';
import { INITIAL_WORKOUT_LOGS } from '../data/initialWorkoutLogs';
import { DAY_COLOR_PALETTE, findPresetSchemeByImageUrl } from '../data/dayColors';

export const STORAGE_KEY = 'poupee_fitness_db_v4';

export const INITIAL_USER_PROFILE: UserProfile = {
  name: 'Yue',
  avatarSticker: '🎀',
  targetGoal: '力量 → 爆发力 → 身体控制 → 泰拳 / 柔术',
  currentWeightKg: 57.0,
  targetWeightKg: 55.0,
  heightCm: 168.0,
  weeklyTargetSessions: 5,
  soundEnabled: true,
  hapticEnabled: true,
  iCloudSyncEnabled: true,
  lastBackupDate: '2026-11-08',
  bodyMeasurements: {
    heightCm: 168.0,
    weightKg: 57.0,
    bmi: 20.2,
    headCm: 58.5,
    neckCm: 32.5,
    shoulderWidthCm: 39.5,
    wristCm: 15.0,
    armLengthCm: 65.0,
    chest: 'A 罩杯以下',
    waistCm: 69.5,
    waistHistoryMinCm: '66–68',
    hipCm: 92.0,
    whr: 0.77,
    crotchHeightCm: 77.0,
    sittingHeightCm: 84.0,
    thighTopCm: 53.0,
    thighMidCm: 48.5,
    calfMaxCm: 31.5,
    ankleCm: 20.0,
  },
  previousMeasurements: {
    weightKg: 57.5,
    waistCm: 68.5,
    hipCm: 91.5,
    thighTopCm: 53.5,
    calfMaxCm: 31.8,
  },
  strengthBenchmarks: [
    { exercise: '悍马机胸推', record: '+15kg×5–6 / +20kg×1', status: '加片重量' },
    { exercise: '史密斯卧推', record: '+10kg × 2', status: '加片重量' },
    { exercise: '双杠臂屈伸', record: '自重 × 1', status: '15kg辅助×8' },
    { exercise: '对握引体向上', record: '自重稳定×1 (新鲜×2)', status: '宽距15kg辅助×2–3' },
    { exercise: '硬拉', record: '+60kg × 3', status: '加片重量' },
    { exercise: '高翻', record: '30kg 总重 × 1', status: '空杠20kg×10' },
    { exercise: '臀冲机', record: '40kg/侧 × 10', status: '总挂片80kg' },
    { exercise: '绳索 Pallof 推', record: '20kg × 8', status: '抗旋转核心' },
    { exercise: '站姿单臂向前推', record: '25kg × 5', status: '动力链' },
    { exercise: '坐姿腿弯举', record: '55kg × 8', status: '后链基线' },
  ],
  strengthProgress: [
    {
      exercise: '深蹲',
      date1: '2026-08-16',
      val1: '20 kg',
      date2: '2026-11-08',
      val2: '30 kg',
      growth: '+50%',
      previousKg: 20,
      currentKg: 30,
      targetKg: 60,
      history: [
        { date: '2026-08-16', kg: 20 },
        { date: '2026-09-22', kg: 25 },
        { date: '2026-10-12', kg: 27.5 },
        { date: '2026-11-08', kg: 30 },
      ],
    },
    {
      exercise: '卧推',
      date1: '2026-08-16',
      val1: '20 kg',
      date2: '2026-11-08',
      val2: '30 kg',
      growth: '+50%',
      previousKg: 20,
      currentKg: 30,
      targetKg: 40,
      history: [
        { date: '2026-08-16', kg: 20 },
        { date: '2026-09-22', kg: 25 },
        { date: '2026-10-04', kg: 27.5 },
        { date: '2026-11-08', kg: 30 },
      ],
    },
    {
      exercise: '硬拉',
      date1: '2026-08-16',
      val1: '45 kg',
      date2: '2026-11-08',
      val2: '60 kg',
      growth: '+33.3%',
      previousKg: 45,
      currentKg: 60,
      targetKg: 70,
      history: [
        { date: '2026-08-16', kg: 45 },
        { date: '2026-09-22', kg: 50 },
        { date: '2026-10-12', kg: 55 },
        { date: '2026-11-08', kg: 60 },
      ],
    },
    {
      exercise: '高翻',
      date1: '2026-08-16',
      val1: '20 kg',
      date2: '2026-11-08',
      val2: '30 kg',
      growth: '+50%',
      previousKg: 20,
      currentKg: 30,
      targetKg: 45,
      history: [
        { date: '2026-08-16', kg: 20 },
        { date: '2026-09-30', kg: 25 },
        { date: '2026-11-08', kg: 30 },
      ],
    },
    {
      exercise: '地雷管',
      date1: '2026-08-16',
      val1: '5 kg',
      date2: '2026-11-08',
      val2: '10 kg',
      growth: '+100%',
      previousKg: 5,
      currentKg: 10,
      targetKg: 20,
      history: [
        { date: '2026-08-16', kg: 5 },
        { date: '2026-09-30', kg: 7.5 },
        { date: '2026-11-08', kg: 10 },
      ],
    },
  ],
  bodyweightSkillHistory: [
    { date: '2026-08-16', pullSelfKg: 12, dipSelfKg: 17, chestPressKg: 10 },
    { date: '2026-09-07', pullSelfKg: 22, dipSelfKg: 27, chestPressKg: 12.5 },
    { date: '2026-09-30', pullSelfKg: 32, dipSelfKg: 42, chestPressKg: 12.5 },
    { date: '2026-10-04', pullSelfKg: 38, dipSelfKg: 42, chestPressKg: 13.5 },
    { date: '2026-10-12', pullSelfKg: 57, dipSelfKg: 48, chestPressKg: 15 },
    { date: '2026-11-08', pullSelfKg: 57, dipSelfKg: 57, chestPressKg: 20 },
  ],
  injuriesAndNotes: [
    '左腰既往有伤（恢复中）：硬拉、高翻、臀冲、地雷杆大重量时监控疼痛反应',
    '单脚站立与动态平衡待加强，优先从稳定地面与低负重开始',
    '腿部不以深蹲为主（膝盖感受不佳），优先臀冲、腿弯举、后链与侧向动作',
    '胸椎灵活性与悬垂直腿上举前6次标准质量优先',
  ],
  sportsPreferences: [
    '高强度 / 动态 / 爆发训练 > 机械重复',
    '神经募集与力量表达偏好，喜欢重量突破',
    '长期目标：力量 → 爆发力 → 泰拳 / 柔术',
    '通常晚饭前训练，训练后状态积极',
    '饮食以土豆、面食为主，蛋白质摄入长期偏低',
  ],
};

export const INITIAL_DB_STATE: AppDatabaseState = {
  version: 4,
  userProfile: INITIAL_USER_PROFILE,
  exercises: DEFAULT_EXERCISES,
  plans: DEFAULT_WORKOUT_PLANS,
  activePlanId: 'plan_split_3plus1_power',
  workoutLogs: INITIAL_WORKOUT_LOGS,
  lastSyncedAt: '2026-11-08T10:19:00.000Z',
};

export function loadAppState(): AppDatabaseState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DB_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.version || parsed.version < 4) {
      return INITIAL_DB_STATE;
    }
    if (Array.isArray(parsed.exercises)) {
      const defaultMap = new Map(DEFAULT_EXERCISES.map((d) => [d.id, d]));
      const existingIds = new Set(parsed.exercises.map((e: any) => e?.id));
      parsed.exercises = parsed.exercises
        .filter((ex: any) => ex && typeof ex === 'object' && ex.id)
        .map((ex: any) => {
          const def = defaultMap.get(ex.id);
          let nextEx = ex;
          if (nextEx.category === 'LEGS_GLUTES') {
            nextEx = {
              ...nextEx,
              category: def ? def.category : /臀|髋/.test(nextEx.name || '') ? 'GLUTES' : 'LEGS',
            };
          }
          if (!def) return nextEx;
          const needsGif = !nextEx.coverImage || (!nextEx.coverImage.startsWith('http') && !nextEx.coverImage.startsWith('data:'));
          const needsVideo = !nextEx.videoUrl && def.videoUrl;
          const needsMindCues = (!nextEx.mindMuscleCues || nextEx.mindMuscleCues.length === 0) && def.mindMuscleCues;
          if (needsGif || needsVideo || needsMindCues) {
            return {
              ...nextEx,
              name: def.name,
              englishName: undefined,
              coverImage: needsGif ? def.coverImage : nextEx.coverImage,
              videoUrl: nextEx.videoUrl || def.videoUrl,
              cues: needsMindCues ? def.cues : nextEx.cues,
              mindMuscleCues: needsMindCues ? def.mindMuscleCues : nextEx.mindMuscleCues,
            };
          }
          return nextEx;
        });
      // Ensure Big 5 default exercises exist in returning users' library
      for (const id of ['ex_barbell_squat', 'ex_barbell_deadlift', 'ex_barbell_bench_press']) {
        const def = defaultMap.get(id);
        if (def && !existingIds.has(id)) {
          parsed.exercises.unshift(def);
        }
      }
    } else {
      parsed.exercises = INITIAL_DB_STATE.exercises;
    }
    const rawProfile = parsed.userProfile && typeof parsed.userProfile === 'object' ? parsed.userProfile : {};
    const mergedProfile: UserProfile = {
      ...INITIAL_USER_PROFILE,
      ...rawProfile,
      bodyMeasurements: {
        ...INITIAL_USER_PROFILE.bodyMeasurements,
        ...(rawProfile.bodyMeasurements && typeof rawProfile.bodyMeasurements === 'object' ? rawProfile.bodyMeasurements : {}),
      },
      previousMeasurements: {
        ...INITIAL_USER_PROFILE.previousMeasurements,
        ...(rawProfile.previousMeasurements && typeof rawProfile.previousMeasurements === 'object' ? rawProfile.previousMeasurements : {}),
      },
      strengthBenchmarks: Array.isArray(rawProfile.strengthBenchmarks)
        ? rawProfile.strengthBenchmarks
        : INITIAL_USER_PROFILE.strengthBenchmarks,
      injuriesAndNotes: Array.isArray(rawProfile.injuriesAndNotes)
        ? rawProfile.injuriesAndNotes
        : INITIAL_USER_PROFILE.injuriesAndNotes,
      sportsPreferences: Array.isArray(rawProfile.sportsPreferences)
        ? rawProfile.sportsPreferences
        : INITIAL_USER_PROFILE.sportsPreferences,
      strengthProgress: INITIAL_USER_PROFILE.strengthProgress,
      bodyweightSkillHistory: Array.isArray(rawProfile.bodyweightSkillHistory)
        ? rawProfile.bodyweightSkillHistory
        : INITIAL_USER_PROFILE.bodyweightSkillHistory,
    };
    const sp = rawProfile.strengthProgress;
    const hasUnifiedDims =
      Array.isArray(sp) &&
      sp.length === 5 &&
      sp.every((item: any) => item && typeof item.currentKg === 'number' && typeof item.targetKg === 'number');
    if (hasUnifiedDims) {
      mergedProfile.strengthProgress = sp.map((item: any, idx: number) => {
        const def = INITIAL_USER_PROFILE.strengthProgress[idx];
        if (Array.isArray(item.history) && item.history.length > 0) return item;
        return {
          ...item,
          history: def?.history || [{ date: item.date2 || '2026-11-08', kg: item.currentKg }],
        };
      });
    }
    parsed.userProfile = mergedProfile;
    if (Array.isArray(parsed.plans) && parsed.plans.length > 0) {
      const legacyRepsMap: Record<string, string> = {
        '对握自重×1–2; 宽距15kg辅助×2–3': '1-2次',
        '10kg×12, 12.5kg×8, 15kg×8×2': '8-12次',
        '30kg×8, 35kg×8×3': '8次',
        '25kg×8, 25kg×6×3': '6-8次',
        '10次, 12次': '10-12次',
        '+15kg×5–6, +20kg×1': '5-6次',
        '7.5kg×8×2, 7.5kg×6': '6-8次',
        '25kg×6×3': '6次',
        '自重×1; 15kg辅助×8': '8次',
        '4kg×8': '8次',
        '8kg × 10秒': '10秒',
        '35kg/侧×10, 40kg/侧×10': '10次',
        '25kg×8×3': '8次',
        '10kg × 12次 × 3组': '12次',
        '12次, 10次, 10次': '10-12次',
        '20kg×8': '8次',
        '25kg×5': '5次',
      };
      const defaultWeightBasisMap: Record<string, 'TOTAL' | 'PLATE' | 'PER_SIDE' | 'ASSISTED'> = {
        ex_assisted_pullup: 'ASSISTED',
        ex_reverse_tbar_row: 'PLATE',
        ex_hammer_chest_press: 'PLATE',
        ex_dumbbell_shoulder_press: 'PER_SIDE',
        ex_assisted_dips: 'ASSISTED',
        ex_seated_lateral_raise: 'PER_SIDE',
        ex_hip_thrust_machine: 'PER_SIDE',
      };
      parsed.plans = parsed.plans.map((plan: any) => ({
        ...plan,
        days: Array.isArray(plan.days)
          ? plan.days.map((day: any, idx: number) => {
              const cleanedExercises = Array.isArray(day.exercises)
                ? day.exercises.map((ex: any) => {
                    const mapped = typeof ex?.reps === 'string' ? legacyRepsMap[ex.reps.trim()] : undefined;
                    const inferredBasis = !ex?.weightBasis ? defaultWeightBasisMap[ex?.exerciseId] : undefined;
                    if (mapped || inferredBasis) {
                      return {
                        ...ex,
                        ...(mapped ? { reps: mapped } : {}),
                        ...(inferredBasis ? { weightBasis: inferredBasis } : {}),
                      };
                    }
                    return ex;
                  })
                : day.exercises;
              const matchedPreset =
                findPresetSchemeByImageUrl(day.customCardImage) ||
                findPresetSchemeByImageUrl(day.customHeroImage);
              if (matchedPreset) {
                return {
                  ...day,
                  exercises: cleanedExercises,
                  colorKey: matchedPreset.key,
                  customHeroImage: undefined,
                  customCardImage: undefined,
                };
              }
              return {
                ...day,
                exercises: cleanedExercises,
                colorKey: day.colorKey || DAY_COLOR_PALETTE[idx % DAY_COLOR_PALETTE.length].key,
              };
            })
          : [],
      }));
    } else {
      parsed.plans = INITIAL_DB_STATE.plans;
    }
    if (!Array.isArray(parsed.workoutLogs)) {
      parsed.workoutLogs = INITIAL_DB_STATE.workoutLogs;
    }
    if (!parsed.activePlanId || typeof parsed.activePlanId !== 'string') {
      parsed.activePlanId = parsed.plans[0]?.id || INITIAL_DB_STATE.activePlanId;
    }
    return parsed as AppDatabaseState;
  } catch (e) {
    console.error('Failed to load state, fallback to initial', e);
    return INITIAL_DB_STATE;
  }
}

export function saveAppState(state: AppDatabaseState): void {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...state, lastSyncedAt: new Date().toISOString() })
    );
  } catch (e) {
    console.error('Failed to persist state', e);
  }
}

export function exportBackupToJSON(state: AppDatabaseState): void {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(state, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute(
    'download',
    `poupee_fitness_backup_${new Date().toISOString().split('T')[0]}.json`
  );
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

export function importBackupFromJSON(file: File): Promise<AppDatabaseState> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        const parsed = JSON.parse(content) as AppDatabaseState;
        if (!parsed.exercises || !parsed.plans) {
          throw new Error('Invalid schema format');
        }
        resolve(parsed);
      } catch (err) {
        reject(err);
      }
    };
    reader.onerror = () => reject(new Error('File reading error'));
    reader.readAsText(file);
  });
}

// iOS Native Vibrate helper
export function triggerHaptic(type: 'light' | 'medium' | 'success' | 'warning' = 'light'): void {
  if (typeof window !== 'undefined' && 'vibrate' in navigator) {
    try {
      if (type === 'light') navigator.vibrate(12);
      else if (type === 'medium') navigator.vibrate(25);
      else if (type === 'success') navigator.vibrate([15, 40, 20]);
      else if (type === 'warning') navigator.vibrate([30, 50, 30]);
    } catch {
      // Ignored if device doesn't allow
    }
  }
}

// Sakura Music Box Sound Chime using Web Audio API
export function playChimeSound(type: 'timer_tick' | 'rest_done' | 'set_complete' | 'workout_finish'): void {
  try {
    if (typeof window === 'undefined') return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.userProfile?.soundEnabled === false) return;
    }
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const ringNote = (freq: number, delay: number, dur: number, peak: number, oscType: OscillatorType = 'sine') => {
      const start = now + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = oscType;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);

      const over = ctx.createOscillator();
      const overGain = ctx.createGain();
      over.type = 'sine';
      over.frequency.setValueAtTime(freq * 2, start);
      overGain.gain.setValueAtTime(0.0005, start);
      overGain.gain.linearRampToValueAtTime(peak * 0.25, start + 0.01);
      overGain.gain.exponentialRampToValueAtTime(0.0005, start + dur * 0.7);
      over.connect(overGain);
      overGain.connect(ctx.destination);
      over.start(start);
      over.stop(start + dur * 0.72);
    };

    if (type === 'timer_tick') {
      ringNote(1174.66, 0, 0.09, 0.038);
    } else if (type === 'set_complete') {
      // C5 -> E5 -> G5 -> C6 cute celesta chime
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        ringNote(freq, i * 0.065, 0.24, 0.055, i === 0 ? 'triangle' : 'sine');
      });
    } else if (type === 'rest_done') {
      // Star-wand ready chime: F5 -> A5 -> C6 -> F6
      [698.46, 880.0, 1046.5, 1396.91].forEach((freq, i) => {
        ringNote(freq, i * 0.075, 0.3, 0.06);
      });
    } else if (type === 'workout_finish') {
      // Grand sakura celebration arpeggio
      [698.46, 880.0, 1046.5, 1174.66, 1396.91, 1760.0, 2093.0].forEach((freq, i) => {
        ringNote(freq, i * 0.07, 0.42, 0.062, i === 0 ? 'triangle' : 'sine');
      });
    }
  } catch {
    // AudioContext blocked
  }
}
