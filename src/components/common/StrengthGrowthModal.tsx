import React, { useEffect, useState } from 'react';
import { StrengthMetricUnit, StrengthProgressEntry } from '../../types';
import { formatStrengthUnitLabel, StrengthRadarChart } from './StrengthRadarChart';
import {
  PINK_MODAL_BTN_PRIMARY_CLASS,
  PINK_MODAL_INPUT_CLASS,
  PinkFrameModal,
} from './PinkFrameModal';
import { playSfx } from '../../utils/soundFx';
import { triggerHaptic } from '../../utils/storage';

interface StrengthGrowthModalProps {
  isOpen: boolean;
  strengthProgress: StrengthProgressEntry[];
  bodyWeightKg?: number;
  onClose: () => void;
  onSave: (nextProgress: StrengthProgressEntry[]) => void;
}

const DEFAULT_DIMS: StrengthProgressEntry[] = [
  { exercise: '深蹲', unit: 'kg', date1: '上阶段', val1: '20 kg', date2: '', val2: '30 kg', growth: '+50%', previousKg: 20, currentKg: 30, targetKg: 60 },
  { exercise: '卧推', unit: 'kg', date1: '上阶段', val1: '20 kg', date2: '', val2: '30 kg', growth: '+50%', previousKg: 20, currentKg: 30, targetKg: 40 },
  { exercise: '硬拉', unit: 'kg', date1: '上阶段', val1: '45 kg', date2: '', val2: '60 kg', growth: '+33.3%', previousKg: 45, currentKg: 60, targetKg: 70 },
  { exercise: '高翻', unit: 'kg', date1: '上阶段', val1: '20 kg', date2: '', val2: '30 kg', growth: '+50%', previousKg: 20, currentKg: 30, targetKg: 45 },
  { exercise: '地雷管', unit: 'kg', date1: '上阶段', val1: '5 kg', date2: '', val2: '10 kg', growth: '+100%', previousKg: 5, currentKg: 10, targetKg: 20 },
];

const UNIT_OPTIONS: Array<{ value: StrengthMetricUnit; label: string }> = [
  { value: 'kg', label: 'kg' },
  { value: 'sec', label: '秒' },
  { value: 'min', label: '分' },
];

function parseNumeric(val?: string, fallback = 0): number {
  if (!val) return fallback;
  const m = val.match(/(\d+(?:\.\d+)?)/);
  return m ? parseFloat(m[1]) : fallback;
}

