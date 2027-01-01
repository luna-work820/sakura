import React, { useMemo, useRef, useState } from 'react';
import { MuscleCategory, PlanDay, TrainingGoalType, WorkoutPlan } from '../../types';
import { TRAINING_GOALS } from '../../utils/trainingAnalytics';
import {
  CARD_IMAGE_PALETTE,
  findPresetSchemeByImageUrl,
  getDayColorScheme,
} from '../../data/dayColors';
import {
  PINK_MODAL_BTN_PRIMARY_CLASS,
  PINK_MODAL_INPUT_CLASS,
  PinkFrameModal,
} from '../common/PinkFrameModal';
import { triggerHaptic } from '../../utils/storage';
import { playSfx } from '../../utils/soundFx';

const EMPTY_TAROT_IMAGE = '/assets/tarot/tarot_empty.webp';
export const BLUE_WHITE_MESH_TOKEN = 'mesh_blue_white';

export const BLUE_WHITE_DIFFUSED_STYLE: React.CSSProperties = {
  backgroundColor: '#F5FAFF',
  backgroundImage: [
    'radial-gradient(68% 58% at 18% 16%, rgba(130, 198, 255, 0.72) 0%, rgba(130, 198, 255, 0) 72%)',
    'radial-gradient(64% 60% at 84% 22%, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0) 68%)',
    'radial-gradient(72% 66% at 76% 78%, rgba(112, 186, 255, 0.68) 0%, rgba(112, 186, 255, 0) 74%)',
    'radial-gradient(62% 54% at 24% 82%, rgba(214, 236, 255, 0.92) 0%, rgba(214, 236, 255, 0) 72%)',
    'linear-gradient(155deg, #FFFFFF 0%, #E7F3FF 44%, #C6E2FF 78%, #F8FCFF 100%)',
  ].join(', '),
};

function resolveTarotImage(day: PlanDay, index: number): string {
  const matchedPreset =
    findPresetSchemeByImageUrl(day.customCardImage) ||
    findPresetSchemeByImageUrl(day.customHeroImage);
  if (matchedPreset) return matchedPreset.cardUrl;
  const externalCustom = day.customCardImage || day.customHeroImage;
  if (externalCustom && externalCustom !== BLUE_WHITE_MESH_TOKEN) {
    return externalCustom;
  }
  const scheme = getDayColorScheme(day.colorKey ?? index);
  return scheme.cardUrl;
}

function resolveHeroImage(day: PlanDay, index: number): string {
  const matchedPreset =
    findPresetSchemeByImageUrl(day.customHeroImage) ||
    findPresetSchemeByImageUrl(day.customCardImage);
  if (matchedPreset) return matchedPreset.heroUrl;
  if (day.customHeroImage) return day.customHeroImage;
  const scheme = getDayColorScheme(day.colorKey ?? index);
  return scheme.heroUrl;
}

function getCleanCardLabel(dayName: string): string {
  const parts = dayName.split(/[—\-]/);
  return (parts.length > 1 ? parts.slice(1).join(' ').trim() : dayName).trim();
}

interface TarotDeckPageProps {
  activePlan: WorkoutPlan;
  onUpdatePlan: (plan: WorkoutPlan) => void;
  onSelectPlanDay: (dayId: string) => void;
}

