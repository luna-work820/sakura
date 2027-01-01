import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Home, CalendarDays, BookOpen, BarChart3 } from 'lucide-react';
import {
  AppDatabaseState,
  ExerciseItem,
  UserProfile,
  WorkoutLog,
  WorkoutPlan,
} from './types';
import { loadAppState, saveAppState } from './utils/storage';
import { setGlobalSoundEnabled } from './utils/soundFx';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { GlassTabBar } from './components/liquid-glass/glass-tab-bar';
import { CoverScreen } from './components/home/CoverScreen';
import { MorphSlider } from './components/home/MorphSlider';
import { AMBIENT_BG_SLIDES, SOFT_AMBIENT_BG_IMAGE } from './data/backgroundSlides';
import {
  findPresetSchemeByImageUrl,
  getDayColorScheme,
} from './data/dayColors';

const PersonalDataPage = lazy(() =>
  import('./components/home/PersonalDataPage').then((m) => ({ default: m.PersonalDataPage }))
);
const CalendarPage = lazy(() =>
  import('./components/home/CalendarPage').then((m) => ({ default: m.CalendarPage }))
);
const OverviewPage = lazy(() =>
  import('./components/home/OverviewPage').then((m) => ({ default: m.OverviewPage }))
);
const ExerciseLibraryView = lazy(() =>
  import('./components/library/ExerciseLibraryView').then((m) => ({
    default: m.ExerciseLibraryView,
  }))
);
const TarotDeckPage = lazy(() =>
  import('./components/home/TarotDeckPage').then((m) => ({ default: m.TarotDeckPage }))
);
const TrainingPlanPage = lazy(() =>
  import('./components/home/TrainingPlanPage').then((m) => ({ default: m.TrainingPlanPage }))
);

const PageFallback = () => <div className="min-h-[60vh]" aria-hidden="true" />;

type ScreenMode = 'cover' | 'calendar' | 'deck' | 'library' | 'overview' | 'training';
type NavTabValue = 'cover' | 'calendar' | 'deck' | 'library' | 'overview';

const CenterWingIcon = (
  <span
    aria-hidden="true"
    className="relative block shrink-0 overflow-hidden"
    style={{ width: 52, height: 26 }}
  >
    <img
      src="/assets/tarot/wing_icon.webp"
      alt=""
      decoding="async"
      draggable={false}
      className="pointer-events-none absolute max-w-none select-none"
      style={{
        width: '101.41%',
        height: '271.70%',
        left: '-0.82%',
        top: '-75.00%',
      }}
    />
  </span>
);

const NAV_TAB_ITEMS = [
  { value: 'cover' as const, label: '首页', icon: <Home /> },
  { value: 'calendar' as const, label: '日历', icon: <CalendarDays /> },
  { value: 'deck' as const, label: '训练', icon: CenterWingIcon, featured: true },
  { value: 'library' as const, label: '动作库', icon: <BookOpen /> },
  { value: 'overview' as const, label: '数据', icon: <BarChart3 /> },
];

