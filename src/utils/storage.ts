import { AppDatabaseState, UserProfile } from '../types';
import { DEFAULT_EXERCISES } from '../data/defaultExercises';
import { DEFAULT_WORKOUT_PLANS } from '../data/defaultPlans';
import { DAY_COLOR_PALETTE, findPresetSchemeByImageUrl } from '../data/dayColors';

export const STORAGE_KEY = 'poupee_fitness_db_v5';
const LEGACY_STORAGE_KEYS = ['poupee_fitness_db_v4'];

export const INITIAL_USER_PROFILE: UserProfile = {
  name: 'Yue',
  gender: 'female',
  avatarSticker: '🎀',
  targetGoal: '',
  currentWeightKg: 0,
  targetWeightKg: 0,
  heightCm: 0,
  weeklyTargetSessions: 5,
  soundEnabled: true,
  hapticEnabled: true,
  iCloudSyncEnabled: true,
  lastBackupDate: '',
  bodyMeasurements: {
    heightCm: 0,
    weightKg: 0,
    bmi: 0,
    headCm: 0,
    neckCm: 0,
    shoulderWidthCm: 0,
    wristCm: 0,
    armLengthCm: 0,
    chest: '',
    waistCm: 0,
    waistHistoryMinCm: '',
    hipCm: 0,
    whr: 0,
    crotchHeightCm: 0,
    sittingHeightCm: 0,
    thighTopCm: 0,
    thighMidCm: 0,
    calfMaxCm: 0,
    ankleCm: 0,
  },
  previousMeasurements: {},
  strengthBenchmarks: [],
  strengthProgress: [
    {
      exercise: '深蹲',
      unit: 'kg',
      date1: '',
      val1: '0 kg',
      date2: '',
      val2: '0 kg',
      growth: '0%',
      previousKg: 0,
      currentKg: 0,
      targetKg: 0,
      history: [],
    },
    {
      exercise: '卧推',
      unit: 'kg',
      date1: '',
      val1: '0 kg',
      date2: '',
      val2: '0 kg',
      growth: '0%',
      previousKg: 0,
      currentKg: 0,
      targetKg: 0,
      history: [],
    },
    {
      exercise: '硬拉',
      unit: 'kg',
      date1: '',
      val1: '0 kg',
      date2: '',
      val2: '0 kg',
      growth: '0%',
      previousKg: 0,
      currentKg: 0,
      targetKg: 0,
      history: [],
    },
    {
      exercise: '高翻',
      unit: 'kg',
      date1: '',
      val1: '0 kg',
      date2: '',
      val2: '0 kg',
      growth: '0%',
      previousKg: 0,
      currentKg: 0,
      targetKg: 0,
      history: [],
    },
    {
      exercise: '地雷管',
      unit: 'kg',
      date1: '',
      val1: '0 kg',
      date2: '',
      val2: '0 kg',
      growth: '0%',
      previousKg: 0,
      currentKg: 0,
      targetKg: 0,
      history: [],
    },
  ],
  bodyweightSkillHistory: [],
  injuriesAndNotes: [],
  sportsPreferences: [],
};

export const INITIAL_DB_STATE: AppDatabaseState = {
  version: 5,
  userProfile: INITIAL_USER_PROFILE,
  exercises: DEFAULT_EXERCISES,
  plans: DEFAULT_WORKOUT_PLANS,
  activePlanId: 'plan_split_3plus1_power',
  workoutLogs: [],
  lastSyncedAt: '',
};

