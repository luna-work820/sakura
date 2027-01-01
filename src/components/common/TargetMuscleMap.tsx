import React, { useMemo, useState } from 'react';
import Body, { ExtendedBodyPart, Slug } from '@mjcdev/react-body-highlighter';
import { BodyGender, MuscleCategory } from '../../types';

interface TargetMuscleMapProps {
  targetMuscle: string;
  category: MuscleCategory;
  exerciseName?: string;
  gender?: BodyGender;
}

const SLUG_LABELS: Partial<Record<Slug, string>> = {
  neck: '颈部',
  trapezius: '斜方肌',
  deltoids: '三角肌',
  chest: '胸肌',
  biceps: '肱二头肌',
  triceps: '肱三头肌',
  forearm: '前臂',
  hands: '手部',
  'upper-back': '上背部',
  abs: '腹直肌',
  obliques: '腹斜肌',
  'lower-back': '下背部',
  gluteal: '臀肌',
  adductors: '内收肌',
  quadriceps: '股四头肌',
  hamstring: '腘绳肌',
  knees: '膝部',
  tibialis: '胫骨前肌',
  calves: '小腿',
  ankles: '踝部',
  feet: '足部',
};

const KEYWORD_TO_MUSCLES: Array<{ pattern: RegExp; muscles: Slug[]; primary?: boolean }> = [
  { pattern: /背阔|大圆|上背|中背|引体|下拉|划船/, muscles: ['upper-back'], primary: true },
  { pattern: /斜方/, muscles: ['trapezius'] },
  { pattern: /下背|竖脊|脊柱|硬拉|罗马椅|后侧链/, muscles: ['lower-back'], primary: true },
  { pattern: /胸大肌|胸肌|推胸|夹胸|卧推|飞鸟|俯卧撑/, muscles: ['chest'], primary: true },
  { pattern: /三角肌前束|前束/, muscles: ['deltoids'] },
  { pattern: /三角肌中束|中束|侧平举|推肩|肩/, muscles: ['deltoids'], primary: true },
  { pattern: /三角肌后束|后束|反向飞鸟/, muscles: ['deltoids'], primary: true },
  { pattern: /二头/, muscles: ['biceps'], primary: true },
  { pattern: /三头|双杠|臂屈伸|下压/, muscles: ['triceps'] },
  { pattern: /前臂|小臂|握力/, muscles: ['forearm'] },
  { pattern: /腹直肌|腹肌|卷腹|健腹轮|举腿|核心|抗伸展/, muscles: ['abs'], primary: true },
  { pattern: /腹斜肌|腹横肌|抗旋转|侧腹|pallof/i, muscles: ['obliques'], primary: true },
  { pattern: /臀大肌|臀肌|臀冲|臀推|臀桥|臀/, muscles: ['gluteal'], primary: true },
  { pattern: /股四头|大腿前|深蹲|箭步蹲/, muscles: ['quadriceps'], primary: true },
  { pattern: /腘绳肌|大腿后|硬拉/, muscles: ['hamstring'], primary: true },
  { pattern: /内收|夹腿|盆底/, muscles: ['adductors'], primary: true },
  { pattern: /外展/, muscles: ['gluteal'], primary: true },
  { pattern: /小腿/, muscles: ['calves'], primary: true },
  { pattern: /颈/, muscles: ['neck'] },
];

const CATEGORY_FALLBACK: Record<MuscleCategory, Slug[]> = {
  BACK: ['upper-back', 'deltoids', 'biceps'],
  CHEST: ['chest', 'triceps', 'deltoids'],
  SHOULDERS: ['deltoids', 'trapezius'],
  ARMS: ['biceps', 'triceps'],
  GLUTES: ['gluteal', 'hamstring'],
  LEGS: ['quadriceps', 'hamstring', 'calves'],
  LEGS_GLUTES: ['gluteal', 'quadriceps', 'hamstring'],
  CORE: ['abs', 'obliques'],
  CARDIO: ['quadriceps', 'gluteal', 'abs'],
  PILATES_STRETCH: ['upper-back', 'lower-back'],
};

const ALL_BODY_SLUGS: Slug[] = [
  'neck',
  'trapezius',
  'deltoids',
  'chest',
  'biceps',
  'triceps',
  'forearm',
  'hands',
  'upper-back',
  'abs',
  'obliques',
  'lower-back',
  'gluteal',
  'adductors',
  'quadriceps',
  'hamstring',
  'knees',
  'tibialis',
  'calves',
  'ankles',
  'feet',
];

// Index 0 = base body, Index 1 = 协同肌群 (#F291B2), Index 2 = 主导肌群 (#E5484D), Index 3 = hair, Index 4 = head
const MUSCLE_COLORS = [
  '#EAE2E6',
  '#F291B2',
  '#E5484D',
  '#B8CFE2',
  '#F4EAEF',
];