function getLocalToday(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function computeGrowthText(
  prevVal: number,
  currVal: number,
  unit: StrengthMetricUnit
): string {
  const diff = Math.round((currVal - prevVal) * 10) / 10;
  if (prevVal > 0) {
    const pct = Math.round(((currVal - prevVal) / prevVal) * 1000) / 10;
    const sign = pct > 0 ? '+' : '';
    return `${sign}${pct}%`;
  }
  const sign = diff > 0 ? '+' : '';
  return `${sign}${diff} ${formatStrengthUnitLabel(unit)}`;
}

export const StrengthGrowthModal: React.FC<StrengthGrowthModalProps> = ({
  isOpen,
  strengthProgress,
  bodyWeightKg = 57,
  onClose,
  onSave,
}) => {
  const [draft, setDraft] = useState<StrengthProgressEntry[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    const normalized = DEFAULT_DIMS.map((def, idx) => {
      const existing =
        strengthProgress[idx] ||
        strengthProgress.find((p) => p.exercise === def.exercise) ||
        def;
      const unit: StrengthMetricUnit =
        existing.unit === 'sec' || existing.unit === 'min' ? existing.unit : 'kg';
      const unitText = formatStrengthUnitLabel(unit);
      const previousKg =
        typeof existing.previousKg === 'number'
          ? existing.previousKg
          : parseNumeric(existing.val1, def.previousKg ?? 20);
      const currentKg =
        typeof existing.currentKg === 'number'
          ? existing.currentKg
          : parseNumeric(existing.val2, def.currentKg ?? 30);
      const targetKg =
        typeof existing.targetKg === 'number' && existing.targetKg > 0
          ? existing.targetKg
          : def.targetKg ?? 60;

      return {
        ...existing,
        exercise: existing.exercise || def.exercise,
        unit,
        previousKg,
        currentKg,
        targetKg,
        val1: `${previousKg} ${unitText}`,
        val2: `${currentKg} ${unitText}`,
        growth: computeGrowthText(previousKg, currentKg, unit),
      };
    });
    setDraft(normalized);
  }, [isOpen, strengthProgress]);

  if (!isOpen) return null;

  const updateName = (idx: number, nextName: string) => {
    setDraft((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, exercise: nextName } : item))
    );
  };

  const updateUnit = (idx: number, nextUnit: StrengthMetricUnit) => {
    playSfx('tap');
    setDraft((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const unitText = formatStrengthUnitLabel(nextUnit);
        const prevVal = item.previousKg ?? 0;
        const currVal = item.currentKg ?? 0;
        return {
          ...item,
          unit: nextUnit,
          val1: `${prevVal} ${unitText}`,
          val2: `${currVal} ${unitText}`,
          growth: computeGrowthText(prevVal, currVal, nextUnit),
        };
      })
    );
  };

  const updateNumber = (
    idx: number,
    field: 'currentKg' | 'targetKg',
    raw: string
  ) => {
    const parsed = parseFloat(raw);
    const num = Number.isNaN(parsed) ? 0 : Math.max(0, parsed);
    setDraft((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item;
        const unit: StrengthMetricUnit =
          item.unit === 'sec' || item.unit === 'min' ? item.unit : 'kg';
        const unitText = formatStrengthUnitLabel(unit);
        const next = { ...item, [field]: num };
        const prevVal = next.previousKg ?? 0;
        const currVal = next.currentKg ?? 0;
        next.val2 = `${currVal} ${unitText}`;
        next.growth = computeGrowthText(prevVal, currVal, unit);
        return next;
      })
    );
  };

  const handleConfirm = () => {
    const today = getLocalToday();
    const finalEntries: StrengthProgressEntry[] = draft.map((item, idx) => {
      const unit: StrengthMetricUnit =
        item.unit === 'sec' || item.unit === 'min' ? item.unit : 'kg';
      const unitText = formatStrengthUnitLabel(unit);
      const prevVal = item.previousKg ?? 0;
      const currVal = item.currentKg ?? 0;
      const targVal = Math.max(1, item.targetKg ?? 1);
      const cleanName = item.exercise.trim() || DEFAULT_DIMS[idx]?.exercise || `维度${idx + 1}`;
      const existingHistory = Array.isArray(item.history) ? [...item.history] : [];
      const todayIdx = existingHistory.findIndex((h) => h.date === today);
      if (todayIdx >= 0) {
        existingHistory[todayIdx] = { date: today, kg: currVal, value: currVal };
      } else {
        existingHistory.push({ date: today, kg: currVal, value: currVal });
      }
      return {
        ...item,
        exercise: cleanName,
        unit,
        previousKg: prevVal,
        currentKg: currVal,
        targetKg: targVal,
        date1: item.date1 || '上阶段',
        val1: `${prevVal} ${unitText}`,
        date2: today,
        val2: `${currVal} ${unitText}`,
        growth: computeGrowthText(prevVal, currVal, unit),
        history: existingHistory.sort((a, b) => a.date.localeCompare(b.date)),
      };
    });
    playSfx('celebrate');
    triggerHaptic('success');
    onSave(finalEntries);
    onClose();
  };

  return (
    <PinkFrameModal
      isOpen={isOpen}
      onClose={onClose}
      title="五维突破"
      zIndexClass="z-[80]"
      maxWidthClass="max-w-md"
      maxHeightClass="max-h-[86dvh]"
      bodyClassName="px-4 py-3 space-y-3"
      footer={
        <button
          type="button"
          onClick={handleConfirm}
          className={`${PINK_MODAL_BTN_PRIMARY_CLASS} w-full h-9`}
        >
          保存
        </button>
      }
    >
      <div className="shrink-0">
        <StrengthRadarChart
          strengthProgress={draft}
          bodyWeightKg={bodyWeightKg}
          heightClass="h-44"
          compact={false}
          textTone="dark"
        />
      </div>

      <div className="space-y-2.5">
        {draft.map((item, idx) => {
          const unit: StrengthMetricUnit =
            item.unit === 'sec' || item.unit === 'min' ? item.unit : 'kg';
          const unitText = formatStrengthUnitLabel(unit);

          return (
            <div
              key={idx}
              className="rounded-[12px] bg-white/48 border-[0.5px] border-[#E7C2D2] px-3 py-2.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={item.exercise}
                  maxLength={8}
                  placeholder="维度名称"
                  onChange={(e) => updateName(idx, e.target.value)}
                  aria-label={`维度${idx + 1}名称`}
                  className={`${PINK_MODAL_INPUT_CLASS} h-7 px-2 font-bold text-[#7E5C4E] flex-1 min-w-0`}
                />

                <div className="inline-flex items-center rounded-lg border-[0.5px] border-[#E7C2D2] bg-white/55 p-0.5 shrink-0">
                  {UNIT_OPTIONS.map((opt) => {
                    const active = unit === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => updateUnit(idx, opt.value)}
                        className={`px-2 py-0.5 rounded-md text-xs cursor-pointer transition-colors duration-200 ease-out ${
                          active
                            ? 'bg-[#FADAE7] text-[#8E1B4A] font-bold'
                            : 'text-[#9B7B6D] hover:text-[#7E5C4E]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-xs text-[#9B7B6D] mb-1">
                    当前 ({unitText})
                  </span>
                  <input
                    type="number"
                    step={unit === 'kg' ? '0.5' : '1'}
                    min="0"
                    inputMode="decimal"
                    value={item.currentKg === 0 ? '' : (item.currentKg ?? '')}
                    placeholder="0"
                    onChange={(e) => updateNumber(idx, 'currentKg', e.target.value)}
                    className={`${PINK_MODAL_INPUT_CLASS} h-8 px-2 text-center font-bold tabular-nums`}
                  />
                </label>
                <label className="block">
                  <span className="block text-xs text-[#9B7B6D] mb-1">
                    目标 ({unitText})
                  </span>
                  <input
                    type="number"
                    step={unit === 'kg' ? '0.5' : '1'}
                    min="1"
                    inputMode="decimal"
                    value={item.targetKg === 0 ? '' : (item.targetKg ?? '')}
                    placeholder="1"
                    onChange={(e) => updateNumber(idx, 'targetKg', e.target.value)}
                    className={`${PINK_MODAL_INPUT_CLASS} h-8 px-2 text-center font-bold text-[#8E1B4A] tabular-nums`}
                  />
                </label>
              </div>
            </div>
          );
        })}
      </div>
    </PinkFrameModal>
  );
};
