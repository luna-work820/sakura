import React, { useState, useEffect, useMemo } from 'react';
import { BodyGender, ExerciseItem, VideoLinkItem, WorkoutLog } from '../../types';
import {
  CATEGORY_LABELS,
  VINTAGE_STICKER_PRESETS,
  getSpecificEquipmentLabel,
} from '../../data/defaultExercises';
import { VintageGarlandDivider } from '../common/VintageRibbonDecoration';
import { TargetMuscleMap } from '../common/TargetMuscleMap';
import {
  SAKURA_INNER_PETALS,
  SAKURA_OUTER_PETALS,
  SAKURA_STAMEN_PATHS,
} from '../common/SakuraPaths';
import {
  PINK_MODAL_BTN_PRIMARY_CLASS,
  PinkFrameModal,
} from '../common/PinkFrameModal';
import { buildYoutubeEmbedUrl, parseEmbedVideoUrl } from '../../utils/videoEmbed';
import { computeExerciseHistory, ExerciseHistorySnapshot } from '../../utils/trainingAnalytics';
import { playSfx } from '../../utils/soundFx';
import {
  ExternalLink,
  Plus,
  Edit2,
  Trash2,
  AlertCircle,
  Sparkles,
  Play,
  Link2,
  Flame,
} from 'lucide-react';

interface ExerciseDetailModalProps {
  exercise: ExerciseItem | null;
  workoutLogs?: WorkoutLog[];
  bodyGender?: BodyGender;
  onClose: () => void;
  onAddToPlan?: (exercise: ExerciseItem) => void;
  onEdit?: (exercise: ExerciseItem) => void;
  onDelete?: (exercise: ExerciseItem) => void;
}

function formatShortDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parseInt(parts[1], 10)}/${parseInt(parts[2], 10)}`;
  }
  return dateStr;
}

const ExerciseHistoryChart: React.FC<{ snapshot: ExerciseHistorySnapshot; label: string }> = ({
  snapshot,
  label,
}) => {
  const chronological = useMemo(() => [...snapshot.history].reverse(), [snapshot.history]);
  const width = 308;
  const height = 152;
  const padLeft = 42;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 26;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  if (chronological.length === 0) return null;

  const values = chronological.map((pt) => pt.metricValue);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const paddingVal = rawMax === rawMin ? Math.max(1, rawMax * 0.15) : (rawMax - rawMin) * 0.18;
  const minY = Math.max(0, rawMin - paddingVal);
  const maxY = rawMax + paddingVal;
  const spanY = maxY - minY || 1;

  const points = chronological.map((pt, idx) => {
    const x =
      chronological.length === 1
        ? padLeft + innerW / 2
        : padLeft + (idx / (chronological.length - 1)) * innerW;
    const y = padTop + innerH - ((pt.metricValue - minY) / spanY) * innerH;
    return { x, y, pt };
  });

  const linePath = points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    points.length >= 2
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padTop + innerH).toFixed(
          1
        )} L ${points[0].x.toFixed(1)} ${(padTop + innerH).toFixed(1)} Z`
      : '';

  const formatTick = (v: number) =>
    v >= 100 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, '');

  const gridLines = [0, 0.5, 1].map((ratio) => {
    const y = padTop + innerH * (1 - ratio);
    const val = minY + spanY * ratio;
    return { y, label: formatTick(val) };
  });

  const firstDate = formatShortDate(chronological[0].date);
  const lastDate = formatShortDate(chronological[chronological.length - 1].date);

  return (
    <div
      className="rounded-[12px] border-[0.5px] px-2 pt-2.5 pb-1.5"
      style={{
        background: 'rgba(255, 255, 255, 0.48)',
        borderColor: 'rgba(213, 105, 137, 0.24)',
      }}
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-36 block"
        role="img"
        aria-label={`${label}${snapshot.metricLabel}变化曲线`}
      >
        <defs>
          <linearGradient id="exerciseHistoryFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#EC7BA5" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#EC7BA5" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridLines.map((g) => (
          <g key={g.y}>
            <line
              x1={padLeft}
              y1={g.y}
              x2={width - padRight}
              y2={g.y}
              stroke="rgba(179, 150, 137, 0.28)"
              strokeWidth="0.6"
              strokeDasharray="2 3"
            />
            <text
              x={padLeft - 6}
              y={g.y + 4}
              textAnchor="end"
              fill="#9B7B6D"
              fontSize="12"
            >
              {g.label}
            </text>
          </g>
        ))}

        {areaPath && <path d={areaPath} fill="url(#exerciseHistoryFill)" />}

        {points.length >= 2 && (
          <path
            d={linePath}
            fill="none"
            stroke="#D56989"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {points.map((p, idx) => {
          const size = p.pt.isPr ? 16 : 12.5;
          return (
            <svg
              key={`${p.pt.date}-${idx}`}
              x={p.x - size / 2}
              y={p.y - size / 2}
              width={size}
              height={size}
              viewBox="0 0 64 64"
              aria-hidden="true"
              style={{
                overflow: 'visible',
                pointerEvents: 'none',
                filter: p.pt.isPr
                  ? 'drop-shadow(0 1px 2.5px rgba(171,30,86,0.34))'
                  : 'drop-shadow(0 0.8px 1.5px rgba(171,30,86,0.2))',
              }}
            >
              {SAKURA_OUTER_PETALS.map((d, i) => (
                <path
                  key={`o-${i}`}
                  d={d}
                  fill={p.pt.isPr ? '#EC7BA5' : '#F69EC2'}
                  stroke="#FFFFFF"
                  strokeOpacity={0.7}
                  strokeWidth={0.8}
                  strokeLinejoin="round"
                />
              ))}
              {SAKURA_INNER_PETALS.map((d, i) => (
                <path
                  key={`in-${i}`}
                  d={d}
                  fill={p.pt.isPr ? '#FCEAF1' : '#FDE2EC'}
                />
              ))}
              <g transform="translate(32 32) scale(0.92) translate(-32 -32)">
                {SAKURA_STAMEN_PATHS.map((d, i) => (
                  <path
                    key={`st-${i}`}
                    d={d}
                    fill={i % 3 === 0 ? '#F2A159' : '#FFE3B0'}
                  />
                ))}
                <ellipse cx={32} cy={32} rx={3.3} ry={3.4} fill="#F2A159" />
              </g>
            </svg>
          );
        })}

        <text x={padLeft} y={height - 5} textAnchor="start" fill="#9B7B6D" fontSize="12">
          {firstDate}
        </text>
        {chronological.length > 1 && (
          <text
            x={width - padRight}
            y={height - 5}
            textAnchor="end"
            fill="#9B7B6D"
            fontSize="12"
          >
            {lastDate}
          </text>
        )}
      </svg>
    </div>
  );
};

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  workoutLogs,
  bodyGender = 'female',
  onClose,
  onAddToPlan,
  onEdit,
  onDelete,
}) => {
  const isDirectVideo = Boolean(
    exercise?.videoUrl && /\.(mp4|webm|mov)(\?.*)?$/i.test(exercise.videoUrl)
  );
  const isSticker = Boolean(
    exercise && VINTAGE_STICKER_PRESETS.some((s) => s.emoji === exercise.coverImage)
  );
  const hasImagePreview = Boolean(exercise?.coverImage && !isSticker);
  const isAnimatedImage = Boolean(
    exercise?.coverImage &&
      (/\.gif(\?.*)?$/i.test(exercise.coverImage) ||
        /\/previews\/[^/]+\.webp(\?.*)?$/i.test(exercise.coverImage))
  );

  const [activeTab, setActiveTab] = useState<'tutorial' | 'history'>('tutorial');
  const [mediaMode, setMediaMode] = useState<'video' | 'gif'>(isDirectVideo ? 'video' : 'gif');
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const legacyParsedVideo = useMemo<VideoLinkItem | null>(() => {
    if (!exercise?.videoUrl || isDirectVideo) return null;
    const parsed = parseEmbedVideoUrl(exercise.videoUrl);
    if (!parsed) return null;
    return {
      id: `legacy_${parsed.platform}_${parsed.videoId}`,
      platform: parsed.platform,
      url: parsed.url,
      embedUrl: parsed.embedUrl,
      videoId: parsed.videoId,
      page: parsed.page,
      startSeconds: parsed.startSeconds,
    };
  }, [exercise?.videoUrl, isDirectVideo]);

  const historySnapshot = useMemo<ExerciseHistorySnapshot | null>(() => {
    if (!exercise) return null;
    return computeExerciseHistory(exercise.id, exercise.name, workoutLogs || []);
  }, [exercise, workoutLogs]);

  useEffect(() => {
    setActiveTab('tutorial');
    setMediaMode(isDirectVideo ? 'video' : 'gif');
    setPlayingVideoId(null);
    setImgError(false);
    setConfirmDelete(false);
  }, [exercise?.id, isDirectVideo]);

  if (!exercise) return null;

  const categoryMeta = CATEGORY_LABELS[exercise.category] || {
    name: exercise.category,
    icon: '🎀',
    color: '#D56989',
    bg: '#FCEEF4',
  };

  const showVideoPlayer = isDirectVideo && (mediaMode === 'video' || !hasImagePreview);

  const savedRefs = exercise.referenceVideos || [];
  const displayVideos: VideoLinkItem[] = [
    ...savedRefs,
    ...(legacyParsedVideo &&
    !savedRefs.some(
      (v) =>
        v.platform === legacyParsedVideo.platform &&
        v.videoId === legacyParsedVideo.videoId &&
        (v.page || 1) === (legacyParsedVideo.page || 1)
    )
      ? [legacyParsedVideo]
      : []),
  ];

  const isLegacyNonEmbedUrl = Boolean(exercise.videoUrl && !isDirectVideo && !legacyParsedVideo);
  const showImagePreview = hasImagePreview && !imgError;

  return (
    <PinkFrameModal
      isOpen={Boolean(exercise)}
      onClose={onClose}
      title={exercise.name}
      zIndexClass="z-[80]"
      maxWidthClass="max-w-md"
      maxHeightClass="max-h-[86dvh]"
      bodyClassName="px-4 py-3 space-y-4"
      headerRight={
        <>
          {onDelete && exercise.isCustom && (
            <button
              type="button"
              onClick={() => {
                playSfx('pop');
                setConfirmDelete((prev) => !prev);
              }}
              className="lg-spring-btn h-7 w-7 rounded-full border-[0.5px] border-[#E5BDD0] bg-white/58 hover:bg-white/82 flex items-center justify-center text-[#9B7B6D] hover:text-[#CE2C31] cursor-pointer"
              aria-label="删除动作"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onEdit && (
            <button
              type="button"
              onClick={() => {
                playSfx('tap');
                onEdit(exercise);
                onClose();
              }}
              className="lg-spring-btn h-7 w-7 rounded-full border-[0.5px] border-[#E5BDD0] bg-white/58 hover:bg-white/82 flex items-center justify-center text-[#9B7B6D] hover:text-[#7E5C4E] cursor-pointer"
              aria-label="编辑动作"
            >
              <Edit2 className="w-3.5 h-3.5" />
            </button>
          )}
        </>
      }
      footer={
        onAddToPlan ? (
          <button
            type="button"
            onClick={() => {
              playSfx('success');
              onAddToPlan(exercise);
              onClose();
            }}
            className={`${PINK_MODAL_BTN_PRIMARY_CLASS} w-full h-9 flex items-center justify-center gap-1.5`}
          >
            <Plus className="w-4 h-4" />
            <span>加入计划</span>
          </button>
        ) : undefined
      }
    >
      {/* Inline Two-Step Delete Confirmation */}
      {confirmDelete && onDelete && (
        <div className="px-3 py-2 rounded-[10px] bg-[#FFE8EC]/85 border-[0.5px] border-[#F0B2BC] flex items-center justify-between gap-2 text-xs">
          <span className="text-[#CE2C31] truncate">删除「{exercise.name}」？</span>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                playSfx('tap');
                setConfirmDelete(false);
              }}
              className="px-2.5 py-1 rounded-full bg-white/75 border-[0.5px] border-[#E5BDD0] text-[#9B7B6D] cursor-pointer"
            >
              取消
            </button>
            <button
              type="button"
              onClick={() => {
                playSfx('delete');
                onDelete(exercise);
              }}
              className="px-2.5 py-1 rounded-full bg-[#E5484D] border-[0.5px] border-[#CE2C31] font-bold text-white cursor-pointer"
            >
              删除
            </button>
          </div>
        </div>
      )}

      {/* 二折页切换：教程 / 历史记录 */}
      <div
        className="grid grid-cols-2 border-b-[0.5px]"
        style={{ borderColor: 'rgba(213, 105, 137, 0.24)' }}
      >
        {(
          [
            { id: 'tutorial', label: '教程' },
            { id: 'history', label: '历史记录' },
          ] as const
        ).map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (activeTab === tab.id) return;
                playSfx('tap');
                setActiveTab(tab.id);
              }}
              className={`relative pb-2 text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                isActive
                  ? 'font-bold text-[#AB1E56]'
                  : 'font-medium text-[#9B7B6D] hover:text-[#7E5C4E]'
              }`}
            >
              {tab.label}
              <span
                aria-hidden="true"
                className={`absolute left-4 right-4 bottom-0 h-[1.5px] bg-[#AB1E56] transition-opacity duration-[250ms] ease-out ${
                  isActive ? 'opacity-100' : 'opacity-0'
                }`}
              />
            </button>
          );
        })}
      </div>

      {activeTab === 'tutorial' ? (
        <div className="space-y-4">
          {/* Inline Video / Animated GIF / Sticker Preview */}
          <div className="relative w-full h-52 rounded-[10px] overflow-hidden bg-white/80 border-[0.5px] border-[#E7C2D2] flex items-center justify-center">
            {showVideoPlayer ? (
              <video
                key={exercise.videoUrl}
                src={exercise.videoUrl}
                controls
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                className={`w-full h-full ${
                  exercise.videoUrl?.includes('hasaneyldrm/exercises-dataset')
                    ? 'object-cover object-center bg-[#F4F4F4]'
                    : 'object-contain bg-black'
                }`}
              />
            ) : showImagePreview ? (
              <img
                src={exercise.coverImage}
                alt={exercise.name}
                decoding="async"
                className="w-full h-full object-contain bg-white"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
              />
            ) : (
              <div className="flex flex-col items-center justify-center p-4 text-center">
                <span className="text-5xl">
                  {isSticker ? exercise.coverImage : categoryMeta.icon}
                </span>
              </div>
            )}

            {isDirectVideo && showImagePreview && isAnimatedImage && (
              <div className="absolute top-2 left-2 flex items-center rounded-full bg-white/52 border-[0.5px] border-[#E7C2D2] backdrop-blur-md p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setMediaMode('video');
                  }}
                  className={`px-2.5 py-0.5 rounded-full transition-colors duration-[250ms] ease-out ${
                    mediaMode === 'video' ? 'bg-[#FDECF3] text-[#AB1E56] font-bold' : 'text-[#9B7B6D]'
                  }`}
                >
                  视频
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setMediaMode('gif');
                  }}
                  className={`px-2.5 py-0.5 rounded-full transition-colors duration-[250ms] ease-out ${
                    mediaMode === 'gif' ? 'bg-[#FDECF3] text-[#AB1E56] font-bold' : 'text-[#9B7B6D]'
                  }`}
                >
                  动图
                </button>
              </div>
            )}

            <div className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-white/52 border-[0.5px] border-[#E7C2D2] backdrop-blur-md text-[#7E5C4E] text-xs font-medium pointer-events-none">
              {getSpecificEquipmentLabel(exercise.equipment, exercise.name)}
            </div>
          </div>

          {/* Anatomy Target Muscle Map */}
          <TargetMuscleMap
            targetMuscle={exercise.targetMuscle}
            category={exercise.category}
            exerciseName={exercise.name}
            gender={bodyGender}
          />

          {/* Reference Videos */}
          {displayVideos.length > 0 && (
            <div className="p-3 rounded-2xl bg-white/46 border-[0.5px] border-[#E7C2D2] space-y-2">
              <div className="flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-[#AB1E56]" />
                <span className="font-serif text-xs font-bold text-[#7E5C4E]">参考视频</span>
              </div>

              <div className="space-y-2">
                {displayVideos.map((vid) => {
                  const isPlaying = playingVideoId === vid.id;
                  const isBili = vid.platform === 'bilibili';
                  return (
                    <div
                      key={vid.id}
                      className="rounded-xl bg-white/56 border-[0.5px] border-[#E7C2D2] overflow-hidden"
                    >
                      <div className="p-2 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            playSfx('pop');
                            setPlayingVideoId(isPlaying ? null : vid.id);
                          }}
                          className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                        >
                          <span
                            className={`text-xs px-1.5 py-0.5 rounded-md border-[0.5px] font-medium shrink-0 ${
                              isBili
                                ? 'bg-[#E1F6FD] text-[#00749E] border-[#96D5EE]'
                                : 'bg-[#FDECF3] text-[#AB1E56] border-[#F1B6CD]'
                            }`}
                          >
                            {isBili ? 'B站' : 'YouTube'}
                          </span>
                          <span className="text-xs text-[#7E5C4E] font-medium truncate">
                            {vid.title || `${vid.videoId}${vid.page && vid.page > 1 ? ` P${vid.page}` : ''}`}
                          </span>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              playSfx('pop');
                              setPlayingVideoId(isPlaying ? null : vid.id);
                            }}
                            className={`px-2 py-1 rounded-lg border-[0.5px] text-xs flex items-center gap-1 cursor-pointer ${
                              isPlaying
                                ? isBili
                                  ? 'bg-[#00749E] border-[#00749E] text-white'
                                  : 'bg-[#AB1E56] border-[#AB1E56] text-white'
                                : 'bg-[#FAF7F9] border-[#DFCFD7] text-[#7E5C4E]'
                            }`}
                            aria-label={isPlaying ? '收起' : '播放'}
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>{isPlaying ? '收起' : '播放'}</span>
                          </button>
                          <a
                            href={vid.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded-lg bg-[#FAF7F9] border-[0.5px] border-[#DFCFD7] text-[#9B7B6D] hover:text-[#7E5C4E]"
                            aria-label="原页打开"
                            title="原页打开"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>

                      {isPlaying && (
                        <div className="w-full aspect-video bg-black border-t-[0.5px] border-[#E7DAE0]">
                          <iframe
                            src={
                              vid.platform === 'youtube'
                                ? buildYoutubeEmbedUrl(vid.videoId, vid.startSeconds, true)
                                : vid.embedUrl
                            }
                            title={vid.title || vid.videoId}
                            className="w-full h-full border-0"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                            allowFullScreen
                            referrerPolicy="strict-origin-when-cross-origin"
                          />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Garland Divider */}
          <VintageGarlandDivider />

          {/* Mind-Muscle External Cues */}
          {exercise.mindMuscleCues && exercise.mindMuscleCues.length > 0 && (
            <div className="p-3 rounded-2xl bg-white/46 border-[0.5px] border-[#E7C2D2] space-y-2">
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-[#AB1E56]" />
                <h4 className="font-serif text-xs font-bold text-[#AB1E56]">
                  发力感觉
                </h4>
              </div>
              <ul className="space-y-1.5 text-xs text-[#7E5C4E]">
                {exercise.mindMuscleCues.map((cue, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 bg-white/90 p-2.5 rounded-xl border-[0.5px] border-[#E7DAE0] leading-relaxed"
                  >
                    <span className="text-[#AB1E56] font-bold shrink-0">›</span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Detailed Movement Cues */}
          {exercise.cues && exercise.cues.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <Sparkles className="w-4 h-4 text-[#AD5700]" />
                <h4 className="font-serif text-xs font-bold text-[#7E5C4E]">
                  动作要领
                </h4>
              </div>
              <ul className="space-y-2 text-xs text-[#7E5C4E]">
                {exercise.cues.map((cue, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 bg-[#FCFBFC]/90 p-2.5 rounded-xl border-[0.5px] border-[#DFCFD7] leading-relaxed"
                  >
                    <span className="w-4 h-4 rounded-full bg-[#FDECF3] text-[#AB1E56] flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                      {idx + 1}
                    </span>
                    <span>{cue}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Avoid Mistakes */}
          {exercise.avoidMistakes && exercise.avoidMistakes.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-2">
                <AlertCircle className="w-4 h-4 text-[#AD5700]" />
                <h4 className="font-serif text-xs font-bold text-[#AD5700]">
                  注意要点
                </h4>
              </div>
              <ul className="space-y-1.5 text-xs text-[#7E5C4E] bg-[#FFFBEB] p-3 rounded-xl border-[0.5px] border-[#F3D673]">
                {exercise.avoidMistakes.map((mistake, idx) => (
                  <li key={idx} className="flex items-start gap-1.5">
                    <span className="text-[#AD5700] font-bold">›</span>
                    <span>{mistake}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* External Non-Embed Webpage Video Link Fallback */}
          {isLegacyNonEmbedUrl && (
            <div className="p-3 rounded-xl bg-white/46 border-[0.5px] border-[#E7C2D2] flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs min-w-0">
                <span className="text-base shrink-0">🎬</span>
                <div className="min-w-0">
                  <span className="font-medium text-[#7E5C4E] block">外部链接</span>
                  <span className="text-xs text-[#9B7B6D] truncate max-w-[200px] block">{exercise.videoUrl}</span>
                </div>
              </div>
              <a
                href={exercise.videoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="lg-spring-btn flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF7F9] text-[#7E5C4E] text-xs font-medium border-[0.5px] border-[#DFCFD7] shrink-0"
              >
                <span>打开</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          {/* Personal Notes */}
          {exercise.notes && (
            <div className="p-3 rounded-[10px] bg-white/55 border-[0.5px] border-[#E7C2D2] text-xs text-[#7E5C4E]">
              <span className="font-bold text-[#8E1B4A] block mb-0.5">备注</span>
              <p className="leading-relaxed">{exercise.notes}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {!historySnapshot || historySnapshot.sessionCount === 0 ? (
            <div className="py-12 text-center text-xs text-[#9B7B6D]">
              暂无训练记录
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-xs text-[#9B7B6D]">最佳{historySnapshot.metricLabel}</div>
                  <div className="text-sm font-bold text-[#AB1E56] tabular-nums mt-0.5">
                    {historySnapshot.bestDisplay}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#9B7B6D]">突破</div>
                  <div className="text-sm font-bold text-[#7E5C4E] tabular-nums mt-0.5">
                    {historySnapshot.prCount} 次
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#9B7B6D]">场次</div>
                  <div className="text-sm font-bold text-[#7E5C4E] tabular-nums mt-0.5">
                    {historySnapshot.sessionCount} 次
                  </div>
                </div>
              </div>

              <ExerciseHistoryChart snapshot={historySnapshot} label={exercise.name} />

              <div className="divide-y-[0.5px] divide-[#D56989]/20">
                {historySnapshot.history.map((pt, idx) => (
                  <div
                    key={`${pt.date}-${idx}`}
                    className="py-2.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="text-[#9B7B6D] tabular-nums shrink-0">
                        {formatShortDate(pt.date)}
                      </span>
                      <span className="text-[#7E5C4E] font-medium truncate">
                        {pt.summary}
                      </span>
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      <span className="text-[#9B7B6D] tabular-nums">{pt.sets} 组</span>
                      {pt.isPr && (
                        <span className="text-xs font-bold text-[#AB1E56]">PR</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </PinkFrameModal>
  );
};