export const TargetMuscleMap: React.FC<TargetMuscleMapProps> = ({
  targetMuscle,
  category,
  exerciseName = '',
  gender = 'female',
}) => {
  const [hoveredSlug, setHoveredSlug] = useState<Slug | null>(null);
  const [clickedSlug, setClickedSlug] = useState<Slug | null>(null);

  const { bodyData, primarySet, secondarySet } = useMemo(() => {
    const primary = new Set<Slug>();
    const secondary = new Set<Slug>();
    const combinedText = `${targetMuscle || ''} ${exerciseName || ''}`;

    for (const rule of KEYWORD_TO_MUSCLES) {
      if (rule.pattern.test(combinedText)) {
        rule.muscles.forEach((m) => {
          if (rule.primary) primary.add(m);
          else secondary.add(m);
        });
      }
    }

    if (primary.size === 0 && secondary.size === 0) {
      (CATEGORY_FALLBACK[category] || ['abs']).forEach((m, i) => {
        if (i === 0) primary.add(m);
        else secondary.add(m);
      });
    }

    const parts: ExtendedBodyPart[] = ALL_BODY_SLUGS.map((slug) => ({
      slug,
      intensity: primary.has(slug) ? 3 : secondary.has(slug) ? 2 : 1,
    }));

    parts.push({ slug: 'hair', intensity: 4 }, { slug: 'head', intensity: 5 });

    return {
      bodyData: parts,
      primarySet: primary,
      secondarySet: secondary,
    };
  }, [targetMuscle, category, exerciseName]);

  const activeSlug = hoveredSlug ?? clickedSlug;
  const activePartLabel = activeSlug ? SLUG_LABELS[activeSlug] : undefined;
  const activeRoleLabel = activeSlug
    ? primarySet.has(activeSlug)
      ? '主导'
      : secondarySet.has(activeSlug)
      ? '协同'
      : undefined
    : undefined;

  const handleSvgMouseOver = (e: React.MouseEvent<HTMLDivElement>) => {
    const id = (e.target as HTMLElement | SVGElement | null)?.id as Slug | undefined;
    if (id && SLUG_LABELS[id]) {
      setHoveredSlug(id);
    } else if (id === 'hair' || id === 'head') {
      setHoveredSlug(null);
    }
  };

  const handleBodyPartClick = (part: ExtendedBodyPart) => {
    const slug = part.slug;
    if (slug && SLUG_LABELS[slug]) {
      setClickedSlug((prev) => (prev === slug ? null : slug));
    }
  };

  return (
    <div
      onMouseLeave={() => setHoveredSlug(null)}
      className="p-3 rounded-2xl bg-[#FCFBFC]/90 border-[0.5px] border-[#DFCFD7] select-none"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-serif text-xs font-bold text-[#211C1E]">发力部位图</span>
        <div className="flex items-center gap-3 text-xs text-[#655860]">
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#E5484D]" />主导
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#F291B2]" />协同
          </span>
        </div>
      </div>

      <div
        onMouseOver={handleSvgMouseOver}
        onMouseLeave={() => setHoveredSlug(null)}
        className="grid grid-cols-2 gap-2 items-center justify-items-center py-1"
      >
        <div className="flex flex-col items-center">
          <Body
            data={bodyData}
            gender={gender}
            side="front"
            scale={0.48}
            colors={MUSCLE_COLORS}
            border="#A6929C"
            onBodyPartClick={(part) => {
              handleBodyPartClick(part);
            }}
          />
          <span className="text-xs text-[#655860] mt-0.5">正面</span>
        </div>

        <div className="flex flex-col items-center">
          <Body
            data={bodyData}
            gender={gender}
            side="back"
            scale={0.48}
            colors={MUSCLE_COLORS}
            border="#A6929C"
            onBodyPartClick={(part) => {
              handleBodyPartClick(part);
            }}
          />
          <span className="text-xs text-[#655860] mt-0.5">背面</span>
        </div>
      </div>

      <div className="mt-2 pt-2 border-t-[0.5px] border-[#E7DAE0] flex items-center justify-between gap-2 min-h-[24px]">
        <span className="text-xs font-medium text-[#655860] shrink-0">
          {activePartLabel ? (
            <>
              <span className="text-[#211C1E] font-bold">{activePartLabel}</span>
              {activeRoleLabel ? ` (${activeRoleLabel})` : ''}
            </>
          ) : (
            '目标肌群'
          )}
        </span>
        <span className="text-xs font-medium text-right text-[#AB1E56]">
          {targetMuscle || '全身主肌群'}
        </span>
      </div>
    </div>
  );
};