export function loadAppState(): AppDatabaseState {
  try {
    LEGACY_STORAGE_KEYS.forEach((oldKey) => {
      try {
        localStorage.removeItem(oldKey);
      } catch {
        // Ignore storage cleanup errors
      }
    });
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return INITIAL_DB_STATE;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.version || parsed.version < 5) {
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
          const isValidImage =
            typeof nextEx.coverImage === 'string' &&
            (nextEx.coverImage.startsWith('http') ||
              nextEx.coverImage.startsWith('data:') ||
              nextEx.coverImage.startsWith('/assets/'));
          const defUsesMoveKit =
            typeof def.coverImage === 'string' &&
            def.coverImage.includes('hasaneyldrm/exercises-dataset');
          const needsMoveKitUpgrade =
            defUsesMoveKit &&
            (nextEx.coverImage !== def.coverImage || nextEx.videoUrl !== def.videoUrl);
          const needsGif = (Boolean(def.coverImage) && !isValidImage) || needsMoveKitUpgrade;
          const clearPlaceholder =
            !def.coverImage && nextEx.coverImage === '✨' && Boolean(def.videoUrl);
          const needsVideo = (!nextEx.videoUrl && Boolean(def.videoUrl)) || needsMoveKitUpgrade;
          const hasLegacyNocookie =
            Array.isArray(nextEx.referenceVideos) &&
            nextEx.referenceVideos.some((v: any) =>
              typeof v?.embedUrl === 'string' && v.embedUrl.includes('youtube-nocookie.com')
            );
          const needsRefVideos =
            ((!Array.isArray(nextEx.referenceVideos) || nextEx.referenceVideos.length === 0) &&
              Array.isArray(def.referenceVideos) &&
              def.referenceVideos.length > 0) ||
            hasLegacyNocookie;
          const needsNotes = !nextEx.notes && Boolean(def.notes);
          const needsMindCues = (!nextEx.mindMuscleCues || nextEx.mindMuscleCues.length === 0) && def.mindMuscleCues;
          const needsGoalTags = (!nextEx.goalTags || nextEx.goalTags.length === 0) && def.goalTags;
          const needsExactReps =
            typeof nextEx.defaultReps === 'string' &&
            (/\d+\s*[-–~]\s*\d+/.test(nextEx.defaultReps) || /\([^)]*\)/.test(nextEx.defaultReps));
          if (needsGif || clearPlaceholder || needsVideo || needsRefVideos || needsNotes || needsMindCues || needsGoalTags || needsExactReps) {
            return {
              ...nextEx,
              name: def.name,
              englishName: undefined,
              coverImage: clearPlaceholder ? undefined : needsGif ? def.coverImage : nextEx.coverImage,
              videoUrl: needsMoveKitUpgrade ? def.videoUrl : nextEx.videoUrl || def.videoUrl,
              referenceVideos: needsRefVideos
                ? def.referenceVideos ||
                  nextEx.referenceVideos?.map((v: any) => ({
                    ...v,
                    embedUrl:
                      typeof v?.embedUrl === 'string'
                        ? v.embedUrl.replace('youtube-nocookie.com', 'www.youtube.com')
                        : v?.embedUrl,
                  }))
                : nextEx.referenceVideos,
              notes: nextEx.notes || def.notes,
              cues: needsMindCues ? def.cues : nextEx.cues,
              mindMuscleCues: needsMindCues ? def.mindMuscleCues : nextEx.mindMuscleCues,
              goalTags: nextEx.goalTags?.length ? nextEx.goalTags : def.goalTags,
              defaultReps: needsExactReps ? def.defaultReps : nextEx.defaultReps,
            };
          }
          return nextEx;
        });
      // Non-destructively ensure Big 5 and Olympic/explosive default exercises exist
      const ensuredDefaultIds = [
        'ex_barbell_squat',
        'ex_barbell_deadlift',
        'ex_barbell_bench_press',
        'ex_barbell_power_clean',
        'ex_barbell_hang_clean',
        'ex_barbell_power_snatch',
        'ex_barbell_hang_snatch',
        'ex_barbell_clean_jerk',
        'ex_dumbbell_snatch',
        'ex_kettlebell_hang_clean',
        'ex_kettlebell_swing',
        'ex_box_jump',
        'ex_med_ball_slam',
        'ex_jump_squat',
        'ex_incline_treadmill_walk',
        'ex_treadmill_run',
        'ex_elliptical',
        'ex_arc_trainer',
        'ex_stair_climber',
        'ex_indoor_cycling_spin',
        'ex_assault_bike',
        'ex_rowing_machine_cardio',
        'ex_ski_erg',
        'ex_jump_rope',
        'ex_battle_ropes',
        'ex_mountain_climber',
        'ex_high_knees',
        'ex_freestyle_swim',
        'ex_hammer_high_row',
        'ex_hammer_iso_row',
        'ex_machine_chest_press',
        'ex_incline_machine_chest_press',
        'ex_sumo_deadlift',
        'ex_pendlay_row',
        'ex_box_squat',
        'ex_sled_push',
        'ex_sled_pull',
        'ex_bird_dog',
        'ex_russian_twist',
        'ex_cossack_squat',
        'ex_burpee',
        'ex_breaststroke_swim',
      ];
      for (const id of ensuredDefaultIds) {
        const def = defaultMap.get(id);
        if (def && !existingIds.has(id)) {
          parsed.exercises.push(def);
          existingIds.add(id);
        }
      }
      // Remove legacy duplicate 高位下拉 bundled entries if unreferenced by any plan
      const referencedPlanExIds = new Set<string>();
      if (Array.isArray(parsed.plans)) {
        parsed.plans.forEach((p: any) => {
          p?.days?.forEach((d: any) => {
            d?.exercises?.forEach((pe: any) => {
              if (pe?.exerciseId) referencedPlanExIds.add(pe.exerciseId);
            });
          });
        });
      }
      const normalizedCustomCheck = new Set<string>();
      parsed.exercises = parsed.exercises.filter((ex: any) => {
        if (!ex || !ex.id) return false;
        if (ex.id === 'gif_0MlxeMn' || ex.id === 'vid_lat-pull-down') {
          if (existingIds.has('ex_lat_pulldown_wide') && !referencedPlanExIds.has(ex.id)) {
            return false;
          }
        }
        const normKey = String(ex.name || '')
          .replace(/[（(][^）)]*[）)]/g, '')
          .replace(/\s+/g, '')
          .toLowerCase();
        if (ex.isCustom || referencedPlanExIds.has(ex.id)) return true;
        if (normKey && normalizedCustomCheck.has(normKey)) return false;
        if (normKey) normalizedCustomCheck.add(normKey);
        return true;
      });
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
      mergedProfile.strengthProgress = sp.map((item: any) => ({
        ...item,
        history: Array.isArray(item.history) ? item.history : [],
      }));
    }
    parsed.userProfile = mergedProfile;
    if (Array.isArray(parsed.plans) && parsed.plans.length > 0) {
      const legacyRepsMap: Record<string, string> = {
        '对握自重×1–2; 宽距15kg辅助×2–3': '2次',
        '10kg×12, 12.5kg×8, 15kg×8×2': '10次',
        '30kg×8, 35kg×8×3': '8次',
        '25kg×8, 25kg×6×3': '8次',
        '10次, 12次': '10次',
        '+15kg×5–6, +20kg×1': '6次',
        '7.5kg×8×2, 7.5kg×6': '8次',
        '25kg×6×3': '6次',
        '自重×1; 15kg辅助×8': '8次',
        '4kg×8': '8次',
        '8kg × 10秒': '10秒',
        '35kg/侧×10, 40kg/侧×10': '10次',
        '25kg×8×3': '8次',
        '10kg × 12次 × 3组': '12次',
        '12次, 10次, 10次': '10次',
        '20kg×8': '8次',
        '25kg×5': '5次',
        '1-2次': '2次',
        '2-3次': '3次',
        '5-6次': '6次',
        '6-8次': '8次',
        '8-10次': '8次',
        '8-12次': '10次',
        '10-12次': '10次',
      };
      const normalizeSingleRep = (raw?: string): string | undefined => {
        if (typeof raw !== 'string') return undefined;
        const trimmed = raw.trim();
        if (legacyRepsMap[trimmed]) return legacyRepsMap[trimmed];
        const m = trimmed.match(/^(\d+)\s*[-–~]\s*(\d+)\s*(次|秒)$/);
        if (m) return `${m[2]}${m[3]}`;
        return undefined;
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
                    const mapped = normalizeSingleRep(ex?.reps);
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
