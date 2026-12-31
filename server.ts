import fs from 'fs';
import express from 'express';
import http from 'http';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '10mb' }));

// Lazy initialization of GoogleGenAI client
let aiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error('GEMINI_API_KEY is not configured in environment.');
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    geminiAvailable: Boolean(process.env.GEMINI_API_KEY),
  });
});

// Open-source GIF Exercise Library (oss.exercisedb.dev + Chinese Localization)
interface ExerciseDbRawItem {
  exerciseId: string;
  name: string;
  gifUrl: string;
  bodyParts?: string[];
  equipments?: string[];
  targetMuscles?: string[];
  secondaryMuscles?: string[];
  instructions?: string[];
}

interface MappedOpenExercise {
  id: string;
  name: string;
  category: string;
  targetMuscle: string;
  equipment: string;
  coverImage: string;
  videoUrl?: string;
  cues: string[];
  mindMuscleCues?: string[];
  defaultSets: number;
  defaultReps: string;
  restSeconds: number;
}

interface WorkoutFreeVideoEntry {
  id: string;
  slug: string;
  name: string;
  primaryMuscle: string;
  secondaryMuscles?: string[];
  equipment?: string[];
  cues?: string[];
  video?: {
    path?: string;
  };
}

interface CachedVideoExercise {
  slug: string;
  name: string;
  normalizedName: string;
  tokens: string[];
  primaryMuscle: string;
  secondaryMuscles: string[];
  equipment: string[];
  cues: string[];
  videoUrl: string;
}

const MUSCLE_ZH_MAP: Record<string, string> = {
  abdominals: '腹肌',
  abs: '腹肌',
  abductors: '髋外展肌',
  adductors: '大腿内收肌',
  biceps: '肱二头肌',
  calves: '小腿肌群',
  'cardiovascular system': '心肺系统',
  chest: '胸肌',
  pectorals: '胸大肌',
  delts: '三角肌',
  deltoids: '三角肌',
  'anterior deltoids': '三角肌前束',
  'lateral deltoids': '三角肌中束',
  'posterior deltoids': '三角肌后束',
  'erector spinae': '竖脊肌',
  forearms: '前臂肌群',
  glutes: '臀大肌',
  hamstrings: '腘绳肌',
  'hip flexors': '髂腰肌',
  lats: '背阔肌',
  'latissimus dorsi': '背阔肌',
  'levator scapulae': '肩胛提肌',
  'lower back': '下背部',
  'middle back': '中背部',
  neck: '颈部肌群',
  obliques: '腹斜肌',
  quads: '股四头肌',
  quadriceps: '股四头肌',
  rhomboids: '菱形肌',
  'rotator cuff': '肩袖肌群',
  'serratus anterior': '前锯肌',
  shoulders: '肩部肌群',
  'spine': '脊柱稳定肌',
  traps: '斜方肌',
  trapezius: '斜方肌',
  triceps: '肱三头肌',
  'upper back': '上背部',
  upperback: '上背部',
  lowerback: '下背部',
  hipflexors: '髂腰肌',
  forearm: '前臂肌群',
  itband: '髂胫束',
  plantar: '足底筋膜',
  palmar: '手掌筋膜',
  core: '核心肌群',
  wrists: '腕部',
};

const EQUIPMENT_ZH_MAP: Record<string, string> = {
  bodyweight: '自重',
  dumbbell: '哑铃',
  barbell: '杠铃',
  cable: '绳索',
  'leverage machine': '固定器械',
  machine: '固定器械',
  'smith machine': '史密斯机',
  kettlebell: '壶铃',
  'resistance band': '弹力带',
  'EZ bar': '曲杆杠铃',
  'ez bar': '曲杆杠铃',
  ezbar: '曲杆杠铃',
  'stability ball': '瑜伽球',
  ball: '瑜伽球',
  'medicine ball': '药球',
  assisted: '辅助器械',
  'ab wheel': '健腹轮',
  roller: '泡沫轴',
  rope: '战绳/绳索',
  weighted: '负重',
  'olympic barbell': '奥杆杠铃',
  'trap bar': '六角杠铃',
  hammer: '悍马机',
  'sled machine': '雪橇机',
  'stepmill machine': '爬楼机',
  'elliptical machine': '椭圆机',
  'stationary bike': '动感单车',
  'ski ergometer': '滑雪机',
  'upper body ergometer': '手摇机',
  'bosu ball': '波速球',
  'suspension trainer': 'TRX悬挂带',
  tire: '轮胎',
  towel: '毛巾',
  'tennis ball': '网球',
  bench: '训练凳',
  dipbars: '双杠',
  pullupbar: '单杠',
  plate: '杠铃片',
  lacrosse: '筋膜球',
};

const EQUIPMENT_EN_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(EQUIPMENT_ZH_MAP).map(([en, zh]) => [zh, en])
);

const CATEGORY_TO_BODYPARTS: Record<string, string> = {
  BACK: 'back',
  CHEST: 'chest',
  SHOULDERS: 'shoulders',
  ARMS: 'upper arms,lower arms',
  LEGS_GLUTES: 'upper legs,lower legs',
  CORE: 'waist',
  CARDIO: 'cardio',
};

const ZH_SEARCH_TERMS: Record<string, string> = {
  '深蹲': 'squat',
  '硬拉': 'deadlift',
  '卧推': 'bench press',
  '推胸': 'chest press',
  '引体': 'pull-up',
  '划船': 'row',
  '下拉': 'pulldown',
  '推举': 'shoulder press',
  '侧平举': 'lateral raise',
  '飞鸟': 'fly',
  '弯举': 'curl',
  '臂屈伸': 'dip',
  '三头': 'triceps',
  '二头': 'biceps',
  '卷腹': 'crunch',
  '平板': 'plank',
  '臀桥': 'hip thrust',
  '臀推': 'hip thrust',
  '箭步蹲': 'lunge',
  '拉伸': 'stretch',
  '泡沫轴': 'roller',
  '健腹轮': 'wheel',
  '哑铃': 'dumbbell',
  '杠铃': 'barbell',
  '壶铃': 'kettlebell',
  '弹力带': 'band',
  '绳索': 'cable',
  '史密斯': 'smith',
  '胸': 'chest',
  '背': 'back',
  '肩': 'shoulder',
  '臂': 'arm',
  '腿': 'leg',
  '臀': 'glute',
  '腹': 'abs',
  '核心': 'core',
  '波比': 'burpee',
  '开合跳': 'jumping jack',
};

