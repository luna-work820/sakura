import React, { useState, useMemo, useEffect, useRef } from 'react';
import { BodyGender, ExerciseItem, WorkoutLog } from '../../types';
import {
  CATEGORY_LABELS,
  EQUIPMENT_FILTER_OPTIONS,
  VINTAGE_STICKER_PRESETS,
  getEquipmentSearchAliases,
  matchesEquipmentFilter,
} from '../../data/defaultExercises';
import openExercisesData from '../../data/openExercisesBundle.json';
import { VintageBow } from '../common/VintageRibbonDecoration';
import { GlassSelect, GlassSelectOption } from '../liquid-glass/glass-select';
import { ExerciseDetailModal } from './ExerciseDetailModal';
import { ExerciseFormModal } from './ExerciseFormModal';
import { playSfx } from '../../utils/soundFx';
import { Search, Plus, X } from 'lucide-react';

interface ExerciseLibraryViewProps {
  exercises: ExerciseItem[];
  workoutLogs?: WorkoutLog[];
  bodyGender?: BodyGender;
  onAddExercise: (exercise: ExerciseItem) => void;
  onUpdateExercise: (exercise: ExerciseItem) => void;
  onDeleteExercise: (id: string) => void;
  onSelectForPlan?: (exercise: ExerciseItem) => void;
}

const BUNDLED_OPEN_EXERCISES = openExercisesData as ExerciseItem[];
const PAGE_BATCH_SIZE = 28;

const CATEGORY_OPTIONS: GlassSelectOption[] = Object.entries(CATEGORY_LABELS).map(
  ([value, meta]) => ({
    value,
    label: meta.name,
  })
);

const FLAT_GLASS_CONTROL_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(150deg, rgba(252, 251, 252, 0.82) 0%, rgba(254, 245, 249, 0.76) 100%)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
  borderColor: 'rgba(255, 255, 255, 0.88)',
  boxShadow: '0 8px 24px -16px rgba(33, 28, 30, 0.14)',
};