export default function App() {
  const [appState, setAppState] = useState<AppDatabaseState>(() => loadAppState());
  const [screenMode, setScreenMode] = useState<ScreenMode>('cover');
  const [selectedPlanDayId, setSelectedPlanDayId] = useState<string | null>(null);
  const [isDetailPageOpen, setIsDetailPageOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    setGlobalSoundEnabled(appState.userProfile.soundEnabled !== false);
  }, [appState.userProfile.soundEnabled]);

  const updateState = (updater: (prev: AppDatabaseState) => AppDatabaseState) => {
    setAppState((prev) => {
      const next = updater(prev);
      saveAppState(next);
      return next;
    });
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2000);
  };

  const handleAddExercise = (exercise: ExerciseItem) => {
    updateState((prev) => ({
      ...prev,
      exercises: [exercise, ...prev.exercises],
    }));
    showToast(`已添加 "${exercise.name}"`);
  };

  const handleUpdateExercise = (exercise: ExerciseItem) => {
    updateState((prev) => ({
      ...prev,
      exercises: prev.exercises.map((e) => (e.id === exercise.id ? exercise : e)),
    }));
    showToast(`已更新 "${exercise.name}"`);
  };

  const handleDeleteExercise = (id: string) => {
    updateState((prev) => ({
      ...prev,
      exercises: prev.exercises.filter((e) => e.id !== id),
    }));
    showToast('已移除动作');
  };

  const handleEnsureExerciseSaved = (ex: ExerciseItem) => {
    updateState((prev) => {
      if (prev.exercises.some((e) => e.id === ex.id)) return prev;
      return { ...prev, exercises: [ex, ...prev.exercises] };
    });
  };

  const handleFinishWorkoutLog = (log: WorkoutLog) => {
    updateState((prev) => ({
      ...prev,
      workoutLogs: [log, ...prev.workoutLogs],
    }));
    showToast('打卡成功，已同步数据');
  };

  const handleUpdatePlan = (plan: WorkoutPlan) => {
    updateState((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === plan.id ? plan : p)),
    }));
  };

  const handleAddManualLog = (log: WorkoutLog) => {
    updateState((prev) => ({
      ...prev,
      workoutLogs: [log, ...prev.workoutLogs],
    }));
    showToast('补录打卡成功');
  };

  const handleUpdateLog = (nextLog: WorkoutLog) => {
    updateState((prev) => ({
      ...prev,
      workoutLogs: prev.workoutLogs.map((l) => (l.id === nextLog.id ? nextLog : l)),
    }));
    showToast('记录已更新');
  };

  const handleDeleteLog = (logId: string) => {
    updateState((prev) => ({
      ...prev,
      workoutLogs: prev.workoutLogs.filter((l) => l.id !== logId),
    }));
    showToast('已删除记录');
  };

  const handleUpdateProfile = (profile: UserProfile) => {
    updateState((prev) => ({
      ...prev,
      userProfile: profile,
    }));
    showToast('数据已更新');
  };

  const activePlan =
    appState.plans.find((p) => p.id === appState.activePlanId) || appState.plans[0];

  // Idle-preload first 3 tarot cards & hero images so tapping 训练 feels instant
  useEffect(() => {
    const days = activePlan?.days?.slice(0, 3) || [];
    if (days.length === 0) return;
    const urls = new Set<string>(['/assets/tarot/tarot_empty.webp']);
    days.forEach((day, idx) => {
      const preset =
        findPresetSchemeByImageUrl(day.customCardImage) ||
        findPresetSchemeByImageUrl(day.customHeroImage) ||
        getDayColorScheme(day.colorKey ?? idx);
      if (preset.cardUrl) urls.add(preset.cardUrl);
      if (preset.heroUrl) urls.add(preset.heroUrl);
    });
    const timer = window.setTimeout(() => {
      urls.forEach((src) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      });
    }, 600);
    return () => window.clearTimeout(timer);
  }, [activePlan]);

  const handleNavChange = (next: NavTabValue) => {
    setIsDetailPageOpen(false);
    setScreenMode(next);
  };

  const showTabBar = screenMode !== 'training' && !isDetailPageOpen;
  const activeTab: NavTabValue =
    screenMode === 'training' ? 'deck' : screenMode;

  return (
    <>
      {screenMode === 'cover' ? (
        <CoverScreen
          userProfile={appState.userProfile}
          workoutLogs={appState.workoutLogs}
          onUpdateProfile={handleUpdateProfile}
          onEnterView={(view) => {
            setIsDetailPageOpen(false);
            setScreenMode(view);
          }}
        />
      ) : screenMode === 'deck' ? (
        <Suspense fallback={<PageFallback />}>
          <TarotDeckPage
            activePlan={activePlan}
            onUpdatePlan={(plan) => {
              handleUpdatePlan(plan);
              showToast('已更新计划');
            }}
            onSelectPlanDay={(dayId) => {
              setSelectedPlanDayId(dayId);
              setScreenMode('training');
            }}
          />
        </Suspense>
      ) : screenMode === 'training' && selectedPlanDayId ? (
        <Suspense fallback={<PageFallback />}>
          <TrainingPlanPage
            activePlan={activePlan}
            dayId={selectedPlanDayId}
            exercises={appState.exercises}
            workoutLogs={appState.workoutLogs}
            bodyGender={appState.userProfile.gender === 'male' ? 'male' : 'female'}
            onUpdatePlan={handleUpdatePlan}
            onAddExercise={handleAddExercise}
            onUpdateExercise={handleUpdateExercise}
            onDeleteExercise={handleDeleteExercise}
            onEnsureExerciseSaved={handleEnsureExerciseSaved}
            onFinishWorkoutLog={handleFinishWorkoutLog}
            onBack={() => setScreenMode('deck')}
          />
        </Suspense>
      ) : screenMode === 'calendar' && !isDetailPageOpen ? (
        <Suspense fallback={<PageFallback />}>
          <CalendarPage
            workoutLogs={appState.workoutLogs}
            planDays={activePlan?.days || []}
            onAddManualLog={handleAddManualLog}
            onDeleteLog={handleDeleteLog}
            onBack={() => setScreenMode('cover')}
          />
        </Suspense>
      ) : (
        <div
          className={`relative min-h-screen font-sans antialiased flex flex-col selection:bg-[#FF9DC0]/30 ${
            screenMode === 'library' && !isDetailPageOpen
              ? 'bg-[#F3EEF1] text-[#7E5C4E]'
              : 'bg-[#FAF8FA] text-[#7E5C4E]'
          }`}
        >
          {screenMode === 'library' && !isDetailPageOpen ? (
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
              <MorphSlider
                items={AMBIENT_BG_SLIDES}
                transition="melt"
                duration={1.3}
                intensity={0.5}
                scale={2.4}
                aberration={0.28}
                drift={0.32}
                autoplay={true}
                autoplayDelay={5}
                pauseOnHover={false}
                loop={true}
                radius={0}
                overlayOpacity={0}
                backgroundColor="#F3EEF1"
                showCaptions={false}
                showControls={false}
                showIndicators={false}
                interactiveDrag={false}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(243,238,241,0.24) 0%, rgba(243,238,241,0.36) 55%, rgba(243,238,241,0.48) 100%)',
                }}
              />
            </div>
          ) : (
            <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#FAF8FA]">
              <img
                src={SOFT_AMBIENT_BG_IMAGE}
                alt=""
                aria-hidden="true"
                decoding="async"
                className="w-full h-full object-cover scale-110"
                style={{
                  objectPosition: '50% 35%',
                  filter: 'blur(26px) saturate(125%) brightness(1.08)',
                }}
              />
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(252, 250, 252, 0.72) 0%, rgba(251, 245, 248, 0.78) 52%, rgba(252, 249, 251, 0.86) 100%)',
                }}
              />
            </div>
          )}

          <OfflineIndicator />

          <main className="relative z-10 flex-1 w-full max-w-md mx-auto px-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] pb-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.75rem))]">
            <Suspense fallback={<PageFallback />}>
              {isDetailPageOpen ? (
                <PersonalDataPage
                  userProfile={appState.userProfile}
                  workoutLogs={appState.workoutLogs}
                  planDays={activePlan?.days || []}
                  onSave={(updatedProfile) => {
                    handleUpdateProfile(updatedProfile);
                    setIsDetailPageOpen(false);
                  }}
                  onUpdateProfile={handleUpdateProfile}
                  onAddLog={handleAddManualLog}
                  onUpdateLog={handleUpdateLog}
                  onDeleteLog={handleDeleteLog}
                  onBack={() => setIsDetailPageOpen(false)}
                />
              ) : screenMode === 'library' ? (
                <ExerciseLibraryView
                  exercises={appState.exercises}
                  workoutLogs={appState.workoutLogs}
                  bodyGender={appState.userProfile.gender === 'male' ? 'male' : 'female'}
                  onAddExercise={handleAddExercise}
                  onUpdateExercise={handleUpdateExercise}
                  onDeleteExercise={handleDeleteExercise}
                />
              ) : (
                <OverviewPage
                  userProfile={appState.userProfile}
                  workoutLogs={appState.workoutLogs}
                  planDays={activePlan?.days || []}
                  exercises={appState.exercises}
                  onUpdateProfile={handleUpdateProfile}
                  onAddLog={handleAddManualLog}
                  onUpdateLog={handleUpdateLog}
                  onDeleteLog={handleDeleteLog}
                  onShowToast={showToast}
                  onOpenDetailPage={() => setIsDetailPageOpen(true)}
                />
              )}
            </Suspense>
          </main>
        </div>
      )}

      {/* Smooth GPU-composited Liquid Glass Tab Bar */}
      {showTabBar && (
        <div className="fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40">
          <GlassTabBar<NavTabValue>
            items={NAV_TAB_ITEMS}
            value={activeTab}
            onValueChange={handleNavChange}
            aria-label="主导航"
            tint={0.1}
            style={{
              width: 'min(420px, calc(100vw - 28px))',
              ['--tab-bar-accent' as string]: '#FF6DA3',
            }}
          />
        </div>
      )}

      {toastMessage && (
        <div className="fixed bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-[#7E5C4E]/88 backdrop-blur-md text-white text-xs shadow-xl lg-bounce-enter">
          {toastMessage}
        </div>
      )}
    </>
  );
}