function mapBodyPartsToCategory(raw: ExerciseDbRawItem): string {
  const nameLower = raw.name.toLowerCase();
  if (
    nameLower.includes('stretch') ||
    nameLower.includes('yoga') ||
    nameLower.includes('pose') ||
    nameLower.includes('mobilization') ||
    nameLower.includes('foam rolling') ||
    nameLower.includes('lacrosse ball') ||
    nameLower.includes('prying') ||
    nameLower.includes('cradle walk') ||
    nameLower.includes('tiger tail')
  ) {
    return 'PILATES_STRETCH';
  }
  const bp = (raw.bodyParts?.[0] || '').toLowerCase();
  if (bp === 'back' || bp === 'lats' || bp === 'upperback' || bp === 'traps' || bp === 'lowerback') {
    return 'BACK';
  }
  if (bp === 'chest') return 'CHEST';
  if (bp === 'shoulders' || bp === 'neck') return 'SHOULDERS';
  if (bp === 'upper arms' || bp === 'lower arms' || bp === 'biceps' || bp === 'triceps' || bp === 'forearm') {
    return 'ARMS';
  }
  if (
    bp === 'upper legs' ||
    bp === 'lower legs' ||
    bp === 'quads' ||
    bp === 'hamstrings' ||
    bp === 'glutes' ||
    bp === 'calves' ||
    bp === 'adductors' ||
    bp === 'abductors' ||
    bp === 'hipflexors'
  ) {
    return 'LEGS_GLUTES';
  }
  if (bp === 'waist' || bp === 'abs' || bp === 'obliques') return 'CORE';
  if (bp === 'cardio') return 'CARDIO';
  return 'CORE';
}

