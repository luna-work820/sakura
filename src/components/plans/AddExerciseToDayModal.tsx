import React, { useState, useMemo, useEffect, useRef } from 'react';
import { ExerciseItem } from '../../types';
import {
  CATEGORY_LABELS,
  EQUIPMENT_FILTER_OPTIONS,
  VINTAGE_STICKER_PRESETS,
  getEquipmentSearchAliases,
  matchesEquipmentFilter,
} from '../../data/defaultExercises';
import openExercisesData from '../../data/openExercisesBundle.json';
import { GlassSelect, GlassSelectOption } from '../liquid-glass/glass-select';
import {
  PINK_MODAL_BTN_PRIMARY_CLASS,
  PINK_MODAL_BTN_SOFT_CLASS,
  PinkFrameModal,
} from '../common/PinkFrameModal';
import { playSfx } from '../../utils/soundFx';
import { Search, Plus, Check } from 'lucide-react';

interface AddExerciseToDayModalProps {
  isOpen: boolean;
  exercises: ExerciseItem[];
  currentExerciseIds: string[];
  onClose: () => void;
  onAdd: (exercise: ExerciseItem, sets: number, reps: string, weightKg?: number) => void;
  onPreviewExercise?: (exercise: ExerciseItem) => void;
  onCreateNewExercise?: () => void;
}

const BUNDLED_OPEN_EXERCISES = openExercisesData as ExerciseItem[];
const MODAL_BATCH_SIZE = 28;

const CATEGORY_OPTIONS: GlassSelectOption[] = Object.entries(CATEGORY_LABELS).map(
  ([value, meta]) => ({
    value,
    label: meta.name,
  })
);

const LIGHT_CONTROL_STYLE: React.CSSProperties = {
  background: 'rgba(255, 255, 255, 0.56)',
  borderColor: 'rgba(213, 105, 137, 0.28)',
};