export const TarotDeckPage: React.FC<TarotDeckPageProps> = ({
  activePlan,
  onUpdatePlan,
  onSelectPlanDay,
}) => {
  const planDays = activePlan?.days || [];
  const totalCards = planDays.length + 1;

  const [activeIndex, setActiveIndex] = useState(0);
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const dragStartRef = useRef<{ x: number; y: number; active: boolean; moved: boolean } | null>(
    null
  );

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCardKey, setNewCardKey] = useState<string>('tarot_4');
  const [newCategory, setNewCategory] = useState<MuscleCategory>('LEGS_GLUTES');
  const [newGoalType, setNewGoalType] = useState<TrainingGoalType>('HYPERTROPHY');

  const safeIndex = Math.min(activeIndex, totalCards - 1);

  const bgSlides = useMemo(() => {
    const items = planDays.map((day, idx) => {
      const matchedPreset =
        findPresetSchemeByImageUrl(day.customHeroImage) ||
        findPresetSchemeByImageUrl(day.customCardImage);
      const scheme = matchedPreset || getDayColorScheme(day.colorKey ?? idx);
      const isExternalCustom = Boolean(day.customHeroImage && !matchedPreset);
      return {
        key: day.id,
        image: resolveHeroImage(day, idx),
        objectPosition: isExternalCustom ? '50% 34%' : scheme.heroObjectPosition,
      };
    });
    items.push({
      key: 'empty_hero',
      image: BLUE_WHITE_MESH_TOKEN,
      objectPosition: '50% 38%',
    });
    return items;
  }, [planDays]);

  const activeSlide = bgSlides[safeIndex];
  const isMeshActive = activeSlide?.image === BLUE_WHITE_MESH_TOKEN;

  const goPrev = () => {
    if (safeIndex <= 0) return;
    playSfx('card');
    triggerHaptic('light');
    setActiveIndex(safeIndex - 1);
  };

  const goNext = () => {
    if (safeIndex >= totalCards - 1) return;
    playSfx('card');
    triggerHaptic('light');
    setActiveIndex(safeIndex + 1);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartRef.current = { x: e.clientX, y: e.clientY, active: true, moved: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore unsupported pointer capture
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current?.active) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 12) {
      dragStartRef.current.moved = true;
    }
    if (Math.abs(dy) > Math.abs(dx) * 1.4 && Math.abs(dx) < 14) {
      dragStartRef.current = null;
      setDragOffsetX(0);
      return;
    }
    setDragOffsetX(Math.max(-160, Math.min(160, dx * 0.72)));
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const start = dragStartRef.current;
    dragStartRef.current = null;
    if (!start?.active) {
      setDragOffsetX(0);
      return;
    }
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    setDragOffsetX(0);

    if (dx <= -44) {
      goNext();
    } else if (dx >= 44) {
      goPrev();
    } else if (!start.moved && Math.abs(dx) <= 12 && Math.abs(dy) <= 18) {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = rect.width > 0 ? (e.clientX - rect.left) / rect.width : 0.5;
      if (relX < 0.2 && safeIndex > 0) {
        goPrev();
        return;
      }
      if (relX > 0.8 && safeIndex < totalCards - 1) {
        goNext();
        return;
      }
      if (safeIndex === planDays.length) {
        playSfx('pop');
        triggerHaptic('light');
        setNewCardKey(CARD_IMAGE_PALETTE[planDays.length % CARD_IMAGE_PALETTE.length].key);
        setNewName('');
        setIsCreateOpen(true);
      } else {
        const chosen = planDays[safeIndex];
        if (chosen) {
          playSfx('star_wand');
          triggerHaptic('light');
          onSelectPlanDay(chosen.id);
        }
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      goPrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      goNext();
    }
  };

  const handleCreatePlan = (e: React.FormEvent) => {
    e.preventDefault();
    const label = newName.trim() || `新计划 ${planDays.length + 1}`;
    const newDay: PlanDay = {
      id: `day_${Date.now()}`,
      dayName: `Day ${planDays.length + 1} — ${label}`,
      focusCategory: newCategory,
      goalType: newGoalType,
      colorKey: newCardKey,
      exercises: [],
    };
    onUpdatePlan({
      ...activePlan,
      days: [...planDays, newDay],
      updatedAt: new Date().toISOString(),
    });
    playSfx('success');
    triggerHaptic('success');
    setActiveIndex(planDays.length);
    setIsCreateOpen(false);
    setNewName('');
    setNewCategory('LEGS_GLUTES');
    setNewGoalType('HYPERTROPHY');
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className="fixed inset-0 w-screen h-[100dvh] overflow-hidden select-none outline-none bg-[#EEF5FC]"
    >
      {/* Background slides: photo backdrops or blue-white diffused mesh gradient for trailing create card */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-4 overflow-hidden bg-[#EEF5FC]"
      >
        {bgSlides.map((slide, idx) => {
          if (Math.abs(idx - safeIndex) > 1) return null;
          const isActive = idx === safeIndex;
          if (slide.image === BLUE_WHITE_MESH_TOKEN) {
            return (
              <div
                key={slide.key}
                className="absolute inset-0"
                style={{
                  ...BLUE_WHITE_DIFFUSED_STYLE,
                  opacity: isActive ? 1 : 0,
                  transition: 'opacity 250ms ease-out',
                }}
              />
            );
          }

          return (
            <img
              key={slide.key}
              src={slide.image}
              alt=""
              draggable={false}
              decoding="async"
              loading="eager"
              className="absolute inset-0 w-full h-full object-cover will-change-[opacity,transform]"
              style={{
                objectPosition: slide.objectPosition,
                opacity: isActive ? 1 : 0,
                transform: isActive ? 'scale(1.04)' : 'scale(1.07)',
                transition: 'opacity 250ms ease-out, transform 320ms ease-out',
              }}
            />
          );
        })}
      </div>

      {/* Single static soft blur + scrim layer (zero per-frame image filter re-rasterization) */}
      {!isMeshActive && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 backdrop-blur-[8px] saturate-[1.12]"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(255,255,255,0.06) 0%, rgba(52,20,38,0.16) 100%)',
          }}
        />
      )}

      {/* Fan-spread tarot deck */}
      <main
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="relative z-10 w-full h-full flex items-center justify-center touch-pan-y cursor-grab active:cursor-grabbing pt-[max(1rem,env(safe-area-inset-top))] pb-[max(4.4rem,calc(env(safe-area-inset-bottom)+3.8rem))]"
      >
        <div className="relative h-[min(70dvh,610px)] aspect-[420/890] flex items-center justify-center">
          {Array.from({ length: totalCards }).map((_, idx) => {
            const isEmptySlot = idx === planDays.length;
            const day = isEmptySlot ? null : planDays[idx];
            const matchedPreset =
              !isEmptySlot &&
              (findPresetSchemeByImageUrl(day!.customCardImage) ||
                findPresetSchemeByImageUrl(day!.customHeroImage));
            const isExternalCustomCard = Boolean(
              !isEmptySlot &&
                !matchedPreset &&
                (day!.customCardImage || day!.customHeroImage) &&
                (day!.customCardImage || day!.customHeroImage) !== BLUE_WHITE_MESH_TOKEN
            );
            const imageSrc = isEmptySlot ? EMPTY_TAROT_IMAGE : resolveTarotImage(day!, idx);
            const label = isEmptySlot ? '新建计划' : getCleanCardLabel(day!.dayName);

            const diff = idx - safeIndex;
            const absDiff = Math.abs(diff);
            if (absDiff > 2) return null;

            const baseRotate =
              diff === 0 ? 0 : diff === 1 ? 11 : diff === -1 ? -11 : diff > 1 ? 21 : -21;
            const baseShiftX =
              diff === 0 ? 0 : diff === 1 ? 58 : diff === -1 ? -58 : diff > 1 ? 104 : -104;
            const baseShiftY = diff === 0 ? 0 : absDiff === 1 ? 14 : 34;
            const scale = diff === 0 ? 1 : absDiff === 1 ? 0.92 : 0.84;
            const zIndex = 30 - absDiff * 5 + (diff > 0 ? 1 : 0);
            const opacity = diff === 0 ? 1 : absDiff === 1 ? 0.94 : 0.78;

            const tx = diff === 0 ? dragOffsetX : baseShiftX + dragOffsetX * 0.32;
            const rot = diff === 0 ? dragOffsetX * 0.045 : baseRotate + dragOffsetX * 0.02;

            return (
              <div
                key={isEmptySlot ? 'empty_slot' : day!.id}
                style={{
                  zIndex,
                  opacity,
                  transformOrigin: '50% 132%',
                  transform: `translate3d(${tx}px, ${baseShiftY}px, 0) rotate(${rot}deg) scale(${scale})`,
                  transition:
                    dragOffsetX === 0
                      ? 'transform 260ms ease-out, opacity 220ms ease-out'
                      : 'none',
                  pointerEvents: diff === 0 ? 'auto' : 'none',
                }}
                className="absolute inset-0 will-change-transform flex items-center justify-center"
              >
                <div className="relative h-full w-full active:scale-[0.985] transition-transform duration-150">
                  {diff === 0 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-[6%_4%_4%] rounded-[32px]"
                      style={{
                        background: isEmptySlot
                          ? 'radial-gradient(ellipse at center, rgba(42, 92, 148, 0.22) 0%, transparent 72%)'
                          : 'radial-gradient(ellipse at center, rgba(44, 18, 34, 0.26) 0%, transparent 72%)',
                        transform: 'translateY(14px) scale(1.06)',
                      }}
                    />
                  )}
                  <img
                    src={imageSrc}
                    alt={label}
                    draggable={false}
                    decoding="async"
                    loading={absDiff <= 1 ? 'eager' : 'lazy'}
                    className={`relative w-full h-full pointer-events-none ${
                      isExternalCustomCard
                        ? 'object-cover rounded-[26px]'
                        : 'object-contain'
                    }`}
                  />

                  <svg
                    viewBox="0 0 420 890"
                    className="pointer-events-none absolute inset-0 w-full h-full"
                    aria-hidden="true"
                  >
                    <defs>
                      <path
                        id={`tarotRibbonCurve_${isEmptySlot ? 'empty' : day!.id}`}
                        d="M 102,794 Q 210,846 318,794"
                        fill="none"
                      />
                    </defs>
                    <text
                      fill="#FFFFFF"
                      stroke="rgba(108, 32, 62, 0.36)"
                      strokeWidth="3"
                      paintOrder="stroke"
                      fontSize="24"
                      fontWeight="700"
                      letterSpacing="1.6"
                      textAnchor="middle"
                    >
                      <textPath
                        href={`#tarotRibbonCurve_${isEmptySlot ? 'empty' : day!.id}`}
                        startOffset="50%"
                      >
                        {label}
                      </textPath>
                    </text>
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* 创建训练计划弹窗 */}
      <PinkFrameModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="创建计划"
        asForm
        onSubmit={handleCreatePlan}
        zIndexClass="z-[85]"
        bodyClassName="px-4 py-3 space-y-3"
        footer={
          <button
            type="submit"
            className={`${PINK_MODAL_BTN_PRIMARY_CLASS} w-full h-9`}
          >
            加入卡组
          </button>
        }
      >
        <div className="grid grid-cols-[1fr_auto] gap-2">
          <input
            type="text"
            aria-label="计划名称"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="计划名称"
            className={`${PINK_MODAL_INPUT_CLASS} h-9 px-3`}
          />
          <select
            aria-label="重点部位"
            value={newCategory}
            onChange={(e) => {
              const nextCat = e.target.value as MuscleCategory;
              playSfx('pop');
              setNewCategory(nextCat);
              if (nextCat === 'CARDIO') setNewGoalType('CARDIO');
              else if (nextCat === 'PILATES_STRETCH') setNewGoalType('MOBILITY');
            }}
            className={`${PINK_MODAL_INPUT_CLASS} !w-[92px] h-9 px-2`}
          >
            <option value="BACK">背部</option>
            <option value="CHEST">胸部</option>
            <option value="LEGS_GLUTES">臀腿</option>
            <option value="SHOULDERS">肩部</option>
            <option value="CORE">核心</option>
            <option value="ARMS">手臂</option>
            <option value="CARDIO">心肺</option>
            <option value="PILATES_STRETCH">拉伸</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs text-[#9B7B6D]">训练目标</div>
          <div className="grid grid-cols-3 gap-1.5">
            {TRAINING_GOALS.map((goal) => {
              const selected = newGoalType === goal.id;
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setNewGoalType(goal.id);
                  }}
                  className={`lg-spring-btn h-8 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-200 ease-out ${
                    selected
                      ? 'bg-[#FADAE7]/85 border-[#D56989] font-bold text-[#8E1B4A]'
                      : 'bg-white/42 hover:bg-white/68 border-[#E7C2D2] font-medium text-[#9B7B6D]'
                  }`}
                >
                  {goal.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {CARD_IMAGE_PALETTE.map((card) => {
            const selected = newCardKey === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => {
                  playSfx('card');
                  setNewCardKey(card.key);
                }}
                aria-label="选择卡片"
                className={`lg-spring-btn rounded-[10px] p-1 border-[0.5px] flex items-center justify-center cursor-pointer transition-colors duration-200 ease-out ${
                  selected
                    ? 'bg-[#FADAE7]/85 border-[#D56989]'
                    : 'bg-white/42 hover:bg-white/68 border-[#E7C2D2]'
                }`}
              >
                <img
                  src={card.cardUrl}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="w-full aspect-[420/890] object-contain"
                />
              </button>
            );
          })}
        </div>
      </PinkFrameModal>
    </div>
  );
};