function translateNameFallback(enName: string): string {
  const wordMap: Record<string, string> = {
    barbell: '杠铃',
    dumbbell: '哑铃',
    cable: '绳索',
    kettlebell: '壶铃',
    band: '弹力带',
    smith: '史密斯机',
    machine: '器械',
    lever: '杠杆器械',
    assisted: '辅助',
    weighted: '负重',
    bodyweight: '自重',
    seated: '坐姿',
    standing: '站姿',
    lying: '仰卧',
    incline: '上斜',
    decline: '下斜',
    kneeling: '跪姿',
    'single arm': '单臂',
    'one arm': '单臂',
    'single leg': '单腿',
    alternating: '交替',
    reverse: '反向',
    wide: '宽距',
    close: '窄距',
    grip: '握距',
    'bench press': '卧推',
    'chest press': '推胸',
    'shoulder press': '推肩',
    press: '推举',
    squat: '深蹲',
    deadlift: '硬拉',
    lunge: '箭步蹲',
    row: '划船',
    pulldown: '下拉',
    'pull-up': '引体向上',
    pullup: '引体向上',
    'chin-up': '反手引体',
    curl: '弯举',
    extension: '伸展/臂屈伸',
    raise: '平举/上举',
    'lateral raise': '侧平举',
    fly: '飞鸟',
    crunch: '卷腹',
    plank: '平板支撑',
    dip: '臂屈伸',
    dips: '臂屈伸',
    'hip thrust': '臀推',
    bridge: '臀桥',
    stretch: '拉伸',
    rollout: '前推',
    pushdown: '下压',
    'push-up': '俯卧撑',
    pushup: '俯卧撑',
    shrug: '耸肩',
    kickback: '后踢/后伸',
    twist: '转体',
    rotation: '旋转',
  };

  let text = enName.toLowerCase();
  const entries = Object.entries(wordMap).sort((a, b) => b[0].length - a[0].length);
  for (const [en, zh] of entries) {
    text = text.replace(new RegExp(`\\b${en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'gi'), zh);
  }
  return text.replace(/\s+/g, ' ').trim();
}

const zhTranslationCache = new Map<string, { name: string; cues: string[]; mindMuscleCues?: string[] }>();
const rawExerciseDetailCache = new Map<string, ExerciseDbRawItem>();
const searchTermCache = new Map<string, string>();
let videoDatasetCache: { fetchedAt: number; items: CachedVideoExercise[] } | null = null;

function normalizeExerciseKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/pull-?down/g, 'pulldown')
    .replace(/pull-?up/g, 'pullup')
    .replace(/chin-?up/g, 'chinup')
    .replace(/push-?up/g, 'pushup')
    .replace(/skull-?crusher/g, 'skullcrusher')
    .replace(/t-?bar/g, 'tbar')
    .replace(/ez-?bar/g, 'ezbar')
    .replace(/hip-?thrust/g, 'hipthrust')
    .replace(/leg-?raise/g, 'legraise')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

async function getVideoDataset(): Promise<CachedVideoExercise[]> {
  const now = Date.now();
  if (videoDatasetCache && now - videoDatasetCache.fetchedAt < 3600_000) {
    return videoDatasetCache.items;
  }
  try {
    const resp = await fetch('https://raw.githubusercontent.com/namnq/workout-free-videos/main/data/exercises.json');
    if (!resp.ok) return videoDatasetCache?.items || [];
    const raw = (await resp.json()) as WorkoutFreeVideoEntry[];
    const items: CachedVideoExercise[] = raw
      .filter((entry) => entry.video?.path)
      .map((entry) => {
        const normalizedName = normalizeExerciseKey(entry.name);
        return {
          slug: entry.slug,
          name: entry.name,
          normalizedName,
          tokens: normalizedName.split(' ').filter((t) => t.length > 1),
          primaryMuscle: entry.primaryMuscle,
          secondaryMuscles: entry.secondaryMuscles || [],
          equipment: entry.equipment || [],
          cues: entry.cues || [],
          videoUrl: `https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@main/${entry.video!.path}`,
        };
      });
    videoDatasetCache = { fetchedAt: now, items };
    return items;
  } catch {
    return videoDatasetCache?.items || [];
  }
}

const CANONICAL_VIDEO_SLUG_OVERRIDES: Array<{ pattern: RegExp; slug: string }> = [
  { pattern: /barbell bench press/i, slug: 'incline-bench-press' },
  { pattern: /dumbbell bench press/i, slug: 'dumbbell-bench-press' },
  { pattern: /incline.*bench press/i, slug: 'incline-bench-press' },
  { pattern: /chest dip/i, slug: 'chest-dip' },
  { pattern: /triceps? dip/i, slug: 'weighted-tricep-dips' },
  { pattern: /(overhead|military|shoulder).*barbell.*press|barbell.*(overhead|military|shoulder).*press/i, slug: 'military-press' },
  { pattern: /dumbbell.*lateral raise/i, slug: 'dumbbell-lateral-raise' },
  { pattern: /rear delt.*fly|reverse.*fly/i, slug: 'bent-over-low-pulley-rear-delt-fly' },
  { pattern: /close[- ]grip.*bench press/i, slug: 'close-grip-bench-press' },
  { pattern: /skullcrusher|lying.*triceps extension/i, slug: 'ez-bar-skullcrusher' },
  { pattern: /(standing )?barbell curl/i, slug: 'standing-barbell-curl' },
  { pattern: /incline dumbbell curl/i, slug: 'incline-dumbbell-curl' },
  { pattern: /hammer.*curl/i, slug: 'dumbbell-hammer-preacher-curl' },
  { pattern: /seated.*cable row/i, slug: 'seated-cable-row' },
  { pattern: /t[- ]bar row/i, slug: 'machine-t-bar-row' },
  { pattern: /bent[- ]over.*row/i, slug: 'bent-over-row' },
  { pattern: /lat pulldown|wide.*pulldown/i, slug: 'lat-pull-down' },
  { pattern: /wide[- ]grip pull-?up/i, slug: 'wide-grip-pull-up' },
  { pattern: /straight[- ]arm.*pulldown/i, slug: 'straight-arm-lat-pull-down' },
  { pattern: /barbell.*squat|back squat/i, slug: 'barbell-back-squat' },
  { pattern: /hack squat/i, slug: 'machine-hack-squat' },
  { pattern: /leg press/i, slug: 'leg-press' },
  { pattern: /stiff[- ]leg.*deadlift|romanian deadlift/i, slug: 'stiff-leg-deadlift' },
  { pattern: /seated leg curl/i, slug: 'seated-leg-curl' },
  { pattern: /nordic.*curl/i, slug: 'nordic-hamstring-curl' },
  { pattern: /hip thrust/i, slug: 'barbell-hip-thrust' },
  { pattern: /hyperextension|back extension/i, slug: 'hyperextension' },
  { pattern: /good morning/i, slug: 'good-mornings' },
  { pattern: /standing.*calf raise/i, slug: 'standing-machine-calf-raise' },
  { pattern: /seated.*calf raise/i, slug: 'seated-calf-raise' },
  { pattern: /hip adduction/i, slug: 'hip-adduction-machine' },
  { pattern: /hip abduction/i, slug: 'cable-hip-abduction' },
  { pattern: /hanging.*leg raise|lying.*leg raise/i, slug: 'lying-floor-leg-raise' },
  { pattern: /superman/i, slug: 'superman' },
];

function findMatchingVideoUrl(enName: string, dataset: CachedVideoExercise[]): string | undefined {
  if (!enName || dataset.length === 0) return undefined;
  const norm = normalizeExerciseKey(enName);

  for (const item of dataset) {
    if (item.normalizedName === norm) return item.videoUrl;
  }

  for (const rule of CANONICAL_VIDEO_SLUG_OVERRIDES) {
    if (rule.pattern.test(enName)) {
      const hit = dataset.find((d) => d.slug === rule.slug);
      if (hit) return hit.videoUrl;
    }
  }

  const queryTokens = new Set(norm.split(' ').filter((t) => t.length > 2));
  if (queryTokens.size < 2) return undefined;

  let bestScore = 0;
  let bestUrl: string | undefined;
  for (const item of dataset) {
    if (item.tokens.length < 2) continue;
    let overlap = 0;
    for (const tk of item.tokens) {
      if (queryTokens.has(tk)) overlap++;
    }
    const score = overlap / Math.max(queryTokens.size, item.tokens.length);
    if (score >= 0.72 && score > bestScore) {
      bestScore = score;
      bestUrl = item.videoUrl;
    }
  }
  return bestUrl;
}

async function translateQueryToEnglish(zhQuery: string): Promise<string> {
  const lower = zhQuery.trim().toLowerCase();
  if (!/[\u4e00-\u9fa5]/.test(lower)) return lower;
  if (searchTermCache.has(lower)) return searchTermCache.get(lower)!;

  for (const [zh, en] of Object.entries(ZH_SEARCH_TERMS)) {
    if (lower.includes(zh)) {
      searchTermCache.set(lower, en);
      return en;
    }
  }

  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = getGeminiClient();
      const resp = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: `Translate this Chinese fitness exercise search query to 1-2 short English search words (lowercase, no punctuation): "${zhQuery}"`,
        config: { temperature: 0 },
      });
      const en = (resp.text || '').trim().toLowerCase().replace(/[^a-z0-9\s-]/g, '');
      if (en) {
        searchTermCache.set(lower, en);
        return en;
      }
    } catch {
      // Fallback below
    }
  }

  return lower;
}

async function batchTranslateToChinese(items: ExerciseDbRawItem[]): Promise<void> {
  const missing = items.filter((item) => !zhTranslationCache.has(item.exerciseId));
  if (missing.length === 0) return;

  if (process.env.GEMINI_API_KEY) {
    try {
      const ai = getGeminiClient();
      const payload = missing.map((item) => ({
        id: item.exerciseId,
        name: item.name,
        steps: (item.instructions || []).slice(0, 4).map((s) => s.replace(/^Step:\d+\s*/i, '')),
      }));

      const prompt = `将以下健身动作列表全部翻译为自然、专业、简洁的中文健身术语，并给出详细的动作要领与生动的外部发力感觉提示（mindMuscleCues）。
要求：
1. 返回严格的 JSON 数组，每项包含 {"id": string, "name": string, "cues": string[], "mindMuscleCues": string[]}。
2. "name" 使用国内健身房常用中文动作名称，不要保留英文。
3. "cues" 为详细分步骤动作要领（3-4条，含呼吸与稳定）。
4. "mindMuscleCues" 为1-2条形象的外部提示语（如硬拉不要说“夹紧背”，而说“像把杠铃杆掰开一样外旋大臂、用脚把地板蹬穿”）。
输入数据：
${JSON.stringify(payload)}`;

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      });

      const rawText = (response.text || '[]').trim();
      const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const translatedList = JSON.parse(cleanJson) as Array<{
        id: string;
        name: string;
        cues: string[];
        mindMuscleCues?: string[];
      }>;

      if (Array.isArray(translatedList)) {
        for (const t of translatedList) {
          if (t && t.id && t.name) {
            zhTranslationCache.set(t.id, {
              name: t.name.trim(),
              cues:
                Array.isArray(t.cues) && t.cues.length > 0
                  ? t.cues.map((c) => String(c).trim()).filter(Boolean)
                  : ['保持核心收紧，控制动作全程节奏。'],
              mindMuscleCues: Array.isArray(t.mindMuscleCues)
                ? t.mindMuscleCues.map((c) => String(c).trim()).filter(Boolean)
                : undefined,
            });
          }
        }
      }
    } catch (err) {
      console.warn('Batch translation fallback triggered:', err);
    }
  }

  // Ensure every item has an entry even if Gemini skipped or failed
  for (const item of missing) {
    if (!zhTranslationCache.has(item.exerciseId)) {
      zhTranslationCache.set(item.exerciseId, {
        name: translateNameFallback(item.name),
        cues: ['保持核心稳定，呼气发力、吸气控制还原。', '动作全程避免借力代偿，感受目标肌群收缩。'],
      });
    }
  }
}

function mapRawToChineseExercise(
  raw: ExerciseDbRawItem,
  videoDataset: CachedVideoExercise[] = [],
  explicitVideoUrl?: string
): MappedOpenExercise {
  const translated = zhTranslationCache.get(raw.exerciseId);
  const category = mapBodyPartsToCategory(raw);
  const musclesRaw = [...(raw.targetMuscles || []), ...(raw.secondaryMuscles || [])];
  const targetMuscle =
    Array.from(
      new Set(
        musclesRaw
          .slice(0, 3)
          .map((m) => MUSCLE_ZH_MAP[m.toLowerCase()] || '综合肌群')
      )
    ).join('、') || '全身肌群';

  const eqRaw = (raw.equipments?.[0] || 'bodyweight').toLowerCase();
  const equipment = EQUIPMENT_ZH_MAP[eqRaw] || EQUIPMENT_ZH_MAP[raw.equipments?.[0] || ''] || '常规器械';
  const videoUrl = explicitVideoUrl || findMatchingVideoUrl(raw.name, videoDataset);

  return {
    id: raw.exerciseId.startsWith('vid_') ? raw.exerciseId : `gif_${raw.exerciseId}`,
    name: translated?.name || translateNameFallback(raw.name),
    category,
    targetMuscle,
    equipment,
    coverImage: raw.gifUrl,
    videoUrl,
    cues: translated?.cues || ['保持核心稳定，控制动作节奏完成。'],
    mindMuscleCues: translated?.mindMuscleCues,
    defaultSets: 3,
    defaultReps: category === 'PILATES_STRETCH' ? '30-45秒' : '8-12次',
    restSeconds: category === 'PILATES_STRETCH' ? 30 : 60,
  };
}

const OPEN_EXERCISES_CACHE_TTL_MS = 15 * 60 * 1000;
const SEARCH_LIST_CACHE_TTL_MS = 20 * 60 * 1000;
const openExercisesResponseCache = new Map<string, { expiresAt: number; payload: any }>();
const searchListCache = new Map<
  string,
  { expiresAt: number; data: Array<{ exerciseId: string; name: string; gifUrl: string }> }
>();
let upstreamRateLimitUntil = 0;

function recordUpstreamRateLimit(resp: Response) {
  const retryAfterHeader = resp.headers.get('retry-after');
  let waitSeconds = 45;
  if (retryAfterHeader) {
    const parsed = parseInt(retryAfterHeader, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      waitSeconds = Math.min(180, Math.max(15, parsed));
    }
  }
  upstreamRateLimitUntil = Math.max(upstreamRateLimitUntil, Date.now() + waitSeconds * 1000);
}

function getFallbackRawItems(
  videoDataset: CachedVideoExercise[],
  explicitVideoById: Map<string, string>,
  category: string,
  equipmentZh: string,
  q: string,
  effectiveQuery: string
): ExerciseDbRawItem[] {
  const qLower = q.toLowerCase();
  const qEnLower = effectiveQuery.toLowerCase();
  const seenIds = new Set<string>();
  const pool: ExerciseDbRawItem[] = [];

  for (const cached of rawExerciseDetailCache.values()) {
    if (!seenIds.has(cached.exerciseId)) {
      seenIds.add(cached.exerciseId);
      pool.push(cached);
    }
  }

  for (const v of videoDataset) {
    const id = `vid_${v.slug}`;
    if (!seenIds.has(id)) {
      seenIds.add(id);
      explicitVideoById.set(id, v.videoUrl);
      pool.push({
        exerciseId: id,
        name: v.name,
        gifUrl: '',
        bodyParts: [v.primaryMuscle],
        equipments: v.equipment,
        targetMuscles: [v.primaryMuscle],
        secondaryMuscles: v.secondaryMuscles,
        instructions: v.cues,
      });
    }
  }

  return pool.filter((item) => {
    if (category !== 'ALL' && mapBodyPartsToCategory(item) !== category) {
      return false;
    }
    if (equipmentZh !== 'ALL') {
      const itemEqZhs = (item.equipments || []).map(
        (e) => EQUIPMENT_ZH_MAP[e.toLowerCase()] || e
      );
      if (!itemEqZhs.includes(equipmentZh)) return false;
    }
    if (qLower) {
      const zh = zhTranslationCache.get(item.exerciseId);
      const targetText = `${zh?.name || ''} ${item.name}`.toLowerCase();
      return (
        targetText.includes(qLower) ||
        Boolean(qEnLower && item.name.toLowerCase().includes(qEnLower))
      );
    }
    return true;
  });
}

let bundledOpenExercises: MappedOpenExercise[] | null = null;
function getBundledOpenExercises(): MappedOpenExercise[] {
  if (bundledOpenExercises) return bundledOpenExercises;
  try {
    const filePath = path.resolve(process.cwd(), 'src', 'data', 'openExercisesBundle.json');
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      if (Array.isArray(parsed)) {
        bundledOpenExercises = parsed as MappedOpenExercise[];
        return bundledOpenExercises;
      }
    }
  } catch (err) {
    console.warn('Could not load openExercisesBundle.json:', err);
  }
  return [];
}

app.get('/api/open-exercises', async (req, res) => {
  const equipmentOptions = [
    '自重',
    '哑铃',
    '杠铃',
    '绳索',
    '固定器械',
    '史密斯机',
    '壶铃',
    '弹力带',
    '曲杆杠铃',
    '瑜伽球',
    '泡沫轴',
    '健腹轮',
    '辅助器械',
  ];

  try {
    const q = String(req.query.q || '').trim();
    const category = String(req.query.category || 'ALL').toUpperCase();
    const equipmentZh = String(req.query.equipment || 'ALL');
    const onlyVideo = String(req.query.onlyVideo || '0') === '1';
    const after = String(req.query.after || '').trim();
    const limit = Math.min(300, Math.max(1, parseInt(String(req.query.limit || '100'), 10) || 100));

    const bundle = getBundledOpenExercises();
    if (bundle.length > 0) {
      const qLower = q.toLowerCase();
      const filtered = bundle.filter((ex) => {
        if (category !== 'ALL' && ex.category !== category) return false;
        if (equipmentZh !== 'ALL' && ex.equipment !== equipmentZh) return false;
        if (onlyVideo && !ex.videoUrl) return false;
        if (qLower) {
          const hay = `${ex.name} ${ex.targetMuscle} ${ex.equipment}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      });
      const offsetNum = parseInt(after || '0', 10) || 0;
      const items = filtered.slice(offsetNum, offsetNum + limit);
      const hasNextPage = offsetNum + limit < filtered.length;
      res.json({
        total: filtered.length,
        hasNextPage,
        nextCursor: hasNextPage ? String(offsetNum + limit) : null,
        equipmentOptions,
        items,
      });
      return;
    }

    const cacheKey = `${q.toLowerCase()}|${category}|${equipmentZh}|${onlyVideo ? 1 : 0}|${after}|${limit}`;
    const cachedResp = openExercisesResponseCache.get(cacheKey);
    if (cachedResp && cachedResp.expiresAt > Date.now()) {
      res.json(cachedResp.payload);
      return;
    }

    const videoDataset = await getVideoDataset();

    let rawItems: ExerciseDbRawItem[] = [];
    const explicitVideoById = new Map<string, string>();
    let total = 0;
    let nextCursor: string | null = null;
    let hasNextPage = false;
    let rateLimited = false;

    const effectiveQuery = q ? await translateQueryToEnglish(q) : category === 'PILATES_STRETCH' ? 'stretch' : '';

    if (onlyVideo) {
      const videoAsRaw: ExerciseDbRawItem[] = videoDataset.map((v) => {
        const id = `vid_${v.slug}`;
        explicitVideoById.set(id, v.videoUrl);
        return {
          exerciseId: id,
          name: v.name,
          gifUrl: '',
          bodyParts: [v.primaryMuscle],
          equipments: v.equipment,
          targetMuscles: [v.primaryMuscle],
          secondaryMuscles: v.secondaryMuscles,
          instructions: v.cues,
        };
      });

      const filteredVideos = videoAsRaw.filter((item) => {
        if (category !== 'ALL' && mapBodyPartsToCategory(item) !== category) {
          return false;
        }
        if (equipmentZh !== 'ALL') {
          const itemEqZhs = (item.equipments || []).map(
            (e) => EQUIPMENT_ZH_MAP[e.toLowerCase()] || e
          );
          if (!itemEqZhs.includes(equipmentZh)) return false;
        }
        return true;
      });

      await batchTranslateToChinese(filteredVideos);

      const qLower = q.toLowerCase();
      const qEnLower = effectiveQuery.toLowerCase();
      const matchedVideos = filteredVideos.filter((item) => {
        if (!qLower) return true;
        const zh = zhTranslationCache.get(item.exerciseId);
        const targetText = `${zh?.name || ''} ${item.name}`.toLowerCase();
        return targetText.includes(qLower) || (qEnLower && item.name.toLowerCase().includes(qEnLower));
      });

      const offsetNum = parseInt(after || '0', 10) || 0;
      rawItems = matchedVideos.slice(offsetNum, offsetNum + limit);
      total = matchedVideos.length;
      hasNextPage = offsetNum + limit < matchedVideos.length;
      nextCursor = hasNextPage ? String(offsetNum + limit) : null;
    } else if (effectiveQuery) {
      const searchKey = effectiveQuery.toLowerCase();
      let matched: Array<{ exerciseId: string; name: string; gifUrl: string }> | null = null;
      const cachedSearch = searchListCache.get(searchKey);

      if (cachedSearch && cachedSearch.expiresAt > Date.now()) {
        matched = cachedSearch.data;
      } else if (Date.now() < upstreamRateLimitUntil) {
        rateLimited = true;
      } else {
        try {
          const searchResp = await fetch(
            `https://oss.exercisedb.dev/api/v1/exercises/search?search=${encodeURIComponent(effectiveQuery)}`
          );
          if (searchResp.status === 429) {
            recordUpstreamRateLimit(searchResp);
            rateLimited = true;
          } else if (searchResp.ok) {
            const searchJson = (await searchResp.json()) as {
              data?: Array<{ exerciseId: string; name: string; gifUrl: string }>;
            };
            matched = searchJson.data || [];
            searchListCache.set(searchKey, {
              expiresAt: Date.now() + SEARCH_LIST_CACHE_TTL_MS,
              data: matched,
            });
          } else {
            rateLimited = true;
          }
        } catch {
          rateLimited = true;
        }
      }

      if (matched) {
        const offsetNum = parseInt(after || '0', 10) || 0;
        const slice = matched.slice(offsetNum, offsetNum + limit);

        // Hydrate details gently (bounded concurrency of 3) and stop immediately on 429
        const detailed: ExerciseDbRawItem[] = [];
        for (let i = 0; i < slice.length; i += 3) {
          const batch = slice.slice(i, i + 3);
          const resolved = await Promise.all(
            batch.map(async (m) => {
              if (rawExerciseDetailCache.has(m.exerciseId)) {
                return rawExerciseDetailCache.get(m.exerciseId)!;
              }
              if (Date.now() < upstreamRateLimitUntil) {
                return {
                  exerciseId: m.exerciseId,
                  name: m.name,
                  gifUrl: m.gifUrl,
                } as ExerciseDbRawItem;
              }
              try {
                const detailResp = await fetch(
                  `https://oss.exercisedb.dev/api/v1/exercises/${encodeURIComponent(m.exerciseId)}`
                );
                if (detailResp.status === 429) {
                  recordUpstreamRateLimit(detailResp);
                  rateLimited = true;
                } else if (detailResp.ok) {
                  const detailJson = (await detailResp.json()) as { data?: ExerciseDbRawItem };
                  if (detailJson.data) {
                    rawExerciseDetailCache.set(m.exerciseId, detailJson.data);
                    return detailJson.data;
                  }
                }
              } catch {
                // Fallback to minimal item
              }
              return {
                exerciseId: m.exerciseId,
                name: m.name,
                gifUrl: m.gifUrl,
              } as ExerciseDbRawItem;
            })
          );
          detailed.push(...resolved);
        }

        rawItems = detailed.filter((item) => {
          if (category !== 'ALL' && category !== 'PILATES_STRETCH') {
            if (mapBodyPartsToCategory(item) !== category) return false;
          }
          if (equipmentZh !== 'ALL') {
            const enEq = EQUIPMENT_EN_MAP[equipmentZh];
            if (enEq && !(item.equipments || []).some((e) => e.toLowerCase() === enEq.toLowerCase())) {
              return false;
            }
          }
          return true;
        });

        total = matched.length;
        hasNextPage = offsetNum + limit < matched.length;
        nextCursor = hasNextPage ? String(offsetNum + limit) : null;
      } else {
        const fallback = getFallbackRawItems(
          videoDataset,
          explicitVideoById,
          category,
          equipmentZh,
          q,
          effectiveQuery
        );
        const offsetNum = parseInt(after || '0', 10) || 0;
        rawItems = fallback.slice(offsetNum, offsetNum + limit);
        total = fallback.length;
        hasNextPage = offsetNum + limit < fallback.length;
        nextCursor = hasNextPage ? String(offsetNum + limit) : null;
      }
    } else {
      let fetchedList = false;
      if (Date.now() < upstreamRateLimitUntil) {
        rateLimited = true;
      } else {
        const params = new URLSearchParams({ limit: String(limit) });
        if (after) params.set('after', after);
        if (category !== 'ALL' && CATEGORY_TO_BODYPARTS[category]) {
          params.set('bodyParts', CATEGORY_TO_BODYPARTS[category]);
        }
        if (equipmentZh !== 'ALL' && EQUIPMENT_EN_MAP[equipmentZh]) {
          params.set('equipments', EQUIPMENT_EN_MAP[equipmentZh]);
        }

        try {
          const listResp = await fetch(
            `https://oss.exercisedb.dev/api/v1/exercises?${params.toString()}`
          );
          if (listResp.status === 429) {
            recordUpstreamRateLimit(listResp);
            rateLimited = true;
          } else if (listResp.ok) {
            const listJson = (await listResp.json()) as {
              meta?: { total?: number; hasNextPage?: boolean; nextCursor?: string };
              data?: ExerciseDbRawItem[];
            };

            rawItems = listJson.data || [];
            rawItems.forEach((item) => rawExerciseDetailCache.set(item.exerciseId, item));
            total = listJson.meta?.total || rawItems.length;
            hasNextPage = Boolean(listJson.meta?.hasNextPage);
            nextCursor = listJson.meta?.nextCursor || null;
            fetchedList = true;
          } else {
            rateLimited = true;
          }
        } catch {
          rateLimited = true;
        }
      }

      if (!fetchedList) {
        const fallback = getFallbackRawItems(
          videoDataset,
          explicitVideoById,
          category,
          equipmentZh,
          q,
          effectiveQuery
        );
        const offsetNum = parseInt(after || '0', 10) || 0;
        rawItems = fallback.slice(offsetNum, offsetNum + limit);
        total = fallback.length;
        hasNextPage = offsetNum + limit < fallback.length;
        nextCursor = hasNextPage ? String(offsetNum + limit) : null;
      }
    }

    await batchTranslateToChinese(rawItems);
    const items = rawItems.map((raw) =>
      mapRawToChineseExercise(raw, videoDataset, explicitVideoById.get(raw.exerciseId))
    );

    const payload = {
      total,
      hasNextPage,
      nextCursor,
      equipmentOptions,
      items,
      ...(rateLimited ? { rateLimited: true } : {}),
    };

    if (!rateLimited) {
      openExercisesResponseCache.set(cacheKey, {
        expiresAt: Date.now() + OPEN_EXERCISES_CACHE_TTL_MS,
        payload,
      });
    }

    res.json(payload);
  } catch (error: any) {
    console.warn('Fallback triggered in /api/open-exercises:', error?.message || error);
    res.json({
      total: 0,
      hasNextPage: false,
      nextCursor: null,
      equipmentOptions,
      items: [],
      rateLimited: true,
    });
  }
});