export const ExerciseLibraryView: React.FC<ExerciseLibraryViewProps> = ({
  exercises,
  workoutLogs,
  bodyGender = 'female',
  onAddExercise,
  onUpdateExercise,
  onDeleteExercise,
  onSelectForPlan,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<ExerciseItem | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<ExerciseItem | null>(null);
  const [visibleCount, setVisibleCount] = useState(PAGE_BATCH_SIZE);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const normalizeExerciseName = (name: string) =>
    name.replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '').toLowerCase();

  const localExerciseIds = useMemo(() => new Set(exercises.map((e) => e.id)), [exercises]);
  const localExerciseNames = useMemo(
    () => new Set(exercises.map((e) => normalizeExerciseName(e.name))),
    [exercises]
  );

  // Instant synchronous filtering across local + bundled exercises
  const mergedExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matchesFilter = (ex: ExerciseItem) => {
      if (selectedCategory !== 'ALL') {
        const legacyMatch =
          ex.category === 'LEGS_GLUTES' &&
          (selectedCategory === 'GLUTES' || selectedCategory === 'LEGS');
        if (ex.category !== selectedCategory && !legacyMatch) return false;
      }
      if (!matchesEquipmentFilter(selectedEquipment, ex.equipment, ex.name)) {
        return false;
      }
      if (q) {
        const powerHint = ex.goalTags?.includes('POWER') ? '爆发力 爆发 举重' : '';
        const cardioHint =
          ex.category === 'CARDIO' || ex.goalTags?.includes('CARDIO') ? '有氧 心肺' : '';
        const gearHint = getEquipmentSearchAliases(ex.equipment, ex.name);
        const hay = `${ex.name} ${ex.targetMuscle} ${ex.equipment} ${powerHint} ${cardioHint} ${gearHint}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    };

    const filteredLocal = exercises.filter(matchesFilter);
    const seenBundledNames = new Set(localExerciseNames);
    const filteredBundled = BUNDLED_OPEN_EXERCISES.filter((item) => {
      if (localExerciseIds.has(item.id)) return false;
      const norm = normalizeExerciseName(item.name);
      if (seenBundledNames.has(norm)) return false;
      if (!matchesFilter(item)) return false;
      seenBundledNames.add(norm);
      return true;
    });

    return [...filteredLocal, ...filteredBundled];
  }, [exercises, localExerciseIds, localExerciseNames, selectedCategory, selectedEquipment, searchQuery]);

  useEffect(() => {
    setVisibleCount(PAGE_BATCH_SIZE);
  }, [selectedCategory, selectedEquipment, searchQuery]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!sentinel || visibleCount >= mergedExercises.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(mergedExercises.length, prev + PAGE_BATCH_SIZE));
        }
      },
      { rootMargin: '240px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleCount, mergedExercises.length]);

  const visibleExercises = useMemo(
    () => mergedExercises.slice(0, visibleCount),
    [mergedExercises, visibleCount]
  );

  const handleEditClick = (exercise: ExerciseItem) => {
    setEditingExercise(exercise);
    setIsFormOpen(true);
  };

  const handleSaveExercise = (exercise: ExerciseItem) => {
    if (editingExercise && localExerciseIds.has(editingExercise.id)) {
      onUpdateExercise(exercise);
    } else {
      onAddExercise({ ...exercise, isCustom: true });
    }
    setEditingExercise(null);
  };

  return (
    <div className="space-y-3 pb-24 lg-bounce-enter">
      {/* Compact Header */}
      <header className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <VintageBow size={20} />
          <h2 className="font-serif text-base font-bold text-[#7E5C4E] truncate">
            动作库
          </h2>
        </div>

        <button
          type="button"
          style={FLAT_GLASS_CONTROL_STYLE}
          onClick={() => {
            playSfx('pop');
            setEditingExercise(null);
            setIsFormOpen(true);
          }}
          className="lg-spring-btn inline-flex items-center h-10 gap-1.5 rounded-xl border-[0.5px] px-3.5 text-xs font-serif font-bold text-[#AB1E56] hover:brightness-102 cursor-pointer shrink-0"
        >
          <Plus className="w-3.5 h-3.5 shrink-0" />
          <span>新建动作</span>
        </button>
      </header>

      {/* Frosted Glass Search Input + Body Part / Equipment Filters */}
      <div className="space-y-2">
        <div
          style={FLAT_GLASS_CONTROL_STYLE}
          className="relative w-full flex items-center h-10 rounded-xl border-[0.5px] text-[#7E5C4E]"
        >
          <Search className="ml-3 w-3.5 h-3.5 text-[#AB1E56] pointer-events-none shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索动作、肌群或器械"
            className="flex-1 min-w-0 h-full bg-transparent pl-2 pr-2 focus:outline-hidden text-xs text-[#7E5C4E] placeholder:text-[#9B7B6D]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                playSfx('filter');
                setSearchQuery('');
              }}
              className="mr-2 p-1 rounded-full text-xs text-[#AB1E56] hover:opacity-80 cursor-pointer"
              aria-label="清空搜索"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <GlassSelect
            flat={true}
            label="部位"
            hideLabel
            value={selectedCategory}
            onValueChange={(next) => {
              if (next) setSelectedCategory(next);
            }}
            options={CATEGORY_OPTIONS}
            className="w-full min-w-0"
            triggerStyle={FLAT_GLASS_CONTROL_STYLE}
            triggerClassName="lg-spring-btn flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border-[0.5px] px-3 text-xs font-serif font-bold text-[#7E5C4E] outline-none select-none"
          />
          <GlassSelect
            flat={true}
            label="器械"
            hideLabel
            search="搜索器械"
            empty="无匹配器械"
            value={selectedEquipment}
            onValueChange={(next) => {
              if (next) setSelectedEquipment(next);
            }}
            options={EQUIPMENT_FILTER_OPTIONS}
            className="w-full min-w-0"
            contentClassName="min-w-[228px]"
            triggerStyle={FLAT_GLASS_CONTROL_STYLE}
            triggerClassName="lg-spring-btn flex h-9 w-full cursor-pointer items-center justify-between rounded-xl border-[0.5px] px-3 text-xs font-serif font-bold text-[#7E5C4E] outline-none select-none"
          />
        </div>
      </div>

      {/* Frosted Glass Exercise Cards */}
      <div className="space-y-2">
        {visibleExercises.map((exercise, idx) => {
          const catMeta = CATEGORY_LABELS[exercise.category] || {
            name: exercise.category,
            icon: '🎀',
          };
          const isSticker = VINTAGE_STICKER_PRESETS.some((s) => s.emoji === exercise.coverImage);

          return (
            <button
              key={exercise.id}
              id={`exercise-card-${exercise.id}`}
              type="button"
              style={FLAT_GLASS_CONTROL_STYLE}
              onClick={() => {
                playSfx('expand');
                setSelectedExercise(exercise);
              }}
              className="lg-spring-btn w-full text-left flex items-center gap-3 rounded-xl border-[0.5px] p-2.5 cursor-pointer select-none outline-none focus-visible:ring-2 focus-visible:ring-[#D56989] text-[#7E5C4E]"
            >
              <div className="w-14 h-14 rounded-lg overflow-hidden bg-white border-[0.5px] border-[#E8DCE2] flex items-center justify-center shrink-0">
                {exercise.coverImage && !isSticker && !failedImageIds[exercise.id] ? (
                  <img
                    src={exercise.coverImage}
                    alt={exercise.name}
                    loading={idx < 8 ? 'eager' : 'lazy'}
                    decoding="async"
                    className={`w-full h-full ${
                      exercise.coverImage.includes('hasaneyldrm/exercises-dataset')
                        ? 'object-cover object-center bg-[#F4F4F4]'
                        : 'object-contain bg-white'
                    }`}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImageIds((prev) => ({ ...prev, [exercise.id]: true }))
                    }
                  />
                ) : exercise.videoUrl && /\.(mp4|webm|mov)(\?.*)?$/i.test(exercise.videoUrl) ? (
                  <video
                    src={`${exercise.videoUrl}#t=0.5`}
                    muted
                    playsInline
                    preload="metadata"
                    className="w-full h-full object-cover bg-black"
                  />
                ) : (
                  <span className="text-2xl">
                    {isSticker ? exercise.coverImage : catMeta.icon}
                  </span>
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-serif text-sm font-bold text-[#7E5C4E] truncate">
                  {exercise.name}
                </h3>
                <p className="text-xs text-[#9B7B6D] mt-0.5 truncate">
                  {exercise.targetMuscle}
                </p>
              </div>
            </button>
          );
        })}

        {visibleCount < mergedExercises.length && (
          <div ref={loadMoreRef} className="py-2 flex justify-center">
            <button
              type="button"
              style={FLAT_GLASS_CONTROL_STYLE}
              onClick={() => {
                playSfx('tap');
                setVisibleCount((prev) => Math.min(mergedExercises.length, prev + PAGE_BATCH_SIZE));
              }}
              className="lg-spring-btn h-9 px-4 rounded-xl border-[0.5px] text-xs font-serif font-bold text-[#7E5C4E] cursor-pointer"
            >
              加载更多
            </button>
          </div>
        )}

        {mergedExercises.length === 0 && (
          <div
            style={FLAT_GLASS_CONTROL_STYLE}
            className="text-center py-12 rounded-2xl border-[0.5px] p-6"
          >
            <VintageBow size={30} className="mx-auto mb-2 opacity-60" />
            <p className="font-serif text-sm text-[#9B7B6D]">没有找到匹配的动作</p>
            <button
              type="button"
              style={FLAT_GLASS_CONTROL_STYLE}
              onClick={() => {
                playSfx('filter');
                setSelectedCategory('ALL');
                setSelectedEquipment('ALL');
                setSearchQuery('');
              }}
              className="lg-spring-btn mt-3 h-9 rounded-xl border-[0.5px] px-4 text-xs font-serif font-bold text-[#AB1E56] cursor-pointer"
            >
              重置筛选
            </button>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      <ExerciseDetailModal
        exercise={selectedExercise}
        workoutLogs={workoutLogs}
        bodyGender={bodyGender}
        onClose={() => setSelectedExercise(null)}
        onAddToPlan={onSelectForPlan}
        onEdit={handleEditClick}
        onDelete={(ex) => {
          onDeleteExercise(ex.id);
          setSelectedExercise(null);
        }}
      />

      {/* Form Modal */}
      <ExerciseFormModal
        isOpen={isFormOpen}
        onClose={() => {
          setIsFormOpen(false);
          setEditingExercise(null);
        }}
        onSave={handleSaveExercise}
        initialExercise={editingExercise}
      />
    </div>
  );
};
