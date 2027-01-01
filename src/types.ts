export type MuscleCategory =
  | 'CHEST'      // 胸部
  | 'BACK'       // 背部
  | 'GLUTES'     // 臀部
  | 'LEGS'       // 腿部
  | 'LEGS_GLUTES'// 兼容旧数据
  | 'SHOULDERS'  // 肩部
  | 'ARMS'       // 手臂
  | 'CORE'       // 核心
  | 'CARDIO'     // 心肺
  | 'PILATES_STRETCH'; // 拉伸

export type TrainingGoalType =
  | 'MAX_STRENGTH' // 最大力量
  | 'POWER'        // 爆发力与速度
  | 'HYPERTROPHY'  // 肌肥大
  | 'ENDURANCE'    // 局部肌耐力
  | 'CARDIO'       // 心肺与有氧
  | 'MOBILITY';    // 活动度与神经控制

export interface VideoLinkItem {
  id: string;
  platform: 'youtube' | 'bilibili';
  url: string;
  embedUrl: string;
  videoId: string;
  title?: string;
  page?: number;
  startSeconds?: number;
}

export interface ExerciseItem {
  id: string;
  name: string;
  englishName?: string;
  category: MuscleCategory;
  targetMuscle: string;
  equipment: string;
  coverImage?: string;
  galleryImages?: string[];
  videoUrl?: string;
  referenceVideos?: VideoLinkItem[];
  cues: string[];
  mindMuscleCues?: string[];
  avoidMistakes?: string[];
  notes?: string;
  isCustom?: boolean;
  defaultSets: number;
  defaultReps: string;
  defaultWeightKg?: number;
  restSeconds: number;
  goalTags?: TrainingGoalType[];
  wgerId?: number;
}

export type WeightBasis = 'TOTAL' | 'PLATE' | 'PER_SIDE' | 'ASSISTED';

export interface PlanExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  weightKg?: number;
  weightBasis?: WeightBasis;
  restSeconds: number;
  customNotes?: string;
}

export interface PlanDay {
  id: string;
  dayName: string;
  subtitle?: string;
  focusCategory: MuscleCategory;
  goalType?: TrainingGoalType;
  colorKey?: string;
  customHeroImage?: string;
  customCardImage?: string;
  exercises: PlanExercise[];
}

export interface WorkoutPlan {
  id: string;
  name: string;
  description: string;
  goalType?: TrainingGoalType;
  isCurrentActive: boolean;
  days: PlanDay[];
  createdAt: string;
  updatedAt: string;
}

export interface LoggedSet {
  setNumber: number;
  reps: number;
  weightKg: number;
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

export interface LoggedExercise {
  exerciseId: string;
  exerciseName: string;
  category: MuscleCategory;
  sets: LoggedSet[];
}

export type WorkoutMood =
  | 'VIBRANT'     // 🎀 充沛
  | 'GRACEFUL'    // 🪞 沉稳
  | 'CHALLENGED'  // ⚡ 突破
  | 'TIRED';      // 🧸 疲劳

export interface WorkoutLog {
  id: string;
  date: string; // YYYY-MM-DD
  planName: string;
  dayId?: string;
  dayColorKey?: string;
  dayName: string;
  goalType?: TrainingGoalType;
  durationMinutes: number;
  totalVolumeKg: number;
  exercises: LoggedExercise[];
  rpe: number; // 1-10
  mood: WorkoutMood;
  bodyWeightKg?: number;
  waterMl?: number;
  reflectionNotes?: string;
  stampIcon?: string;
}

export interface BodyMeasurements {
  heightCm: number;
  weightKg: number;
  bmi: number;
  headCm: number;
  neckCm: number;
  shoulderWidthCm: number;
  wristCm: number;
  armLengthCm: number;
  chest: string;
  waistCm: number;
  waistHistoryMinCm: string;
  hipCm: number;
  whr: number; // 腰臀比 0.77
  crotchHeightCm: number;
  sittingHeightCm: number;
  thighTopCm: number;
  thighMidCm: number;
  calfMaxCm: number;
  ankleCm: number;
}

export interface StrengthBenchmark {
  exercise: string;
  record: string;
  status: string;
}

export type StrengthMetricUnit = 'kg' | 'sec' | 'min';

export interface StrengthProgressEntry {
  exercise: string;
  unit?: StrengthMetricUnit;
  invertProgress?: boolean;
  date1: string;
  val1: string;
  date2: string;
  val2: string;
  growth: string;
  previousKg?: number;
  currentKg?: number;
  targetKg?: number;
  history?: Array<{ date: string; kg: number; value?: number }>;
}

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';
export type TrainingEnvironment = 'commercial_gym' | 'home_gym' | 'bodyweight_only';
export type InjurySeverity = 'mild' | 'avoid';

export interface InjuryConstraint {
  region: string;
  severity: InjurySeverity;
}

export interface CoachContextProfile {
  experienceLevel: ExperienceLevel;
  environment: TrainingEnvironment;
  daysPerWeek: number;
  sessionMinutes: number;
  equipment: string[];
  sportPreferences?: string[];
  injuries: InjuryConstraint[];
  parqFlags: {
    heartCondition: boolean;
    chestPain: boolean;
    jointRestriction: boolean;
    dizziness?: boolean;
    bloodPressureMeds?: boolean;
    chronicCondition?: boolean;
    recentSurgeryOrPregnancy?: boolean;
  };
  extraNote: string;
}

export interface AIAnalysisReport {
  generatedAt: string;
  analysisTitle: string;
  overallEvaluation: string;
  intensityAdjustment: 'INCREASE' | 'MAINTAIN' | 'DELOAD';
  intensityReasoning: string;
  volumeProgressionPercent: number;
  recommendedActions: {
    actionName: string;
    category: string;
    targetMuscle: string;
    reason: string;
    suggestedSets: number;
    suggestedReps: string;
    cueTip: string;
  }[];
  nextWeekScheduleTweaks: {
    dayName: string;
    focus: string;
    advice: string;
  }[];
  recoveryAndNutrition: {
    sleepTip: string;
    nutritionTip: string;
    stretchingTip: string;
  };
  dollMotivationQuote: string;
}

export interface BodyweightSkillPoint {
  date: string;
  pullSelfKg?: number;
  dipSelfKg?: number;
  chestPressKg?: number;
}

export type BodyGender = 'female' | 'male';

export interface UserProfile {
  name: string;
  gender?: BodyGender;
  avatarSticker: string;
  targetGoal: string;
  currentWeightKg: number;
  targetWeightKg?: number;
  heightCm: number;
  weeklyTargetSessions: number;
  soundEnabled: boolean;
  hapticEnabled: boolean;
  iCloudSyncEnabled: boolean;
  lastBackupDate?: string;
  bodyMeasurements: BodyMeasurements;
  previousMeasurements?: Partial<BodyMeasurements>;
  strengthBenchmarks: StrengthBenchmark[];
  strengthProgress: StrengthProgressEntry[];
  bodyweightSkillHistory?: BodyweightSkillPoint[];
  injuriesAndNotes: string[];
  sportsPreferences: string[];
  coachContext?: CoachContextProfile;
  restHr?: number;
  maxHr?: number;
}

export interface AppDatabaseState {
  version: number;
  userProfile: UserProfile;
  exercises: ExerciseItem[];
  plans: WorkoutPlan[];
  activePlanId: string;
  workoutLogs: WorkoutLog[];
  latestAiReport?: AIAnalysisReport;
  lastSyncedAt: string;
}
