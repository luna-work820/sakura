import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { BodyweightSkillPoint, PlanDay, WorkoutLog } from '../../types';
import { playSfx } from '../../utils/soundFx';

const THEME_BAR_SHADES = ['#D56989', '#EC7BA5', '#AB1E56', '#F49FC2', '#C4527A'];

interface SakuraDotProps {
  cx?: number;
  cy?: number;
  index?: number;
}

const MiniSakuraDot: React.FC<SakuraDotProps> = ({ cx, cy }) => {
  if (typeof cx !== 'number' || typeof cy !== 'number') return null;
  const w = 18;
  const h = 17;
  return (
    <image
      href="/assets/tarot/sakura_node.webp"
      x={cx - w / 2}
      y={cy - h / 2}
      width={w}
      height={h}
      preserveAspectRatio="xMidYMid meet"
      style={{ pointerEvents: 'none', filter: 'drop-shadow(0 1px 1.5px rgba(171,30,86,0.22))' }}
    />
  );
};

const MiniSakuraActiveDot: React.FC<SakuraDotProps> = ({ cx, cy }) => {
  if (typeof cx !== 'number' || typeof cy !== 'number') return null;
  const w = 23;
  const h = 22;
  return (
    <image
      href="/assets/tarot/sakura_node.webp"
      x={cx - w / 2}
      y={cy - h / 2}
      width={w}
      height={h}
      preserveAspectRatio="xMidYMid meet"
      style={{ pointerEvents: 'none', filter: 'drop-shadow(0 1.5px 3px rgba(171,30,86,0.34))' }}
    />
  );
};

interface TrainingChartsPanelProps {
  workoutLogs: WorkoutLog[];
  planDays: PlanDay[];
  skillHistory?: BodyweightSkillPoint[];
  compact?: boolean;
  onEditChart?: (section: 'trend' | 'skills') => void;
}

type TrendTab = 'volume' | 'strength' | 'rpe' | 'bars';

const FROSTED_STRIP_STYLE: React.CSSProperties = {
  background:
    'linear-gradient(150deg, rgba(252, 251, 252, 0.84) 0%, rgba(254, 245, 249, 0.78) 100%)',
  backdropFilter: 'blur(24px) saturate(160%)',
  WebkitBackdropFilter: 'blur(24px) saturate(160%)',
  borderColor: 'rgba(220, 200, 210, 0.85)',
  boxShadow: '0 8px 24px -16px rgba(33, 28, 30, 0.14)',
};