// Safe YouTube & Bilibili video link resolver (resolves b23.tv short links and fetches titles)
const ALLOWED_VIDEO_HOSTS = new Set([
  'b23.tv',
  'bili2233.cn',
  'bilibili.com',
  'www.bilibili.com',
  'm.bilibili.com',
  'player.bilibili.com',
  'youtu.be',
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
]);

function isAllowedVideoHost(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    return ALLOWED_VIDEO_HOSTS.has(parsed.hostname.toLowerCase());
  } catch {
    return false;
  }
}

function parseServerTimeToSeconds(val: string | null): number | undefined {
  if (!val) return undefined;
  const trimmed = val.trim().toLowerCase();
  if (/^\d+$/.test(trimmed)) {
    const n = parseInt(trimmed, 10);
    return n > 0 ? n : undefined;
  }
  const match = trimmed.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  if (!match) return undefined;
  const total =
    parseInt(match[1] || '0', 10) * 3600 +
    parseInt(match[2] || '0', 10) * 60 +
    parseInt(match[3] || '0', 10);
  return total > 0 ? total : undefined;
}

app.get('/api/resolve-video', async (req, res) => {
  try {
    const rawUrl = String(req.query.url || '').trim();
    if (!rawUrl) {
      return res.status(400).json({ error: '请提供视频链接' });
    }
    if (/(?:xiaohongshu\.com|xhslink\.com)/i.test(rawUrl)) {
      return res.status(400).json({ error: '小红书需登录查看，暂不支持嵌入播放' });
    }
    if (!isAllowedVideoHost(rawUrl)) {
      return res.status(400).json({ error: '仅支持 YouTube 或 B站 视频链接' });
    }

    let finalUrl = rawUrl;
    const initialHost = new URL(rawUrl).hostname.toLowerCase();

    // Expand b23.tv / bili2233.cn short links safely with allowlisted redirect hops
    if (initialHost === 'b23.tv' || initialHost === 'bili2233.cn') {
      let current = rawUrl;
      for (let hop = 0; hop < 3; hop++) {
        if (!isAllowedVideoHost(current)) break;
        const resp = await fetch(current, {
          method: 'GET',
          redirect: 'manual',
          signal: AbortSignal.timeout(4500),
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; VideoResolver/1.0)',
          },
        });
        const location = resp.headers.get('location');
        if (location && resp.status >= 300 && resp.status < 400) {
          const nextUrl = new URL(location, current).toString();
          if (!isAllowedVideoHost(nextUrl)) {
            return res.status(400).json({ error: '短链跳转地址不受支持' });
          }
          current = nextUrl;
          finalUrl = nextUrl;
          const nextHost = new URL(nextUrl).hostname.toLowerCase();
          if (nextHost !== 'b23.tv' && nextHost !== 'bili2233.cn') {
            break;
          }
        } else {
          break;
        }
      }
    }

    const u = new URL(finalUrl);
    const host = u.hostname.toLowerCase().replace(/^www\./, '');

    // YouTube
    if (
      host === 'youtu.be' ||
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'youtube-nocookie.com'
    ) {
      let videoId = '';
      if (host === 'youtu.be') {
        videoId = u.pathname.replace(/^\/+/, '').split('/')[0] || '';
      } else if (u.pathname.startsWith('/watch')) {
        videoId = u.searchParams.get('v') || '';
      } else if (u.pathname.startsWith('/shorts/')) {
        videoId = u.pathname.split('/shorts/')[1]?.split('/')[0] || '';
      } else if (u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.split('/embed/')[1]?.split('/')[0] || '';
      } else if (u.pathname.startsWith('/live/')) {
        videoId = u.pathname.split('/live/')[1]?.split('/')[0] || '';
      }

      if (!/^[a-zA-Z0-9_-]{6,15}$/.test(videoId)) {
        return res.status(400).json({ error: '无法识别 YouTube 视频 ID' });
      }

      const startSeconds = parseServerTimeToSeconds(
        u.searchParams.get('t') || u.searchParams.get('start')
      );
      const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}${startSeconds ? `&t=${startSeconds}s` : ''}`;
      const embedParams = new URLSearchParams({
        rel: '0',
        modestbranding: '1',
        playsinline: '1',
      });
      if (startSeconds) embedParams.set('start', String(startSeconds));
      const embedUrl = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${embedParams.toString()}`;

      let title: string | undefined;
      try {
        const oembedResp = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`,
          { signal: AbortSignal.timeout(3500) }
        );
        if (oembedResp.ok) {
          const oembedData = (await oembedResp.json()) as { title?: string };
          if (oembedData?.title) title = oembedData.title.trim();
        }
      } catch {
        // Ignore title lookup failures
      }

      return res.json({
        platform: 'youtube',
        url: canonicalUrl,
        embedUrl,
        videoId,
        title,
        startSeconds,
      });
    }

    // Bilibili
    if (host === 'bilibili.com' || host === 'm.bilibili.com' || host === 'player.bilibili.com') {
      let bvid = '';
      let aid = '';
      const page = parseInt(u.searchParams.get('p') || u.searchParams.get('page') || '1', 10) || 1;
      const startSeconds = parseServerTimeToSeconds(u.searchParams.get('t'));

      if (host === 'player.bilibili.com') {
        bvid = u.searchParams.get('bvid') || '';
        aid = u.searchParams.get('aid') || '';
      } else {
        const bvMatch = u.pathname.match(/\/video\/(BV[0-9A-Za-z]+)/i);
        const avMatch = u.pathname.match(/\/video\/av(\d+)/i);
        if (bvMatch) bvid = bvMatch[1];
        else if (avMatch) aid = avMatch[1];
      }

      if (!bvid && !aid) {
        return res.status(400).json({ error: '无法识别 B站 视频编号' });
      }

      const videoId = bvid || `av${aid}`;
      const canonicalUrl = `https://www.bilibili.com/video/${videoId}${page > 1 ? `?p=${page}` : ''}`;
      const embedParams = new URLSearchParams({
        page: String(page),
        high_quality: '1',
        danmaku: '0',
        autoplay: '0',
      });
      if (bvid) embedParams.set('bvid', bvid);
      else embedParams.set('aid', aid);
      if (startSeconds) embedParams.set('t', String(startSeconds));
      const embedUrl = `https://player.bilibili.com/player.html?${embedParams.toString()}`;

      let title: string | undefined;
      try {
        const apiUrl = bvid
          ? `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`
          : `https://api.bilibili.com/x/web-interface/view?aid=${encodeURIComponent(aid)}`;
        const infoResp = await fetch(apiUrl, {
          signal: AbortSignal.timeout(3500),
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; VideoResolver/1.0)',
          },
        });
        if (infoResp.ok) {
          const infoJson = (await infoResp.json()) as {
            code?: number;
            data?: { title?: string };
          };
          if (infoJson.code === 0 && infoJson.data?.title) {
            title = infoJson.data.title.trim();
          }
        }
      } catch {
        // Ignore title lookup failures
      }

      return res.json({
        platform: 'bilibili',
        url: canonicalUrl,
        embedUrl,
        videoId,
        title,
        page,
        startSeconds,
      });
    }

    return res.status(400).json({ error: '仅支持 YouTube 或 B站 视频链接' });
  } catch (err: any) {
    console.error('Error in /api/resolve-video:', err);
    return res.status(502).json({ error: '视频链接解析失败' });
  }
});

