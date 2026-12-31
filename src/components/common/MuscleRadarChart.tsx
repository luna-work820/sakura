import React from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';

export interface RadarDataPoint {
  subject: string;
  category: string;
  actualSets: number;
  score: number; // 0-100 normalized score
  idealBalance: number; // Open-source wger standard benchmark (0-100)
  fullMark: number;
}

interface MuscleRadarChartProps {
  data: RadarDataPoint[];
  size?: 'mini' | 'normal' | 'expanded';
  showComparison?: boolean;
  textTone?: 'dark' | 'light';
}

export const MuscleRadarChart: React.FC<MuscleRadarChartProps> = ({
  data,
  size = 'normal',
  showComparison = false,
  textTone = 'light',
}) => {
  const isMini = size === 'mini';
  const isLight = textTone === 'light';

  if (!data || data.length === 0) {
    return (
      <div className={`h-full w-full flex items-center justify-center text-xs ${isLight ? 'text-white/75' : 'text-[#9B7B6D]'}`}>
        暂无部位数据
      </div>
    );
  }

  return (
    <div className="w-full h-full flex items-center justify-center">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius={isMini ? '66%' : '76%'} data={data}>
          <PolarGrid
            stroke={isLight ? '#FFFFFF' : '#D56989'}
            strokeOpacity={isLight ? 0.28 : 0.24}
            strokeDasharray={isMini ? '2 2' : '3 3'}
          />
          <PolarAngleAxis
            dataKey="subject"
            tick={(props) => {
              const { x, y, payload, index } = props;
              const darkColors = ['#9A5B6B', '#8C6253', '#A05C72', '#7E5C4E', '#967264', '#8C6253'];
              const fill = isLight ? '#FFFFFF' : darkColors[(index ?? 0) % darkColors.length];
              return (
                <text
                  x={x}
                  y={y}
                  fill={fill}
                  fontSize={12}
                  fontWeight={700}
                  textAnchor="middle"
                  dominantBaseline="central"
                >
                  {payload.value}
                </text>
              );
            }}
          />
          <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />

          {/* User Actual Workout Sets / Volume Intensity */}
          <Radar
            name="实测训练强度"
            dataKey="score"
            stroke={isLight ? '#FFC2D9' : '#D56989'}
            strokeWidth={isMini ? 1.8 : 2.2}
            fill={isLight ? '#FF9DC0' : '#EA9CAF'}
            fillOpacity={isLight ? 0.42 : 0.44}
            dot={
              isMini
                ? false
                : {
                    r: 3.5,
                    fill: isLight ? '#FF9DC0' : '#D56989',
                    stroke: '#FFFFFF',
                    strokeWidth: 1.5,
                  }
            }
          />

          {/* Open-Source WGER / Athletic Balance Standard Benchmark */}
          {showComparison && (
            <Radar
              name="平衡基准"
              dataKey="idealBalance"
              stroke="#F49FC2"
              strokeWidth={1.6}
              strokeDasharray="3 3"
              fill="#F49FC2"
              fillOpacity={0.22}
            />
          )}

          {!isMini && (
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload && payload.length) {
                  const d = payload[0].payload as RadarDataPoint;
                  return (
                    <div
                      style={{
                        background: 'rgba(44, 24, 38, 0.72)',
                        backdropFilter: 'blur(12px)',
                        WebkitBackdropFilter: 'blur(12px)',
                      }}
                      className="border-[0.5px] border-white/60 shadow-lg rounded-xl p-2.5 text-xs text-white z-50"
                    >
                      <div className="font-serif font-bold text-[#FF9DC0] mb-1">
                        {d.subject}
                      </div>
                      <div className="text-xs space-y-0.5 font-mono">
                        <div>历史组数: <strong className="text-white">{d.actualSets} 组</strong></div>
                        <div>占比指数: <strong className="text-[#FFC2D9]">{d.score}%</strong></div>
                      </div>
                    </div>
                  );
                }
                return null;
              }}
            />
          )}
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};
