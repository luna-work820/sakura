import React, { useMemo, useRef, useState } from 'react';
import { PlanDay, WorkoutLog, WorkoutMood } from '../../types';
import { SOFT_AMBIENT_BG_IMAGE } from '../../data/backgroundSlides';
import {
  getDayColorScheme,
  resolveLogDayColor,
} from '../../data/dayColors';
import { MOOD_OPTIONS, getMoodKaomoji } from '../../data/moodOptions';
import {
  PINK_MODAL_BTN_PRIMARY_CLASS,
  PINK_MODAL_INPUT_CLASS,
  PinkFrameModal,
} from '../common/PinkFrameModal';
import { triggerHaptic } from '../../utils/storage';
import { playSfx } from '../../utils/soundFx';
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';

interface CalendarPageProps {
  workoutLogs: WorkoutLog[];
  planDays: PlanDay[];
  onAddManualLog: (log: WorkoutLog) => void;
  onDeleteLog: (logId: string) => void;
  onBack: () => void;
}

function getTodayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

export const CalendarPage: React.FC<CalendarPageProps> = ({
  workoutLogs,
  planDays,
  onAddManualLog,
  onDeleteLog,
  onBack,
}) => {
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDateStr, setSelectedDateStr] = useState<string>(() => getTodayIso());
  const [activeDayModalDate, setActiveDayModalDate] = useState<string | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);

  const [manualDate, setManualDate] = useState<string>(() => getTodayIso());
  const [manualDayId, setManualDayId] = useState<string>(planDays[0]?.id || '');
  const [manualDuration, setManualDuration] = useState(50);
  const [manualVolume, setManualVolume] = useState(2100);
  const [manualRpe, setManualRpe] = useState(7.5);
  const [manualMood, setManualMood] = useState<WorkoutMood>('VIBRANT');
  const [manualNotes, setManualNotes] = useState('');

  const swipeRef = useRef<{ x: number; y: number } | null>(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayIndex = new Date(year, month, 1).getDay();

  const logsByDate = useMemo(() => {
    const map: Record<string, WorkoutLog[]> = {};
    workoutLogs.forEach((log) => {
      if (!map[log.date]) map[log.date] = [];
      map[log.date].push(log);
    });
    return map;
  }, [workoutLogs]);

  const monthLogCount = useMemo(() => {
    const prefix = `${year}-${String(month + 1).padStart(2, '0')}-`;
    return workoutLogs.filter((l) => l.date.startsWith(prefix)).length;
  }, [workoutLogs, year, month]);

  const handleOpenAdd = (date?: string) => {
    playSfx('pop');
    const chosen = date || selectedDateStr || getTodayIso();
    setManualDate(chosen);
    setSelectedDateStr(chosen);
    const defaultDay = planDays[workoutLogs.length % (planDays.length || 1)] || planDays[0];
    setManualDayId(defaultDay?.id || '');
    setIsAddOpen(true);
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualDate) return;
    const matchedIdx = planDays.findIndex((d) => d.id === manualDayId);
    const matchedDay = matchedIdx >= 0 ? planDays[matchedIdx] : undefined;
    const colorKey = matchedDay
      ? matchedDay.colorKey || getDayColorScheme(matchedIdx).key
      : undefined;

    onAddManualLog({
      id: `manual_log_${Date.now()}`,
      date: manualDate,
      planName: '训练计划',
      dayId: matchedDay?.id,
      dayColorKey: colorKey,
      dayName: matchedDay?.dayName || '训练打卡',
      durationMinutes: Number(manualDuration) || 45,
      totalVolumeKg: Number(manualVolume) || 0,
      rpe: Number(manualRpe),
      mood: manualMood,
      reflectionNotes: manualNotes.trim() || undefined,
      stampIcon: getMoodKaomoji(manualMood),
      exercises: [],
    });

    playSfx('celebrate');
    triggerHaptic('success');
    setSelectedDateStr(manualDate);
    setManualNotes('');
    setIsAddOpen(false);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, input, select, textarea')) return;
    swipeRef.current = { x: e.clientX, y: e.clientY };
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!swipeRef.current) return;
    const dx = e.clientX - swipeRef.current.x;
    const dy = e.clientY - swipeRef.current.y;
    swipeRef.current = null;
    if (dx >= 70 && Math.abs(dy) < 60) {
      playSfx('swipe');
      onBack();
    }
  };

  const modalLogs = activeDayModalDate ? logsByDate[activeDayModalDate] || [] : [];

  return (
    <div
      className="relative min-h-[100dvh] w-full flex flex-col overflow-x-hidden lg-bounce-enter"
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      style={{
        background: 'linear-gradient(180deg, #F3EEF1 0%, #FAF7F9 62%, #FFFFFF 100%)',
      }}
    >
      {/* Full-bleed top-half artwork with progressive liquid-glass masked blur ramp */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={SOFT_AMBIENT_BG_IMAGE}
          alt=""
          aria-hidden="true"
          decoding="async"
          fetchPriority="high"
          className="w-full h-[64dvh] object-cover"
          style={{ objectPosition: '50% 24%' }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            backdropFilter: 'blur(2px) saturate(130%)',
            WebkitBackdropFilter: 'blur(2px) saturate(130%)',
            maskImage: 'linear-gradient(to bottom, transparent 18%, black 38%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 18%, black 38%, black 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            backdropFilter: 'blur(6px) saturate(142%)',
            WebkitBackdropFilter: 'blur(6px) saturate(142%)',
            maskImage: 'linear-gradient(to bottom, transparent 28%, black 50%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 28%, black 50%, black 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            backdropFilter: 'blur(14px) saturate(155%)',
            WebkitBackdropFilter: 'blur(14px) saturate(155%)',
            maskImage: 'linear-gradient(to bottom, transparent 38%, black 64%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 38%, black 64%, black 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            backdropFilter: 'blur(26px) saturate(165%)',
            WebkitBackdropFilter: 'blur(26px) saturate(165%)',
            maskImage: 'linear-gradient(to bottom, transparent 48%, black 76%, black 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, transparent 48%, black 76%, black 100%)',
          }}
        />
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(243,238,241,0) 0%, rgba(243,238,241,0) 24%, rgba(243,238,241,0.18) 44%, rgba(243,238,241,0.56) 66%, rgba(243,238,241,0.78) 100%)',
          }}
        />
      </div>

      {/* Upper artwork opening with month heading & prev/next controls only */}
      <div className="relative z-10 w-full h-[34dvh] min-h-[210px] max-h-[300px] shrink-0 flex flex-col justify-end pt-[max(1rem,env(safe-area-inset-top))]">
        <div className="mx-auto w-full max-w-md px-3.5 pb-2.5 flex items-end justify-between gap-2">
          <div>
            <h1
              className="text-xl font-bold text-[#882E4C] tracking-tight"
              style={{ textShadow: '0 1px 6px rgba(255,255,255,0.76)' }}
            >
              {year}年 {month + 1}月
            </h1>
            <div className="text-xs text-[#9B7B6D] mt-0.5 tabular-nums">
              本月打卡 <span className="font-mono font-bold text-[#D56989]">{monthLogCount}</span> 次
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                playSfx('nav');
                setCurrentDate(new Date(year, month - 1, 1));
              }}
              aria-label="上一月"
              style={{
                background: 'rgba(255,255,255,0.12)',
                backdropFilter: 'blur(8px) saturate(140%)',
                WebkitBackdropFilter: 'blur(8px) saturate(140%)',
                borderColor: 'rgba(255,255,255,0.68)',
              }}
              className="lg-spring-btn border-[0.5px] p-1.5 rounded-full text-[#9B7B6D]"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('nav');
                setCurrentDate(new Date(year, month + 1, 1));
              }}
              aria-label="下一月"
              style={{
                background: 'rgba(255,255,255,0.12)',
                backdropFilter: 'blur(8px) saturate(140%)',
                WebkitBackdropFilter: 'blur(8px) saturate(140%)',
                borderColor: 'rgba(255,255,255,0.68)',
              }}
              className="lg-spring-btn border-[0.5px] p-1.5 rounded-full text-[#9B7B6D]"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Lower half: seamless borderless calendar grid only */}
      <main className="relative z-10 flex-1 mx-auto w-full max-w-md px-3.5 pt-2 pb-[max(4.75rem,calc(env(safe-area-inset-bottom)+4rem))] space-y-3">
        {/* 星期头 */}
        <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-[#6A5761]">
          {['日', '一', '二', '三', '四', '五', '六'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        {/* 全宽无卡片月历网格 */}
        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstDayIndex }).map((_, i) => (
            <div key={`empty_${i}`} className="min-h-[58px]" />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const dayNum = i + 1;
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(
              dayNum
            ).padStart(2, '0')}`;
            const dayLogs = logsByDate[dateStr] || [];
            const hasLog = dayLogs.length > 0;
            const isToday = getTodayIso() === dateStr;
            const isSelected = selectedDateStr === dateStr;
            const primaryLog = dayLogs[0];
            const logColor = hasLog ? resolveLogDayColor(primaryLog, planDays) : null;

            return (
              <button
                key={dayNum}
                type="button"
                onClick={() => {
                  setSelectedDateStr(dateStr);
                  if (hasLog) {
                    playSfx('expand');
                    setActiveDayModalDate(dateStr);
                  } else {
                    handleOpenAdd(dateStr);
                  }
                }}
                style={
                  hasLog && logColor?.imageUrl
                    ? {
                        backgroundColor: 'transparent',
                        borderColor: isSelected ? logColor.solid : 'transparent',
                      }
                    : hasLog && logColor
                    ? {
                        backgroundColor: 'rgba(255, 255, 255, 0.14)',
                        backdropFilter: 'blur(10px) saturate(145%)',
                        WebkitBackdropFilter: 'blur(10px) saturate(145%)',
                        borderColor: isSelected ? logColor.solid : logColor.border,
                        color: logColor.text,
                      }
                    : {
                        backdropFilter: 'blur(8px) saturate(135%)',
                        WebkitBackdropFilter: 'blur(8px) saturate(135%)',
                      }
                }
                className={`lg-spring-btn relative overflow-visible h-[64px] rounded-2xl flex items-center justify-center ${
                  hasLog && logColor?.imageUrl
                    ? `p-0 border-[0.5px] ${isSelected ? 'ring-1 ring-[#D56989]' : ''}`
                    : hasLog
                    ? `px-0.5 py-1 border-[0.5px] font-bold ${isSelected ? 'ring-1 ring-[#D56989]' : ''}`
                    : isSelected
                    ? 'px-0.5 py-1 border-[0.5px] bg-[#EA9CAF]/18 border-[#D56989]/65 text-[#882E4C] font-bold'
                    : isToday
                    ? 'px-0.5 py-1 border-[0.5px] bg-[#C2DC80]/20 border-[#94B54A]/60 text-[#4B6318] font-bold'
                    : 'px-0.5 py-1 border-[0.5px] bg-white/10 border-white/70 text-[#9B7B6D]'
                }`}
              >
                {hasLog && logColor?.imageUrl ? (
                  <img
                    src={logColor.imageUrl}
                    alt={logColor.label}
                    decoding="async"
                    loading="lazy"
                    className="w-full h-full object-contain pointer-events-none select-none scale-[1.08]"
                  />
                ) : (
                  <span className="text-xs font-mono leading-none tabular-nums">{dayNum}</span>
                )}
              </button>
            );
          })}
        </div>
      </main>

      {/* 已打卡详情弹窗 */}
      <PinkFrameModal
        isOpen={Boolean(activeDayModalDate && modalLogs.length > 0)}
        onClose={() => setActiveDayModalDate(null)}
        title={activeDayModalDate || ''}
        zIndexClass="z-[85]"
        maxHeightClass="max-h-[76dvh]"
        headerRight={
          <button
            type="button"
            onClick={() => {
              const target = activeDayModalDate || getTodayIso();
              setActiveDayModalDate(null);
              handleOpenAdd(target);
            }}
            aria-label="补录"
            className="lg-spring-btn w-7 h-7 rounded-full bg-white/58 hover:bg-white/82 border-[0.5px] border-[#E5BDD0] flex items-center justify-center text-[#8E1B4A] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        }
        bodyClassName="px-4 py-3 space-y-3"
      >
        {modalLogs.map((log) => (
          <div
            key={log.id}
            className="rounded-xl bg-white/44 border-[0.5px] border-[#E7C2D2] p-3 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-bold text-[#7E5C4E] truncate">
                  {log.dayName}
                </span>
                <span className="text-xs text-[#9B7B6D] shrink-0 whitespace-nowrap">
                  {getMoodKaomoji(log.mood)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSfx('delete');
                  onDeleteLog(log.id);
                  if (modalLogs.length <= 1) {
                    setActiveDayModalDate(null);
                  }
                }}
                className="lg-spring-btn p-1 rounded-full text-[#997284] hover:text-[#CE2C31] cursor-pointer"
                aria-label="删除记录"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-center py-1 border-y-[0.5px] border-[#D56989]/18">
              <div>
                <span className="text-xs text-[#9B7B6D] block">时长</span>
                <span className="text-sm font-bold text-[#7E5C4E] tabular-nums">
                  {log.durationMinutes} 分钟
                </span>
              </div>
              <div>
                <span className="text-xs text-[#9B7B6D] block">容量</span>
                <span className="text-sm font-bold text-[#8E1B4A] tabular-nums">
                  {log.totalVolumeKg} kg
                </span>
              </div>
            </div>

            {log.exercises.length > 0 && (
              <div className="space-y-1">
                {log.exercises.map((ex, idx) => {
                  const doneSets = ex.sets.filter((s) => s.completed);
                  return (
                    <div
                      key={`${ex.exerciseId}_${idx}`}
                      className="flex items-center justify-between gap-2 text-xs text-[#7E5C4E]"
                    >
                      <span className="truncate">{ex.exerciseName}</span>
                      <span className="text-[#9B7B6D] shrink-0 tabular-nums">
                        {doneSets.length} 组
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {log.reflectionNotes && (
              <div className="text-xs text-[#7E5C4E] pt-1.5 border-t-[0.5px] border-[#D56989]/18 leading-relaxed">
                {log.reflectionNotes}
              </div>
            )}
          </div>
        ))}
      </PinkFrameModal>

      {/* 补录打卡弹窗 */}
      <PinkFrameModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title="补录打卡"
        asForm
        onSubmit={handleSaveManual}
        zIndexClass="z-[85]"
        maxHeightClass="max-h-[82dvh]"
        bodyClassName="px-4 py-3 space-y-3"
        footer={
          <button
            type="submit"
            className={`${PINK_MODAL_BTN_PRIMARY_CLASS} w-full h-9`}
          >
            保存
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-2">
          <input
            type="date"
            aria-label="日期"
            value={manualDate}
            onChange={(e) => setManualDate(e.target.value)}
            className={`${PINK_MODAL_INPUT_CLASS} h-9 px-2.5 tabular-nums`}
          />
          <select
            aria-label="训练项目"
            value={manualDayId}
            onChange={(e) => {
              playSfx('pop');
              setManualDayId(e.target.value);
            }}
            className={`${PINK_MODAL_INPUT_CLASS} h-9 px-2.5`}
          >
            {planDays.map((d) => (
              <option key={d.id} value={d.id}>
                {d.dayName}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-xs text-[#9B7B6D] block">时长</span>
            <input
              type="number"
              min={1}
              value={manualDuration}
              onChange={(e) => setManualDuration(Number(e.target.value))}
              className={`${PINK_MODAL_INPUT_CLASS} h-9 px-1.5 text-center font-bold tabular-nums`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-[#9B7B6D] block">容量 kg</span>
            <input
              type="number"
              min={0}
              value={manualVolume}
              onChange={(e) => setManualVolume(Number(e.target.value))}
              className={`${PINK_MODAL_INPUT_CLASS} h-9 px-1.5 text-center font-bold tabular-nums`}
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-[#9B7B6D] block">RPE</span>
            <input
              type="number"
              min={1}
              max={10}
              step={0.5}
              value={manualRpe}
              onChange={(e) => setManualRpe(Number(e.target.value))}
              className={`${PINK_MODAL_INPUT_CLASS} h-9 px-1.5 text-center font-bold tabular-nums`}
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {MOOD_OPTIONS.map((option) => {
            const active = manualMood === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-label={option.label}
                onClick={() => {
                  playSfx('pop');
                  setManualMood(option.id);
                }}
                className={`lg-spring-btn h-9 rounded-[10px] border-[0.5px] text-xs font-bold whitespace-nowrap cursor-pointer transition-colors duration-200 ease-out ${
                  active
                    ? 'bg-[#FADAE7]/90 border-[#D56989] text-[#8E1B4A]'
                    : 'bg-white/50 border-[#E7C2D2] text-[#9B7B6D] hover:bg-white/70'
                }`}
              >
                {option.kaomoji}
              </button>
            );
          })}
        </div>

        <textarea
          rows={2}
          value={manualNotes}
          onChange={(e) => setManualNotes(e.target.value)}
          placeholder="备注"
          className={`${PINK_MODAL_INPUT_CLASS} p-2.5 resize-none`}
        />
      </PinkFrameModal>
    </div>
  );
};