// AI Agent Plan Sync Endpoints (allows external agents to push/fetch structured plans & exercises)
let latestAgentPlanPayload: {
  plan: unknown;
  exercises?: unknown[];
  updatedAt: string;
} | null = null;

app.get('/api/agent/schema', (_req, res) => {
  res.json({
    endpoints: {
      pushPlan: { method: 'POST', path: '/api/agent/plan' },
      pullPlan: { method: 'GET', path: '/api/agent/plan' },
    },
    allowedColorKeys: ['crimson', 'grass', 'iris', 'teal', 'amber', 'blue', 'plum', 'orange'],
    allowedCategories: [
      'CHEST',
      'BACK',
      'LEGS_GLUTES',
      'SHOULDERS',
      'ARMS',
      'CORE',
      'CARDIO',
      'PILATES_STRETCH',
    ],
    schema: {
      exercises: [
        {
          id: 'string (unique)',
          name: 'string (Chinese)',
          category: 'MuscleCategory',
          targetMuscle: 'string (drives red muscle map highlighting)',
          equipment: 'string',
          cues: ['detailed step-by-step cues'],
          mindMuscleCues: ['vivid external cues like 像要把杠铃杆掰开一样'],
          referenceVideos: [{ platform: 'youtube|bilibili', url: 'https://...' }],
          defaultSets: 'number',
          defaultReps: 'string',
          defaultWeightKg: 'number?',
          restSeconds: 'number',
        },
      ],
      plan: {
        id: 'string',
        name: 'string',
        days: [
          {
            id: 'string',
            dayName: 'string',
            focusCategory: 'MuscleCategory',
            colorKey: 'crimson|grass|iris|teal|amber|blue|plum|orange',
            exercises: [{ exerciseId: 'string', sets: 'number', reps: 'string', restSeconds: 'number' }],
          },
        ],
      },
    },
  });
});