export const AddExerciseToDayModal: React.FC<AddExerciseToDayModalProps> = ({
  isOpen,
  exercises,
  currentExerciseIds,
  onClose,
  onAdd,
  onPreviewExercise,
  onCreateNewExercise,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedEquipment, setSelectedEquipment] = useState<string>('ALL');
  const [visibleCount, setVisibleCount] = useState(MODAL_BATCH_SIZE);
  const [failedImageIds, setFailedImageIds] = useState<Record<string, boolean>>({});
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const mergedList = useMemo(() => {
    const normalizeName = (name: string) =>
      name.replace(/[（(][^）)]*[）)]/g, '').replace(/\s+/g, '').toLowerCase();
    const localIds = new Set(exercises.map((e) => e.id));
    const seenNames = new Set(exercises.map((e) => normalizeName(e.name)));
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
    const filteredBundled = BUNDLED_OPEN_EXERCISES.filter((item) => {
      if (localIds.has(item.id)) return false;
      const norm = normalizeName(item.name);
      if (seenNames.has(norm)) return false;
      if (!matchesFilter(item)) return false;
      seenNames.add(norm);
      return true;
    });
    return [...filteredLocal, ...filteredBundled];
  }, [exercises, selectedCategory, selectedEquipment, searchQuery]);

  useEffect(() => {
    if (isOpen) {
      setVisibleCount(MODAL_BATCH_SIZE);
    }
  }, [isOpen, selectedCategory, selectedEquipment, searchQuery]);

  useEffect(() => {
    const sentinel = loadMoreRef.current;
    if (!isOpen || !sentinel || visibleCount >= mergedList.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(mergedList.length, prev + MODAL_BATCH_SIZE));
        }
      },
      { rootMargin: '200px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [isOpen, visibleCount, mergedList.length]);

  const visibleList = useMemo(
    () => mergedList.slice(0, visibleCount),
    [mergedList, visibleCount]
  );

  return (
    <PinkFrameModal
      isOpen={isOpen}
      onClose={onClose}
      title="动作库"
      zIndexClass="z-[85]"
      maxWidthClass="max-w-md"
      maxHeightClass="max-h-[84dvh]"
      bodyClassName="flex flex-col overflow-hidden"
      headerRight={
        onCreateNewExercise ? (
          <button
            type="button"
            onClick={() => {
              playSfx('pop');
              onCreateNewExercise();
            }}
            aria-label="新建动作"
            className="lg-spring-btn h-7 w-7 rounded-full border-[0.5px] border-[#E5BDD0] bg-white/58 hover:bg-white/82 flex items-center justify-center text-[#8E1B4A] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        ) : undefined
      }
    >
      {/* Search & body part / equipment filter */}
      <div className="shrink-0 px-3.5 py-2.5 border-b-[0.5px] border-[#D56989]/18 space-y-2">
        <div
          style={LIGHT_CONTROL_STYLE}
          className="relative w-full flex items-center h-9 rounded-[10px] border-[0.5px] text-[#7E5C4E]"
        >
          <Search className="ml-2.5 w-3.5 h-3.5 text-[#997284] pointer-events-none shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索动作、肌群或器械"
            className="flex-1 min-w-0 h-full bg-transparent pl-2 pr-2.5 text-xs text-[#7E5C4E] placeholder:text-[#A07B8C] focus:outline-hidden"
          />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <GlassSelect
            flat={true}
            textTone="dark"
            label="部位"
            hideLabel
            value={selectedCategory}
            onValueChange={(next) => {
              if (next) setSelectedCategory(next);
            }}
            options={CATEGORY_OPTIONS}
            className="w-full min-w-0"
            triggerStyle={LIGHT_CONTROL_STYLE}
            triggerClassName="lg-spring-btn flex h-8 w-full cursor-pointer items-center justify-between rounded-[10px] border-[0.5px] px-2.5 text-xs font-bold text-[#7E5C4E] outline-none select-none hover:bg-white/75"
          />
          <GlassSelect
            flat={true}
            textTone="dark"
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
            triggerStyle={LIGHT_CONTROL_STYLE}
            triggerClassName="lg-spring-btn flex h-8 w-full cursor-pointer items-center justify-between rounded-[10px] border-[0.5px] px-2.5 text-xs font-bold text-[#7E5C4E] outline-none select-none hover:bg-white/75"
          />
        </div>
      </div>

      {/* Exercise List */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-2.5 space-y-2">
        {visibleList.map((ex, idx) => {
          const isAlreadyInPlan = currentExerciseIds.includes(ex.id);
          const isSticker = VINTAGE_STICKER_PRESETS.some((s) => s.emoji === ex.coverImage);

          return (
            <div
              key={ex.id}
              onClick={() => {
                if (onPreviewExercise) {
                  playSfx('expand');
                  onPreviewExercise(ex);
                }
              }}
              className={`lg-spring-btn flex items-center justify-between p-2 rounded-[10px] bg-white/46 border-[0.5px] border-[#E7C2D2] hover:bg-white/70 gap-2 ${
                onPreviewExercise ? 'cursor-pointer' : ''
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-11 h-11 rounded-[8px] bg-white/85 flex items-center justify-center shrink-0 overflow-hidden border-[0.5px] border-[#E7C2D2]">
                  {ex.coverImage && !isSticker && !failedImageIds[ex.id] ? (
                    <img
                      src={ex.coverImage}
                      alt={ex.name}
                      loading={idx < 6 ? 'eager' : 'lazy'}
                      decoding="async"
                      className={`w-full h-full ${
                        ex.coverImage.includes('hasaneyldrm/exercises-dataset')
                          ? 'object-cover object-center bg-[#F4F4F4]'
                          : 'object-contain bg-white'
                      }`}
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImageIds((prev) => ({ ...prev, [ex.id]: true }))
                      }
                    />
                  ) : ex.videoUrl && /\.(mp4|webm|mov)(\?.*)?$/i.test(ex.videoUrl) ? (
                    <video
                      src={`${ex.videoUrl}#t=0.5`}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover bg-black"
                    />
                  ) : (
                    <span className="text-lg">{isSticker ? ex.coverImage : '🎀'}</span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="text-xs font-bold text-[#7E5C4E] truncate">
                    {ex.name}
                  </h4>
                  <p className="text-xs text-[#9B7B6D] truncate mt-0.5">
                    {ex.targetMuscle}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isAlreadyInPlan}
                onClick={(e) => {
                  e.stopPropagation();
                  playSfx('success');
                  onAdd(ex, ex.defaultSets, ex.defaultReps, ex.defaultWeightKg);
                }}
                className={`${
                  isAlreadyInPlan
                    ? `${PINK_MODAL_BTN_SOFT_CLASS} opacity-60`
                    : PINK_MODAL_BTN_PRIMARY_CLASS
                } inline-flex items-center h-7 gap-1 px-2.5 shrink-0`}
              >
                {isAlreadyInPlan ? (
                  <Check className="w-3 h-3" />
                ) : (
                  <Plus className="w-3 h-3" />
                )}
                <span>{isAlreadyInPlan ? '已加' : '加入'}</span>
              </button>
            </div>
          );
        })}

        {visibleCount < mergedList.length && (
          <div ref={loadMoreRef} className="py-2 flex justify-center">
            <button
              type="button"
              onClick={() => {
                playSfx('tap');
                setVisibleCount((prev) => Math.min(mergedList.length, prev + MODAL_BATCH_SIZE));
              }}
              className={`${PINK_MODAL_BTN_SOFT_CLASS} h-8 px-4`}
            >
              更多
            </button>
          </div>
        )}

        {mergedList.length === 0 && (
          <div className="text-center py-8 text-xs text-[#9B7B6D]">
            无匹配动作
          </div>
        )}
      </div>
    </PinkFrameModal>
  );
};

