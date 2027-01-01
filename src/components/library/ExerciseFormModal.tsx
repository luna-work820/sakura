import React, { useState, useEffect } from 'react';
import { ExerciseItem, MuscleCategory, TrainingGoalType, VideoLinkItem } from '../../types';
import { CATEGORY_LABELS, VINTAGE_STICKER_PRESETS } from '../../data/defaultExercises';
import { TRAINING_GOALS } from '../../utils/trainingAnalytics';
import {
  PINK_MODAL_BTN_PRIMARY_CLASS,
  PinkFrameModal,
} from '../common/PinkFrameModal';
import { resolveVideoLink } from '../../utils/videoEmbed';
import { playSfx } from '../../utils/soundFx';
import {
  Upload,
  Plus,
  Trash2,
  Link as LinkIcon,
  Loader2,
  Flame,
} from 'lucide-react';

interface ExerciseFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (exercise: ExerciseItem) => void;
  initialExercise?: ExerciseItem | null;
}

export const ExerciseFormModal: React.FC<ExerciseFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialExercise,
}) => {
  const [name, setName] = useState('');
  const [category, setCategory] = useState<MuscleCategory>('GLUTES');
  const [targetMuscle, setTargetMuscle] = useState('');
  const [equipment, setEquipment] = useState('哑铃');
  const [coverImage, setCoverImage] = useState('🎀');
  const [imageType, setImageType] = useState<'sticker' | 'url' | 'upload'>('sticker');
  const [customImageUrl, setCustomImageUrl] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [referenceVideos, setReferenceVideos] = useState<VideoLinkItem[]>([]);
  const [refLinkInput, setRefLinkInput] = useState('');
  const [resolvingRef, setResolvingRef] = useState(false);
  const [refLinkError, setRefLinkError] = useState<string | null>(null);
  const [cues, setCues] = useState<string[]>(['']);
  const [mindMuscleCues, setMindMuscleCues] = useState<string[]>(['']);
  const [avoidMistakes, setAvoidMistakes] = useState<string[]>(['']);
  const [notes, setNotes] = useState('');
  const [goalTags, setGoalTags] = useState<TrainingGoalType[]>([]);

  useEffect(() => {
    if (initialExercise) {
      setName(initialExercise.name);
      setCategory(initialExercise.category === 'LEGS_GLUTES' ? 'GLUTES' : initialExercise.category);
      setTargetMuscle(initialExercise.targetMuscle);
      setEquipment(initialExercise.equipment);
      setCoverImage(initialExercise.coverImage || '🎀');
      if (initialExercise.coverImage?.startsWith('data:')) {
        setImageType('upload');
        setCustomImageUrl('');
      } else if (initialExercise.coverImage?.startsWith('http')) {
        setImageType('url');
        setCustomImageUrl(initialExercise.coverImage);
      } else {
        setImageType('sticker');
        setCustomImageUrl('');
      }
      setVideoUrl(initialExercise.videoUrl || '');
      setReferenceVideos(initialExercise.referenceVideos || []);
      setRefLinkInput('');
      setRefLinkError(null);
      setCues(initialExercise.cues && initialExercise.cues.length > 0 ? initialExercise.cues : ['']);
      setMindMuscleCues(
        initialExercise.mindMuscleCues && initialExercise.mindMuscleCues.length > 0
          ? initialExercise.mindMuscleCues
          : ['']
      );
      setAvoidMistakes(
        initialExercise.avoidMistakes && initialExercise.avoidMistakes.length > 0
          ? initialExercise.avoidMistakes
          : ['']
      );
      setNotes(initialExercise.notes || '');
      setGoalTags(initialExercise.goalTags || []);
    } else {
      setName('');
      setCategory('GLUTES');
      setTargetMuscle('');
      setEquipment('哑铃');
      setCoverImage('🎀');
      setImageType('sticker');
      setCustomImageUrl('');
      setVideoUrl('');
      setReferenceVideos([]);
      setRefLinkInput('');
      setRefLinkError(null);
      setCues(['']);
      setMindMuscleCues(['']);
      setAvoidMistakes(['']);
      setNotes('');
      setGoalTags([]);
    }
  }, [initialExercise, isOpen]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setCoverImage(result);
        setImageType('upload');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAddReferenceLink = async () => {
    const raw = refLinkInput.trim();
    if (!raw) return;
    setResolvingRef(true);
    setRefLinkError(null);
    try {
      const resolved = await resolveVideoLink(raw);
      const exists = referenceVideos.some(
        (v) =>
          v.platform === resolved.platform &&
          v.videoId === resolved.videoId &&
          (v.page || 1) === (resolved.page || 1)
      );
      if (!exists) {
        setReferenceVideos((prev) => [...prev, resolved]);
        playSfx('success');
      }
      setRefLinkInput('');
    } catch (err: any) {
      setRefLinkError(err?.message || '链接解析失败');
    } finally {
      setResolvingRef(false);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const finalImage =
      imageType === 'upload'
        ? coverImage || '🎀'
        : imageType === 'url'
        ? customImageUrl.trim() || '🎀'
        : coverImage || '🎀';

    const newExercise: ExerciseItem = {
      id: initialExercise?.id || `ex_custom_${Date.now()}`,
      name: name.trim(),
      category,
      targetMuscle: targetMuscle.trim() || '全身主肌群',
      equipment: equipment.trim() || '自重',
      coverImage: finalImage,
      videoUrl: videoUrl.trim() || undefined,
      referenceVideos: referenceVideos.length > 0 ? referenceVideos : undefined,
      cues: cues.map((c) => c.trim()).filter(Boolean),
      mindMuscleCues: mindMuscleCues.map((c) => c.trim()).filter(Boolean),
      avoidMistakes: avoidMistakes.map((m) => m.trim()).filter(Boolean),
      notes: notes.trim() || undefined,
      isCustom: true,
      defaultSets: initialExercise?.defaultSets || 3,
      defaultReps: initialExercise?.defaultReps || '12次',
      defaultWeightKg: initialExercise?.defaultWeightKg,
      restSeconds: initialExercise?.restSeconds || 60,
      goalTags: goalTags.length > 0 ? goalTags : undefined,
    };

    playSfx('success');
    onSave(newExercise);
    onClose();
  };

  return (
    <PinkFrameModal
      isOpen={isOpen}
      onClose={onClose}
      title={initialExercise ? '编辑动作' : '新建动作'}
      asForm
      onSubmit={handleSave}
      zIndexClass="z-[95]"
      maxWidthClass="max-w-md"
      maxHeightClass="max-h-[86dvh]"
      bodyClassName="px-4 py-3.5 space-y-3.5 text-xs"
      footer={
        <button
          type="submit"
          className={`${PINK_MODAL_BTN_PRIMARY_CLASS} w-full h-9`}
        >
          保存
        </button>
      }
    >
          <div>
            <label className="block font-medium text-[#7E5C4E] mb-1">
              动作名称 <span className="text-[#AB1E56]">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：传统硬拉"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/58 border-[0.5px] border-[#E7C2D2] focus:border-[#AB1E56] focus:outline-hidden text-xs text-[#7E5C4E] placeholder:text-[#B39689]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-[#7E5C4E] mb-1">部位分类</label>
              <select
                value={category}
                onChange={(e) => {
                  playSfx('pop');
                  setCategory(e.target.value as MuscleCategory);
                }}
                className="w-full px-3 py-2 rounded-xl bg-white/58 border-[0.5px] border-[#E7C2D2] focus:border-[#AB1E56] focus:outline-hidden text-xs text-[#7E5C4E]"
              >
                {Object.entries(CATEGORY_LABELS)
                  .filter(([key]) => key !== 'ALL')
                  .map(([key, meta]) => (
                    <option key={key} value={key}>
                      {meta.icon} {meta.name}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-[#7E5C4E] mb-1">所需器械</label>
              <input
                type="text"
                value={equipment}
                onChange={(e) => setEquipment(e.target.value)}
                placeholder="杠铃 / 哑铃 / 自重"
                className="w-full px-3 py-2 rounded-xl bg-white/58 border-[0.5px] border-[#E7C2D2] focus:border-[#AB1E56] focus:outline-hidden text-xs text-[#7E5C4E] placeholder:text-[#B39689]"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium text-[#7E5C4E] mb-1">目标肌群</label>
            <input
              type="text"
              value={targetMuscle}
              onChange={(e) => setTargetMuscle(e.target.value)}
              placeholder="例如：臀大肌、腘绳肌、背阔肌"
              className="w-full px-3.5 py-2 rounded-xl bg-white/58 border-[0.5px] border-[#E7C2D2] focus:border-[#AB1E56] focus:outline-hidden text-xs text-[#7E5C4E] placeholder:text-[#B39689]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#7E5C4E] mb-1.5">适用目标</label>
            <div className="grid grid-cols-3 gap-1.5">
              {TRAINING_GOALS.map((g) => {
                const active = goalTags.includes(g.id);
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => {
                      playSfx('tap');
                      setGoalTags((prev) =>
                        prev.includes(g.id)
                          ? prev.filter((item) => item !== g.id)
                          : [...prev, g.id]
                      );
                    }}
                    className={`h-8 rounded-[10px] border-[0.5px] text-xs cursor-pointer transition-colors duration-[250ms] ease-out ${
                      active
                        ? 'bg-[#FADAE7]/85 border-[#E297B4] text-[#8E1B4A] font-bold'
                        : 'bg-white/55 border-[#E5D3DC] text-[#7E5C4E] hover:bg-white/80'
                    }`}
                  >
                    {g.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reference Videos (YouTube / B站) */}
          <div className="p-3 rounded-2xl bg-white/46 border-[0.5px] border-[#E7C2D2] space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-[#00749E]" />
                <label className="font-serif font-bold text-[#7E5C4E]">
                  参考视频 (YouTube / B站)
                </label>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={refLinkInput}
                onChange={(e) => {
                  setRefLinkInput(e.target.value);
                  if (refLinkError) setRefLinkError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddReferenceLink();
                  }
                }}
                placeholder="粘贴 YouTube 或 B站 链接"
                className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-white border-[0.5px] border-[#DFCFD7] focus:border-[#AB1E56] focus:outline-hidden text-xs text-[#7E5C4E] placeholder:text-[#B39689]"
              />
              <button
                type="button"
                disabled={resolvingRef || !refLinkInput.trim()}
                onClick={handleAddReferenceLink}
                className="lg-spring-btn h-9 rounded-xl border-[0.5px] border-[#DFCFD7] bg-[#FAF7F9] hover:bg-[#FDECF3] px-3 text-xs font-serif font-bold text-[#7E5C4E] disabled:opacity-45 cursor-pointer"
              >
                {resolvingRef ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  '解析'
                )}
              </button>
            </div>

            {refLinkError && (
              <p className="text-xs text-[#CE2C31]">{refLinkError}</p>
            )}

            {referenceVideos.length > 0 && (
              <div className="space-y-1.5">
                {referenceVideos.map((vid) => (
                  <div
                    key={vid.id}
                    className="flex items-center justify-between gap-2 p-2 rounded-xl bg-white border-[0.5px] border-[#E7DAE0]"
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <span
                        className={`text-xs px-1.5 py-0.5 rounded-md border-[0.5px] font-medium shrink-0 ${
                          vid.platform === 'bilibili'
                            ? 'bg-[#E1F6FD] text-[#00749E] border-[#96D5EE]'
                            : 'bg-[#FDECF3] text-[#AB1E56] border-[#F1B6CD]'
                        }`}
                      >
                        {vid.platform === 'bilibili' ? 'B站' : 'YouTube'}
                      </span>
                      <span className="text-xs text-[#7E5C4E] truncate">
                        {vid.title || vid.videoId}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        playSfx('delete');
                        setReferenceVideos((prev) => prev.filter((v) => v.id !== vid.id));
                      }}
                      className="lg-spring-btn p-1 text-[#9B7B6D] hover:text-[#CE2C31] shrink-0 cursor-pointer"
                      aria-label="删除参考视频"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Mind-Muscle External Cues (发力感觉) */}
          <div className="p-3 rounded-2xl bg-white/46 border-[0.5px] border-[#E7C2D2] space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#AB1E56]" />
                <label className="font-serif font-bold text-[#AB1E56]">发力感觉</label>
              </div>
              <button
                type="button"
                onClick={() => {
                  playSfx('pop');
                  setMindMuscleCues([...mindMuscleCues, '']);
                }}
                className="lg-spring-btn flex items-center gap-1 text-xs text-[#AB1E56] font-medium cursor-pointer"
              >
                <Plus className="w-3 h-3" /> 添加
              </button>
            </div>
            {mindMuscleCues.map((cue, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={cue}
                  onChange={(e) => {
                    const next = [...mindMuscleCues];
                    next[idx] = e.target.value;
                    setMindMuscleCues(next);
                  }}
                  placeholder="例如：像要把杠铃杆掰开一样"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-white border-[0.5px] border-[#DFCFD7] text-xs text-[#7E5C4E] placeholder:text-[#B39689] focus:outline-hidden focus:border-[#AB1E56]"
                />
                {mindMuscleCues.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('delete');
                      setMindMuscleCues(mindMuscleCues.filter((_, i) => i !== idx));
                    }}
                    className="lg-spring-btn p-1 text-[#9B7B6D] hover:text-[#CE2C31] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Detailed Movement Cues List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-medium text-[#7E5C4E]">动作要领</label>
              <button
                type="button"
                onClick={() => {
                  playSfx('pop');
                  setCues([...cues, '']);
                }}
                className="lg-spring-btn flex items-center gap-1 text-xs text-[#AB1E56] font-medium cursor-pointer"
              >
                <Plus className="w-3 h-3" /> 添加
              </button>
            </div>
            {cues.map((cue, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="w-4 h-4 rounded-full bg-[#FDECF3] text-[#AB1E56] flex items-center justify-center text-xs font-bold shrink-0">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={cue}
                  onChange={(e) => {
                    const newCues = [...cues];
                    newCues[idx] = e.target.value;
                    setCues(newCues);
                  }}
                  placeholder="分步骤动作细节"
                  className="flex-1 px-3 py-1.5 rounded-xl bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs text-[#7E5C4E] placeholder:text-[#B39689] focus:outline-hidden focus:border-[#AB1E56]"
                />
                {cues.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      playSfx('delete');
                      setCues(cues.filter((_, i) => i !== idx));
                    }}
                    className="lg-spring-btn p-1 text-[#9B7B6D] hover:text-[#CE2C31] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Cover Image Selection */}
          <div className="p-3 rounded-2xl bg-white/46 border-[0.5px] border-[#E7C2D2] space-y-2.5">
            <label className="block font-serif font-bold text-[#7E5C4E]">动图 / 封面</label>

            <div className="flex rounded-xl bg-[#FAF7F9] p-1 border-[0.5px] border-[#DFCFD7]">
              {(['sticker', 'url', 'upload'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    playSfx('tap');
                    setImageType(tab);
                  }}
                  className={`lg-spring-btn flex-1 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    imageType === tab
                      ? 'bg-[#FDECF3] text-[#AB1E56] border-[0.5px] border-[#F1B6CD]'
                      : 'text-[#9B7B6D]'
                  }`}
                >
                  {tab === 'sticker' ? '贴纸' : tab === 'url' ? '链接' : '上传'}
                </button>
              ))}
            </div>

            {imageType === 'sticker' && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {VINTAGE_STICKER_PRESETS.map((sticker) => (
                  <button
                    key={sticker.id}
                    type="button"
                    onClick={() => {
                      playSfx('pop');
                      setCoverImage(sticker.emoji);
                    }}
                    className={`lg-spring-btn p-2 rounded-xl border-[0.5px] flex flex-col items-center justify-center cursor-pointer ${
                      coverImage === sticker.emoji
                        ? 'bg-[#FDECF3] border-[#AB1E56]'
                        : 'bg-white border-[#E7DAE0]'
                    }`}
                  >
                    <span className="text-xl">{sticker.emoji}</span>
                  </button>
                ))}
              </div>
            )}

            {imageType === 'url' && (
              <input
                type="url"
                value={customImageUrl}
                onChange={(e) => {
                  setCustomImageUrl(e.target.value);
                  setCoverImage(e.target.value);
                }}
                placeholder="https://..."
                className="w-full px-3 py-2 rounded-xl bg-white border-[0.5px] border-[#DFCFD7] text-xs text-[#7E5C4E] placeholder:text-[#B39689]"
              />
            )}

            {imageType === 'upload' && (
              <label className="flex flex-col items-center justify-center w-full h-20 border-[0.5px] border-dashed border-[#D3BCC7] rounded-xl cursor-pointer bg-white">
                <Upload className="w-4 h-4 text-[#AB1E56] mb-1" />
                <span className="text-xs text-[#9B7B6D]">选择图片</span>
                <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
              </label>
            )}
          </div>

          {/* Direct MP4 Video URL */}
          <div>
            <label className="block font-medium text-[#7E5C4E] mb-1">直链视频 (.mp4)</label>
            <input
              type="url"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://.../demo.mp4"
              className="w-full px-3 py-2 rounded-xl bg-white/58 border-[0.5px] border-[#E7C2D2] text-xs text-[#7E5C4E] placeholder:text-[#B39689]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#7E5C4E] mb-1">备注</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-[10px] bg-white/62 border-[0.5px] border-[#E7C2D2] text-xs text-[#7E5C4E] focus:outline-hidden focus:border-[#D56989]"
            />
          </div>
    </PinkFrameModal>
  );
};