app.get('/api/agent/plan', (_req, res) => {
  res.json(latestAgentPlanPayload || { plan: null });
});

app.post('/api/agent/plan', (req, res) => {
  try {
    const body = req.body || {};
    const plan = body.plan || (Array.isArray(body.days) ? body : null);
    if (!plan || !Array.isArray(plan.days) || plan.days.length === 0) {
      return res.status(400).json({ error: 'Invalid payload: plan.days array is required' });
    }
    latestAgentPlanPayload = {
      plan,
      exercises: Array.isArray(body.exercises) ? body.exercises : [],
      updatedAt: new Date().toISOString(),
    };
    return res.json({ success: true, updatedAt: latestAgentPlanPayload.updatedAt });
  } catch (err: any) {
    return res.status(400).json({ error: err?.message || 'Failed to save agent plan' });
  }
});

// AI Fitness Analysis & Recommendation Endpoint
app.post('/api/gemini/analyze', async (req, res) => {
  try {
    const { workouts, currentPlan, muscleStats, userProfile, targetGoal } = req.body;

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not set. Please configure in Secrets panel.',
      });
    }

    const ai = getGeminiClient();

    const systemPrompt = `You are "Madame Poupée" (洋娃娃私教), a world-class certified fitness coach, strength & conditioning specialist, and posture sculpt expert with a graceful, elegant French vintage dollhouse persona (法式复古优雅私教风格).
You analyze the user's weekly workout check-in logs, training volume, muscle distribution, fatigue levels, and current workout schedule.

Your goal is to provide a structured, scientifically sound, and motivating weekly analysis with concrete next-week training recommendations.

Return STRICTLY a JSON object matching this schema:
{
  "analysisTitle": string (e.g. "Madame Poupée 第4周体态雕刻与负荷周报"),
  "overallEvaluation": string (A detailed 2-3 paragraph analysis of user's consistency, volume progression, and body posture sculpt achievements in graceful encouraging Chinese),
  "intensityAdjustment": "INCREASE" | "MAINTAIN" | "DELOAD",
  "intensityReasoning": string (Scientific reason for the recommended intensity adjustment based on RPE and logged volume),
  "volumeProgressionPercent": number (Recommended volume change percentage, e.g. +5, 0, or -15),
  "recommendedActions": [
    {
      "actionName": string,
      "category": string,
      "targetMuscle": string,
      "reason": string,
      "suggestedSets": number,
      "suggestedReps": string,
      "cueTip": string
    }
  ],
  "nextWeekScheduleTweaks": [
    {
      "dayName": string,
      "focus": string,
      "advice": string
    }
  ],
  "recoveryAndNutrition": {
    "sleepTip": string,
    "nutritionTip": string,
    "stretchingTip": string
  },
  "dollMotivationQuote": string (An inspiring bilingual French/Chinese quote, e.g. "Chaque effort sculpte la grâce. 每一份坚持都在雕刻独属你的从容与优雅。")
}
`;

    const userPrompt = `
User Profile & Goal:
- Target Goal: ${targetGoal || '法式匀称体态与核心塑形'}
- Total Recent Workouts: ${workouts?.length || 0}
- Recent Workouts Summary: ${JSON.stringify((workouts || []).slice(0, 10), null, 2)}
- Current Workout Plan: ${JSON.stringify(currentPlan || {}, null, 2)}
- Muscle Group Distribution: ${JSON.stringify(muscleStats || {}, null, 2)}

Please provide a thorough, personalized AI coach report with next week's intensity and action recommendations!`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }],
        },
      ],
      config: {
        responseMimeType: 'application/json',
        temperature: 0.7,
      },
    });

    const responseText = response.text || '{}';
    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
    } catch {
      // Fallback clean markdown blocks
      const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedData = JSON.parse(cleanJson);
    }

    return res.json({
      success: true,
      report: parsedData,
      data: parsedData,
    });
  } catch (error: any) {
    console.error('Error in /api/gemini/analyze:', error);
    return res.status(500).json({
      error: error.message || 'Failed to generate AI analysis',
    });
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const enableHmr = process.env.ENABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: enableHmr ? { server: httpServer } : false,
        ws: enableHmr ? undefined : false,
        allowedHosts: true,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`🌸 Poupée Fitness Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