export const TrainingChartsPanel: React.FC<TrainingChartsPanelProps> = ({
  workoutLogs,
  planDays,
  skillHistory = [],
  compact = false,
  onEditChart,
}) => {
  const [activeTab, setActiveTab] = useState<TrendTab>('volume');

  const historySeries = useMemo(() => {
    const sorted = [...workoutLogs].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
    return sorted.slice(compact ? -8 : -16).map((log, idx) => {
      return {
        id: log.id,
        dateLabel: log.date.slice(5),
        fullDate: log.date,
        dayName: log.dayName,
        volume: log.totalVolumeKg || 0,
        duration: log.durationMinutes || 0,
        rpe: log.rpe || 0,
        barColor: THEME_BAR_SHADES[idx % THEME_BAR_SHADES.length],
      };
    });
  }, [workoutLogs, planDays, compact]);

  const skillSeries = useMemo(() => {
    return [...skillHistory]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((pt) => ({
        fullDate: pt.date,
        date: pt.date.slice(5),
        pullSelfKg: pt.pullSelfKg,
        dipSelfKg: pt.dipSelfKg,
        chestPressKg: pt.chestPressKg,
      }));
  }, [skillHistory]);

  const editSection: 'trend' | 'skills' = activeTab === 'strength' ? 'skills' : 'trend';
  const isEmpty = activeTab === 'strength' ? skillSeries.length === 0 : historySeries.length === 0;

  const totalVolume = workoutLogs.reduce((acc, l) => acc + (l.totalVolumeKg || 0), 0);
  const avgRpe =
    workoutLogs.length > 0
      ? (workoutLogs.reduce((acc, l) => acc + (l.rpe || 0), 0) / workoutLogs.length).toFixed(1)
      : '0.0';
  const maxVolume = historySeries.length > 0 ? Math.max(...historySeries.map((d) => d.volume), 0) : 0;

  const tabs: Array<{ key: TrendTab; label: string }> = [
    { key: 'volume', label: '容量' },
    { key: 'strength', label: '突破' },
    { key: 'rpe', label: '强度' },
    { key: 'bars', label: '分布' },
  ];

  return (
    <div
      style={FROSTED_STRIP_STYLE}
      className="w-full rounded-[20px] border-[0.5px] px-5 py-4 space-y-4 text-[#7E5C4E]"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-4">
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  playSfx('tap');
                  setActiveTab(tab.key);
                }}
                className={`lg-spring-btn text-sm font-bold cursor-pointer transition-colors duration-200 ${
                  active
                    ? 'text-[#AB1E56]'
                    : 'text-[#B39689] hover:text-[#7E5C4E]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {onEditChart && (
          <button
            type="button"
            onClick={() => {
              playSfx('pop');
              onEditChart(editSection);
            }}
            className="lg-spring-btn text-xs font-medium text-[#AB1E56] hover:opacity-75 cursor-pointer shrink-0"
          >
            编辑
          </button>
        )}
      </div>

      {!isEmpty && (
        <div className="flex items-baseline gap-1.5 leading-none">
          <span className="text-2xl font-bold text-[#7E5C4E] tabular-nums">
            {activeTab === 'volume' && maxVolume.toLocaleString()}
            {activeTab === 'strength' && (totalVolume / 1000).toFixed(1)}
            {activeTab === 'rpe' && avgRpe}
            {activeTab === 'bars' && historySeries.length}
          </span>
          <span className="text-xs text-[#9B7B6D]">
            {activeTab === 'volume' && 'kg'}
            {activeTab === 'strength' && 't'}
            {activeTab === 'rpe' && 'RPE'}
            {activeTab === 'bars' && '次'}
          </span>
        </div>
      )}

      {isEmpty ? (
        <div className="h-28 flex flex-col items-center justify-center gap-2.5 text-xs text-[#9B7B6D]">
          <span>{activeTab === 'strength' ? '暂无突破记录' : '暂无趋势数据'}</span>
          {onEditChart && (
            <button
              type="button"
              onClick={() => {
                playSfx('pop');
                onEditChart(editSection);
              }}
              className="lg-spring-btn text-xs font-bold text-[#AB1E56] hover:opacity-75 cursor-pointer"
            >
              开始记录
            </button>
          )}
        </div>
      ) : (
        <div className="h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {activeTab === 'volume' ? (
              <AreaChart data={historySeries} margin={{ top: 12, right: 10, left: -20, bottom: 2 }}>
                <defs>
                  <linearGradient id="swatchVolGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D56989" stopOpacity={0.30} />
                    <stop offset="95%" stopColor="#F49FC2" stopOpacity={0.04} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5C8D4" strokeOpacity={0.65} vertical={false} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#9B7B6D' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#9B7B6D' }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div
                        style={{ background: 'rgba(255, 248, 251, 0.96)', backdropFilter: 'blur(12px)' }}
                        className="border-[0.5px] border-[#E7C2D2] shadow-sm rounded-xl p-2 text-xs text-[#7E5C4E]"
                      >
                        <div className="font-mono text-[#9B7B6D]">{d.fullDate}</div>
                        <div className="font-bold text-[#AB1E56]">{d.dayName}</div>
                        <div className="font-mono font-bold mt-0.5 text-[#7E5C4E]">{d.volume} kg</div>
                      </div>
                    );
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="volume"
                  stroke="#D56989"
                  strokeWidth={2.2}
                  fill="url(#swatchVolGrad)"
                  dot={<MiniSakuraDot />}
                  activeDot={<MiniSakuraActiveDot />}
                />
              </AreaChart>
            ) : activeTab === 'strength' ? (
              <LineChart data={skillSeries} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5C8D4" strokeOpacity={0.65} vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 12, fill: '#9B7B6D' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#9B7B6D' }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div
                        style={{ background: 'rgba(255, 248, 251, 0.96)', backdropFilter: 'blur(12px)' }}
                        className="border-[0.5px] border-[#E7C2D2] shadow-sm rounded-xl p-2 text-xs text-[#7E5C4E]"
                      >
                        <div className="font-mono text-[#9B7B6D]">{d.fullDate}</div>
                        <div className="font-mono text-[#AB1E56]">引体自承重: {d.pullSelfKg ?? '-'} kg</div>
                        <div className="font-mono text-[#D56989]">双杠自承重: {d.dipSelfKg ?? '-'} kg</div>
                        <div className="font-mono text-[#B66287]">胸推加片: {d.chestPressKg ?? '-'} kg</div>
                      </div>
                    );
                  }}
                />
                <Line connectNulls type="monotone" dataKey="pullSelfKg" stroke="#AB1E56" strokeWidth={2.2} dot={{ r: 3, fill: '#AB1E56', stroke: '#FFF', strokeWidth: 1 }} />
                <Line connectNulls type="monotone" dataKey="dipSelfKg" stroke="#D56989" strokeWidth={2.2} dot={{ r: 3, fill: '#D56989', stroke: '#FFF', strokeWidth: 1 }} />
                <Line connectNulls type="monotone" dataKey="chestPressKg" stroke="#F08CB4" strokeWidth={2.2} strokeDasharray="4 2" dot={{ r: 3, fill: '#F08CB4', stroke: '#FFF', strokeWidth: 1 }} />
              </LineChart>
            ) : activeTab === 'rpe' ? (
              <LineChart data={historySeries} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5C8D4" strokeOpacity={0.65} vertical={false} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#9B7B6D' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="left" tick={{ fontSize: 12, fill: '#9B7B6D' }} axisLine={false} tickLine={false} />
                <YAxis yAxisId="right" orientation="right" domain={[0, 10]} hide={true} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div
                        style={{ background: 'rgba(255, 248, 251, 0.96)', backdropFilter: 'blur(12px)' }}
                        className="border-[0.5px] border-[#E7C2D2] shadow-sm rounded-xl p-2 text-xs text-[#7E5C4E]"
                      >
                        <div className="font-mono text-[#9B7B6D]">{d.fullDate}</div>
                        <div className="font-mono text-[#AB1E56]">时长: {d.duration} 分</div>
                        <div className="font-mono text-[#D56989]">RPE: {d.rpe} / 10</div>
                      </div>
                    );
                  }}
                />
                <Line yAxisId="left" type="monotone" dataKey="duration" stroke="#D56989" strokeWidth={2.2} dot={{ r: 3, fill: '#D56989', stroke: '#FFF', strokeWidth: 1 }} />
                <Line yAxisId="right" type="monotone" dataKey="rpe" stroke="#AB1E56" strokeWidth={2.2} strokeDasharray="4 2" dot={{ r: 3, fill: '#AB1E56', stroke: '#FFF', strokeWidth: 1 }} />
              </LineChart>
            ) : (
              <BarChart data={historySeries} margin={{ top: 6, right: 6, left: -22, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5C8D4" strokeOpacity={0.65} vertical={false} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#9B7B6D' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#9B7B6D' }} axisLine={false} tickLine={false} />
                <Tooltip
                  content={({ active, payload }) => {
                    if (!active || !payload?.length) return null;
                    const d = payload[0].payload;
                    return (
                      <div
                        style={{ background: 'rgba(255, 248, 251, 0.96)', backdropFilter: 'blur(12px)' }}
                        className="border-[0.5px] border-[#E7C2D2] shadow-sm rounded-xl p-2 text-xs text-[#7E5C4E]"
                      >
                        <div className="font-bold text-[#AB1E56]">{d.dayName}</div>
                        <div className="font-mono text-[#9B7B6D]">{d.fullDate}</div>
                        <div className="font-mono font-bold text-[#7E5C4E]">{d.volume} kg</div>
                      </div>
                    );
                  }}
                />
                <Bar dataKey="volume" radius={[6, 6, 0, 0]} maxBarSize={24}>
                  {historySeries.map((entry) => (
                    <Cell key={entry.id} fill={entry.barColor} fillOpacity={0.9} />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
