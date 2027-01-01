import { ExerciseItem, VideoLinkItem } from '../types';
import { buildYoutubeEmbedUrl } from '../utils/videoEmbed';

const MOVEKIT_CDN = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@main';

const ytRef = (videoId: string, title: string): VideoLinkItem => ({
  id: `vid_yt_${videoId}`,
  platform: 'youtube',
  url: `https://www.youtube.com/watch?v=${videoId}`,
  embedUrl: buildYoutubeEmbedUrl(videoId),
  videoId,
  title,
});

export const CATEGORY_LABELS: Record<string, { name: string; icon: string; color: string; bg: string }> = {
  ALL: { name: '全部', icon: '🎀', color: '#D56989', bg: '#FCEEF4' },
  BACK: { name: '背部', icon: '🦢', color: '#D56989', bg: '#FCEEF4' },
  CHEST: { name: '胸部', icon: '🌷', color: '#EA9CAF', bg: '#FDF0F3' },
  SHOULDERS: { name: '肩部', icon: '✨', color: '#C2DC80', bg: '#F4F9E8' },
  ARMS: { name: '手臂', icon: '🪄', color: '#C2DC80', bg: '#F4F9E8' },
  GLUTES: { name: '臀部', icon: '🍑', color: '#EA9CAF', bg: '#FDF0F3' },
  LEGS: { name: '腿部', icon: '🦵', color: '#C2DC80', bg: '#F4F9E8' },
  CORE: { name: '核心', icon: '🪞', color: '#D56989', bg: '#FCEEF4' },
  CARDIO: { name: '心肺', icon: '🩰', color: '#D56989', bg: '#FCEEF4' },
  PILATES_STRETCH: { name: '拉伸', icon: '🪶', color: '#C2DC80', bg: '#F4F9E8' },
};

export interface EquipmentFilterOption {
  value: string;
  label: string;
  group?: string;
}

export const EQUIPMENT_FILTER_OPTIONS: EquipmentFilterOption[] = [
  { value: 'ALL', label: '全部器械' },
  { value: 'ASSISTED_PULLUP_DIP', label: '配重辅助引体/双杠机', group: '固定器械' },
  { value: 'HAMMER_MACHINE', label: '悍马机', group: '固定器械' },
  { value: 'LAT_PULLDOWN', label: '高位下拉机', group: '固定器械' },
  { value: 'SEATED_ROW', label: '坐姿划船机', group: '固定器械' },
  { value: 'T_BAR_ROW', label: 'T 杆划船机', group: '固定器械' },
  { value: 'PEC_DECK', label: '蝴蝶机', group: '固定器械' },
  { value: 'CHEST_PRESS', label: '坐姿/上斜推胸机', group: '固定器械' },
  { value: 'SHOULDER_PRESS', label: '器械肩推机', group: '固定器械' },
  { value: 'SMITH_MACHINE', label: '史密斯机', group: '固定器械' },
  { value: 'CABLE_CROSSOVER', label: '龙门架（绳索）', group: '固定器械' },
  { value: 'LEG_PRESS_SLED', label: '45°倒蹬机', group: '固定器械' },
  { value: 'HACK_SQUAT', label: '哈克深蹲机', group: '固定器械' },
  { value: 'LEG_EXT_CURL', label: '腿屈伸/腿弯举机', group: '固定器械' },
  { value: 'HIP_ADD_ABD', label: '髋内收/外展机', group: '固定器械' },
  { value: 'CALF_RAISE', label: '提踵机', group: '固定器械' },
  { value: 'ROMAN_CHAIR', label: '罗马椅（山羊挺身）', group: '固定器械' },
  { value: 'OTHER_MACHINE', label: '其他固定器械', group: '固定器械' },
  { value: 'TREADMILL', label: '跑步机', group: '有氧器械' },
  { value: 'ELLIPTICAL_ARC', label: '椭圆机 / 弧步机', group: '有氧器械' },
  { value: 'STAIR_CLIMBER', label: '爬楼机（楼梯机）', group: '有氧器械' },
  { value: 'BIKE', label: '动感单车 / 风阻单车', group: '有氧器械' },
  { value: 'ROW_SKI_ERG', label: '划船机 / 滑雪机', group: '有氧器械' },
  { value: 'ROPE_CARDIO', label: '跳绳 / 战绳', group: '有氧器械' },
  { value: 'DUMBBELL', label: '哑铃', group: '自由与小器械' },
  { value: 'KETTLEBELL', label: '壶铃', group: '自由与小器械' },
  { value: 'BAND', label: '弹力带', group: '自由与小器械' },
  { value: 'SMALL_GEAR', label: '小器械', group: '自由与小器械' },
  { value: 'BODYWEIGHT', label: '自重', group: '自由与小器械' },
];

export function matchesEquipmentFilter(
  filterValue: string,
  equipment: string,
  name: string
): boolean {
  if (!filterValue || filterValue === 'ALL') return true;
  const eq = equipment || '';
  const n = name || '';
  const text = `${eq} ${n}`;
  switch (filterValue) {
    case 'ASSISTED_PULLUP_DIP':
      return /引体辅助机|双杠辅助机/.test(eq) || /助力引体|辅助引体|辅助双杠/.test(n);
    case 'HAMMER_MACHINE':
      return /悍马|分动式/.test(text);
    case 'LAT_PULLDOWN':
      return /高位下拉机/.test(eq) || (/高位下拉|坐姿下拉/.test(n) && !/弹力带/.test(eq));
    case 'SEATED_ROW':
      return (
        /坐姿器械划船|器械窄距坐姿划船|坐姿绳索划船|坐姿高位绳索划船|V把绳索站姿划船/.test(n) ||
        (/划船机/.test(eq) && !/T\s*杆/i.test(text) && !/风阻/.test(eq))
      );
    case 'T_BAR_ROW':
      return /T\s*杆/i.test(text);
    case 'PEC_DECK':
      return /蝴蝶机/.test(text) || /器械反向飞鸟/.test(n);
    case 'CHEST_PRESS':
      return /推胸机|坐姿器械推胸|上斜器械推胸|悍马机推胸/.test(text);
    case 'SHOULDER_PRESS':
      return /器械单侧肩推|器械肩部推举|肩推机/.test(text);
    case 'SMITH_MACHINE':
      return /史密斯/.test(text);
    case 'CABLE_CROSSOVER':
      return /绳索|高位下拉机/.test(eq) || /绳索|龙门架/.test(n);
    case 'LEG_PRESS_SLED':
      return /倒蹬机|雪橇|45度斜向蹬腿|45度雪橇单腿蹬腿/.test(text);
    case 'HACK_SQUAT':
      return /哈克/.test(text);
    case 'LEG_EXT_CURL':
      return /腿屈伸|腿弯举/.test(text) && !/瑜伽球|自重/.test(eq);
    case 'HIP_ADD_ABD':
      return (/髋内收|髋外展|夹腿/.test(text) && !/弹力带|绳索/.test(eq)) || /坐姿髋内收|坐姿髋外展/.test(n);
    case 'CALF_RAISE':
      return /提踵|提胫/.test(n) && !/自重|史密斯|训练凳/.test(eq);
    case 'ROMAN_CHAIR':
      return /罗马椅|山羊挺身|臀腿挺身|GHR/i.test(text);
    case 'OTHER_MACHINE':
      return (
        /固定器械|常规器械|辅助器械|下斜板/.test(eq) &&
        !/助力引体|辅助双杠|悍马|高位下拉|坐姿器械划船|器械窄距坐姿划船|T\s*杆|蝴蝶机|器械反向飞鸟|器械单侧肩推|器械肩部推举|史密斯|倒蹬机|哈克|腿屈伸|腿弯举|髋内收|髋外展|提踵|提胫|山羊挺身|臀腿挺身|GHR|划船机|跑步机|椭圆|弧步|爬楼|单车|滑雪/i.test(
          n
        )
      );
    case 'TREADMILL':
      return /跑步机/.test(text);
    case 'ELLIPTICAL_ARC':
      return /椭圆机|弧步机/.test(text);
    case 'STAIR_CLIMBER':
      return /爬楼机|楼梯机/.test(text);
    case 'BIKE':
      return /动感单车|风阻单车|风扇车|功率车/.test(text);
    case 'ROW_SKI_ERG':
      return /划船机|滑雪机/.test(text);
    case 'ROPE_CARDIO':
      return /跳绳|战绳/.test(text);
    case 'DUMBBELL':
      return eq.includes('哑铃');
    case 'KETTLEBELL':
      return eq.includes('壶铃');
    case 'BAND':
      return eq.includes('弹力带');
    case 'SMALL_GEAR':
      return /健腹轮|跳箱|药球|泡沫轴|瑜伽球|筋膜球|杠铃片|训练凳|单杠|双杠/.test(eq);
    case 'BODYWEIGHT':
      return eq === '自重';
    default:
      return true;
  }
}

export function getSpecificEquipmentLabel(equipment: string, name: string): string {
  const eq = (equipment || '').trim();
  const n = (name || '').trim();
  const text = `${eq} ${n}`;
  if (/引体辅助机/.test(eq) || /助力引体|辅助引体/.test(n)) return '配重辅助引体机';
  if (/双杠辅助机/.test(eq) || /辅助双杠/.test(n)) return '配重辅助双杠机';
  if (/悍马/.test(text)) return '悍马机';
  if (/T\s*杆/i.test(text)) return 'T 杆划船机';
  if (/蝴蝶机/.test(text) || /器械反向飞鸟/.test(n)) return '蝴蝶机';
  if (/高位下拉机/.test(eq) || (/高位下拉|坐姿下拉/.test(n) && !/弹力带/.test(eq))) return '高位下拉机';
  if (/坐姿器械划船|器械窄距坐姿划船/.test(n)) return '坐姿划船机';
  if (/^划船机$/.test(n)) return '风阻划船机';
  if (/器械单侧肩推|器械肩部推举/.test(n)) return '器械肩推机';
  if (/器械耸肩/.test(n)) return '器械耸肩机';
  if (/史密斯/.test(text)) return '史密斯机';
  if (/哈克/.test(text)) return '哈克深蹲机';
  if (/倒蹬机|雪橇|斜向蹬腿/.test(text)) return '45°倒蹬机';
  if (/坐姿腿屈伸/.test(n)) return '坐姿腿屈伸机';
  if (/坐姿腿弯举/.test(n)) return '坐姿腿弯举机';
  if (/俯卧腿弯举|器械俯卧腿弯举/.test(n)) return '俯卧腿弯举机';
  if (/坐姿髋内收/.test(n)) return '髋内收机';
  if (/坐姿髋外展/.test(n)) return '髋外展机';
  if (/臀腿挺身|GHR/i.test(n)) return 'GHR 臀腿机';
  if (/罗马椅|山羊挺身/.test(text)) return '罗马椅';
  if (/提踵|提胫/.test(n) && !/自重|训练凳/.test(eq)) return '提踵机';
  if (/绳索/.test(eq) || /龙门架/.test(n)) return '龙门架绳索';
  return eq || '自重';
}

export function getEquipmentSearchAliases(equipment: string, name: string): string {
  const eq = equipment || '';
  const n = name || '';
  const text = `${eq} ${n}`;
  const hints: string[] = [getSpecificEquipmentLabel(eq, n)];
  if (/引体辅助机|双杠辅助机/.test(eq) || /助力引体|辅助引体|辅助双杠/.test(n)) {
    hints.push('配重辅助引体双杠训练机 辅助引体机 助力引体 固定器械');
  }
  if (/悍马/.test(text)) {
    hints.push('挂片式 分动式 Hammer Strength 固定器械 推胸机');
  }
  if (/蝴蝶机/.test(text) || /器械反向飞鸟/.test(n)) {
    hints.push('蝴蝶机 夹胸机 反向飞鸟机 固定器械');
  }
  if (/倒蹬机|雪橇|斜向蹬腿/.test(text)) {
    hints.push('倒蹬机 腿举机 雪橇机 45度倒蹬 固定器械');
  }
  if (/哈克/.test(text)) {
    hints.push('哈克深蹲机 哈克机 固定器械');
  }
  if (/坐姿髋内收|坐姿髋外展/.test(n)) {
    hints.push('夹腿机 分腿机 髋内收机 髋外展机 固定器械');
  }
  if (/罗马椅|山羊挺身|臀腿挺身|GHR/i.test(text)) {
    hints.push('罗马椅 山羊挺身机 背伸展机 GHR 固定器械');
  }
  if (/绳索|高位下拉机/.test(eq) || /绳索|龙门架/.test(n)) {
    hints.push('龙门架 绳索 拉力器');
  }
  if (/固定器械|史密斯机|T\s*杆|高位下拉机|坐姿器械划船|器械/.test(text)) {
    hints.push('固定器械 器械');
  }
  if (/跑步机|椭圆机|弧步机|爬楼机|楼梯机|单车|划船机|滑雪机|跳绳|战绳|泳|登山跑|高抬腿/.test(text)) {
    hints.push('有氧 心肺');
  }
  if (/爬楼机|楼梯机/.test(text)) {
    hints.push('楼梯机 登楼机 StairMaster');
  }
  if (/风阻单车|风扇车/.test(text)) {
    hints.push('风扇车 功率车 Assault Bike');
  }
  if (/滑雪机/.test(text)) {
    hints.push('SkiErg 滑雪拉绳机');
  }
  return hints.join(' ');
}

export const VINTAGE_STICKER_PRESETS = [
  { id: 'ribbon_bow', label: '粉蝶结', emoji: '🎀' },
  { id: 'swan_grace', label: '天鹅', emoji: '🦢' },
  { id: 'vintage_mirror', label: '浮雕镜', emoji: '🪞' },
  { id: 'sparkle_stars', label: '星芒', emoji: '✨' },
  { id: 'tulip_flower', label: '郁金香', emoji: '🌷' },
  { id: 'ballet_shoes', label: '丝带鞋', emoji: '🩰' },
];

export const DEFAULT_EXERCISES: ExerciseItem[] = [
  // BIG 5 CORE LIFTS
  {
    id: 'ex_barbell_bench_press',
    name: '杠铃卧推',
    category: 'CHEST',
    targetMuscle: '胸大肌、肱三头肌、三角肌前束',
    equipment: '杠铃',
    coverImage: `${MOVEKIT_CDN}/previews/barbell-bench-press.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/barbell-bench-press.mp4`,
    cues: [
      '双手略宽于肩握杠，手腕中立，杠铃杆压在掌根处。',
      '双脚整脚掌踩实地面，臀部与上背紧贴凳面，腰部保留自然微弓。',
      '深吸气闭气蓄力（瓦式呼吸），受控下放至胸骨下缘轻触，大臂与躯干约呈 45°–60°。',
      '呼气微向上后方推起至肩关节正上方，全程保持肩胛稳定不耸肩。',
    ],
    mindMuscleCues: [
      '想象把杠铃杆向两侧“拉断”，启动上背与胸廓张力。',
      '像要用脚底把地板向前蹬滑一样，把上背“钉死”在卧推凳上。',
      '推起瞬间不是用手举，而是把自己“推离”杠铃杆。',
    ],
    defaultSets: 4,
    defaultReps: '5次',
    defaultWeightKg: 20,
    restSeconds: 120,
  },
  {
    id: 'ex_barbell_squat',
    name: '杠铃深蹲',
    category: 'LEGS',
    targetMuscle: '股四头肌、臀大肌、核心稳定',
    equipment: '杠铃',
    coverImage: `${MOVEKIT_CDN}/previews/barbell-squat.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/barbell-squat.mp4`,
    cues: [
      '杠铃置于斜方肌上束（高杠）或肩胛冈上（低杠），握距越窄上背越紧凑。',
      '双脚与肩同宽或略宽，脚尖微外展 15°–30°，重心稳落于足弓三角支撑面。',
      '吸气向四周撑满腹压，髋膝同步屈曲缓慢下蹲至大腿平行或略低于地面，膝盖顺着脚尖方向打开。',
      '蹬地站起时胸口与臀部保持同速上升，避免屁股先翘起（早安蹲）。',
    ],
    mindMuscleCues: [
      '双脚像螺丝钉一样向外“拧进地板”，启动臀部外旋张力。',
      '想象把杠铃杆向下“弯折绕过肩膀”，让上背像钢板一样锁住。',
      '起身时不是向上站，而是用双脚猛地“把地球向下踩开”。',
    ],
    defaultSets: 4,
    defaultReps: '5次',
    defaultWeightKg: 40,
    restSeconds: 150,
  },
  {
    id: 'ex_barbell_deadlift',
    name: '传统硬拉',
    category: 'BACK',
    targetMuscle: '臀大肌、腘绳肌、竖脊肌、背阔肌',
    equipment: '杠铃',
    coverImage: `${MOVEKIT_CDN}/images/barbell-deadlift.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/barbell-deadlift.mp4`,
    cues: [
      '双脚站距约与髋同宽，杠铃杆正对脚掌中部（距小腿约 2–3cm）。',
      '屈髋下俯双手抓杠，小腿前靠轻贴杠铃，胸椎延展，保持颈椎与脊柱一条直线。',
      '先拉掉杠铃与杠铃片之间的空隙（听见轻响），吸气充盈腹压锁住腰椎。',
      '杠铃贴着小腿与大腿垂直上升，过膝后臀部向前送髋锁定，勿过度后仰顶腰。',
    ],
    mindMuscleCues: [
      '不要想“夹紧后背”，而是像要把杠铃杆“掰开 / 掰弯”一样外旋大臂。',
      '想象双腋下紧紧夹着两个橙子，要把汁水压出来。',
      '启动瞬间不要想“用手拉杠铃”，而是用双脚“把地面向下蹬穿”，过膝后想象用臀部“撞开前方的门”。',
    ],
    defaultSets: 3,
    defaultReps: '5次',
    defaultWeightKg: 55,
    restSeconds: 150,
  },
  {
    id: 'ex_assisted_pullup',
    name: '辅助引体向上',
    category: 'BACK',
    targetMuscle: '背阔肌、大圆肌、上背',
    equipment: '引体辅助机',
    coverImage: `${MOVEKIT_CDN}/images/machine-assisted-pull-up.webp`,
    videoUrl: `https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/videos/machine-assisted-pull-up.mp4`,
    cues: [
      '全握单杠略宽于肩，膝盖或双脚稳踩辅助垫，底部双臂伸直但保持微张力。',
      '启动时先做肩胛下沉（把耳朵远离肩膀），胸口略微向上打开。',
      '沿垂直轨迹将身体拉高，直至下巴过杠或锁骨靠近单杠。',
      '受控离心下放 2–3 秒，感受背阔肌从腋下到腰侧的完整拉伸。',
    ],
    mindMuscleCues: [
      '把双手当成纯粹的“铁钩子”，不要用二头肌拉，而是用两个手肘“把空气狠狠往口袋里砸”。',
      '想象自己要把单杠“掰弯向下折”，同时把胸口去撞击单杠。',
    ],
    defaultSets: 4,
    defaultReps: '6次',
    defaultWeightKg: 35,
    restSeconds: 90,
  },
  {
    id: 'ex_assisted_dips',
    name: '辅助双杠臂屈伸',
    category: 'CHEST',
    targetMuscle: '胸大肌下部、肱三头肌、三角肌前束',
    equipment: '双杠辅助机',
    coverImage: `${MOVEKIT_CDN}/images/assisted-dip-machine.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/assisted-dip-machine.mp4`,
    cues: [
      '撑上双杠后先沉肩锁定肩胛，身体略微前倾约 15°–20°（偏胸肌发力）。',
      '肘部微向后下方屈曲，平稳下沉至肩关节略高于或齐平肘部，切忌耸肩塌身。',
      '呼气平稳推回顶峰，肘部微留缓冲不超伸锁死。',
    ],
    mindMuscleCues: [
      '下放时像在“轻轻坐进一张靠前的扶手椅”，感受胸大肌被拉开。',
      '推起时不要想“把身体撑起来”，而是把双杠“狠狠向地面按下去”，同时把胸口向外挤拢。',
    ],
    defaultSets: 3,
    defaultReps: '5次',
    defaultWeightKg: 30,
    restSeconds: 90,
  },

  // OTHER DEFAULT EXERCISES
  {
    id: 'ex_reverse_tbar_row',
    name: '反向 T 杆划船',
    category: 'BACK',
    targetMuscle: '中下斜方肌、菱形肌、背阔肌',
    equipment: 'T 杆机',
    coverImage: `${MOVEKIT_CDN}/images/chest-supported-t-bar-row.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/chest-supported-t-bar-row.mp4`,
    cues: [
      '胸部稳固贴紧斜板，下巴微收，双脚踩实踏板避免借力。',
      '启动时肩胛骨先随手肘自然向前舒展，再匀速向后上方拉起。',
      '顶峰停顿 1 秒，控制慢速下放至充分拉伸。',
    ],
    mindMuscleCues: [
      '想象把两片肩胛骨之间的“核桃”压碎，而不是靠手腕猛拽把手。',
      '肘部沿着弧线“扫向裤袋后方”。',
    ],
    defaultSets: 4,
    defaultReps: '10次',
    defaultWeightKg: 15,
    restSeconds: 75,
  },
  {
    id: 'ex_lat_pulldown_wide',
    name: '宽距高位下拉',
    category: 'BACK',
    targetMuscle: '背阔肌上外侧',
    equipment: '高位下拉机',
    coverImage: `${MOVEKIT_CDN}/images/lever-lateral-wide-pulldown.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/lever-lateral-wide-pulldown.mp4`,
    cues: [
      '大腿卡紧固定垫，挺胸微后倾 10°–15°，握距约肩宽 1.5 倍。',
      '下拉至锁骨上方停顿 1 秒，手肘保持垂直向下走向。',
      '缓慢放回直到肩膀轻度向上延展。',
    ],
    mindMuscleCues: [
      '想象双手只是挂钩，用两个手肘去“顶戳两侧的肋骨”。',
      '下拉瞬间把杠子想象成“要拉到胸口前停住的弹性绳”。',
    ],
    defaultSets: 4,
    defaultReps: '8次',
    defaultWeightKg: 35,
    restSeconds: 75,
  },
  {
    id: 'ex_reverse_pec_deck',
    name: '蝴蝶机反向飞鸟',
    category: 'BACK',
    targetMuscle: '三角肌后束、菱形肌',
    equipment: '蝴蝶机',
    coverImage: `${MOVEKIT_CDN}/images/reverse-pec-deck.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/reverse-pec-deck.mp4`,
    cues: [
      '座椅调至把手与肩同高，胸部轻贴靠垫，沉肩锁住微屈的肘角。',
      '双臂向外画圆弧平行后展至躯干两侧，避免耸肩借用上斜方肌。',
      '缓慢控制回到前方，始终保持后束持续张力。',
    ],
    mindMuscleCues: [
      '不要想把手往后拉，而是“用手背去推开左右两堵墙”。',
    ],
    defaultSets: 4,
    defaultReps: '8次',
    defaultWeightKg: 25,
    restSeconds: 60,
  },
  {
    id: 'ex_kneeling_ab_wheel',
    name: '跪姿健腹轮前推',
    category: 'CORE',
    targetMuscle: '腹直肌、腹横肌抗伸展',
    equipment: '健腹轮',
    coverImage: 'https://static.exercisedb.dev/media/NAgVB3t.gif',
    cues: [
      '双膝跪于软垫，骨盆微后倾（含胸卷腹态），夹紧臀部。',
      '吸气控制健腹轮缓慢前推，到达腰部仍能保持中立的极限即停。',
      '呼气用腹肌向内卷缩把轮子“拉回”膝盖下方。',
    ],
    mindMuscleCues: [
      '想象把肋骨下缘和骨盆前侧用“拉链”紧紧拉拢锁死。',
      '回拉时不是用屁股往后坐，而是“用双手把地板向膝盖方向刨回来”。',
    ],
    defaultSets: 3,
    defaultReps: '10次',
    defaultWeightKg: 0,
    restSeconds: 60,
  },
  {
    id: 'ex_hammer_chest_press',
    name: '悍马机推胸',
    category: 'CHEST',
    targetMuscle: '胸大肌中部与下部',
    equipment: '悍马机',
    coverImage: `${MOVEKIT_CDN}/images/hammer-strength-iso-lateral-bench-press.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/hammer-strength-iso-lateral-bench-press.mp4`,
    cues: [
      '座椅调至握把对齐胸肌中下部，肩胛骨后收下沉贴紧靠背。',
      '呼气向前弧线推起，手肘微留余地不锁死。',
      '慢速离心放回 2–3 秒，感受胸肌纤维被拉长。',
    ],
    mindMuscleCues: [
      '想象把两只大臂的“二头肌”在胸前狠狠向中间挤靠。',
    ],
    defaultSets: 4,
    defaultReps: '8次',
    defaultWeightKg: 12.5,
    restSeconds: 90,
  },
  {
    id: 'ex_dumbbell_shoulder_press',
    name: '哑铃推肩',
    category: 'SHOULDERS',
    targetMuscle: '三角肌前束与中束',
    equipment: '哑铃',
    coverImage: `${MOVEKIT_CDN}/images/dumbbell-seated-overhead-press.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/dumbbell-seated-overhead-press.mp4`,
    cues: [
      '核心收紧、下背微贴靠背，小臂全程垂直地面，大臂微前收约 30°（肩胛面）。',
      '向上弧线推起至头顶上方，不猛撞哑铃。',
      '缓慢下放至哑铃与耳垂或下巴齐平。',
    ],
    mindMuscleCues: [
      '像把头顶两块“天花板”稳稳向上顶高，腰腹始终像套了腰带。',
    ],
    defaultSets: 3,
    defaultReps: '8次',
    defaultWeightKg: 7.5,
    restSeconds: 75,
  },
  {
    id: 'ex_pec_deck_fly',
    name: '蝴蝶机夹胸飞鸟',
    category: 'CHEST',
    targetMuscle: '胸大肌内侧缝',
    equipment: '蝴蝶机',
    coverImage: `https://raw.githubusercontent.com/hasaneyldrm/exercises-dataset/main/images/machine-pec-fly.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/machine-pec-fly.mp4`,
    cues: [
      '手肘微屈锁定固定角度，肩胛骨稳定贴背不前耸。',
      '在胸前缓慢合拢挤压，顶峰停留 1 秒。',
      '匀速打开感受胸肌前侧张力拉伸。',
    ],
    mindMuscleCues: [
      '像在用力“抱住一棵很粗的大树”，用手肘内侧去互相靠近。',
    ],
    defaultSets: 3,
    defaultReps: '8次',
    defaultWeightKg: 25,
    restSeconds: 60,
  },
  {
    id: 'ex_seated_lateral_raise',
    name: '坐姿哑铃侧平举',
    category: 'SHOULDERS',
    targetMuscle: '三角肌中束',
    equipment: '哑铃',
    coverImage: `${MOVEKIT_CDN}/images/dumbbell-lateral-raise.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/dumbbell-lateral-raise.mp4`,
    cues: [
      '坐姿保持躯干直立消除借力，手肘微屈略微前倾约 30°（肩胛平面）。',
      '平举至大臂接近水平或略低于肩高，避免耸肩。',
      '控制 3 秒慢速下放至大腿两侧前侧仍保留张力。',
    ],
    mindMuscleCues: [
      '不要想把哑铃“提上去”，而是把双手的哑铃“远远向左右两侧墙面甩出去”。',
    ],
    defaultSets: 3,
    defaultReps: '10次',
    defaultWeightKg: 4,
    restSeconds: 45,
  },
  {
    id: 'ex_roman_chair_hold',
    name: '罗马椅仰面支撑',
    category: 'CORE',
    targetMuscle: '后侧链、竖脊肌、臀大肌',
    equipment: '罗马椅',
    coverImage: `${MOVEKIT_CDN}/images/back-extension.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/back-extension.mp4`,
    cues: [
      '髋骨上缘略超靠垫，脚跟稳卡挡板，躯干保持从头到脚跟一条直线。',
      '全程自然呼吸，核心与臀大肌协同等长收缩静止维持。',
    ],
    mindMuscleCues: [
      '想象头顶被一根线向前平拉、脚跟向后蹬实，把整个人拉长。',
    ],
    defaultSets: 3,
    defaultReps: '15秒',
    defaultWeightKg: 8,
    restSeconds: 45,
  },
  {
    id: 'ex_hip_thrust_machine',
    name: '臀冲架臀推',
    category: 'GLUTES',
    targetMuscle: '臀大肌',
    equipment: '史密斯机',
    coverImage: `${MOVEKIT_CDN}/images/barbell-hip-thrust.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/barbell-hip-thrust.mp4`,
    cues: [
      '肩胛骨下缘卡稳凳面，下巴微收目视前方，小腿在顶峰时垂直地面。',
      '呼气脚跟发力顶髋向上，直至肩髋膝成一条直线，避免腰椎过伸。',
      '顶峰停顿 2 秒充分挤压臀大肌，慢速回落。',
    ],
    mindMuscleCues: [
      '想象骨盆是一桶水，顶到最高点时把水微微“向自己胸口方向倒”（微后倾）。',
      '脚后跟像把地面“向前推滑动”，瞬间点亮臀肌灼烧感。',
    ],
    defaultSets: 4,
    defaultReps: '10次',
    defaultWeightKg: 20,
    restSeconds: 75,
  },
  {
    id: 'ex_seated_hip_adduction',
    name: '坐姿髋内收夹腿',
    category: 'LEGS',
    targetMuscle: '大腿内收肌群、盆底肌',
    equipment: '固定器械',
    coverImage: `${MOVEKIT_CDN}/images/machine-hip-adduction.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/machine-hip-adduction.mp4`,
    cues: [
      '背部稳靠座椅，核心轻收，膝盖内侧对准护垫中心。',
      '呼气大腿内侧均匀发力内夹至闭合停顿 1 秒，吸气控制张开。',
    ],
    mindMuscleCues: [
      '想象两个膝盖中间夹着一个软球，缓慢而彻底地把它“挤扁”。',
    ],
    defaultSets: 3,
    defaultReps: '10次',
    defaultWeightKg: 25,
    restSeconds: 60,
  },
  {
    id: 'ex_decline_crunch',
    name: '斜板负重卷腹',
    category: 'CORE',
    targetMuscle: '腹直肌',
    equipment: '下斜板',
    coverImage: `${MOVEKIT_CDN}/images/decline-crunch.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/decline-crunch.mp4`,
    cues: [
      '杠铃片贴于胸前，下巴微收留出一拳距离，下背部先轻卷发力。',
      '仅让胸椎逐节卷离板面，顶峰彻底呼空空气挤压腹肌。',
    ],
    mindMuscleCues: [
      '不要想“抬头坐起来”，而是“把胸骨一格一格折叠靠近耻骨”。',
    ],
    defaultSets: 3,
    defaultReps: '12次',
    defaultWeightKg: 10,
    restSeconds: 45,
  },
  {
    id: 'ex_hanging_leg_raise',
    name: '悬垂直腿上举',
    category: 'CORE',
    targetMuscle: '腹直肌下部、髂腰肌',
    equipment: '单杠',
    coverImage: `${MOVEKIT_CDN}/images/hanging-straight-leg-raise.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/hanging-straight-leg-raise.mp4`,
    cues: [
      '沉肩稳住身体消除前后晃荡，双脚并拢微绷。',
      '卷动骨盆向胸口翻转带起双腿，下放时保持腹肌张力不甩腿。',
    ],
    mindMuscleCues: [
      '抬腿不是目的，把“尾骨卷起来给前面的人看”才是腹肌真正收缩。',
    ],
    defaultSets: 3,
    defaultReps: '10次',
    defaultWeightKg: 0,
    restSeconds: 60,
  },
  {
    id: 'ex_cable_pallof_press',
    name: '绳索抗旋转推',
    category: 'CORE',
    targetMuscle: '腹内外斜肌、深层核心',
    equipment: '绳索',
    coverImage: `${MOVEKIT_CDN}/images/cable-pallof-press.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/cable-pallof-press.mp4`,
    cues: [
      '侧对绳索站立，双脚略宽于肩，双手握把置于胸骨正前。',
      '呼气缓慢向前平推至双臂伸直，停顿 2 秒稳稳抵抗侧向拉力。',
    ],
    mindMuscleCues: [
      '想象自己是一尊被焊死在地板上的雕像，不管绳子怎么拉，胸口朝向纹丝不动。',
    ],
    defaultSets: 3,
    defaultReps: '8次',
    defaultWeightKg: 15,
    restSeconds: 45,
  },
  {
    id: 'ex_cable_lunge_press',
    name: '龙门架弓步单臂推',
    category: 'CORE',
    targetMuscle: '动态核心稳定、胸肩前链',
    equipment: '绳索',
    coverImage: 'https://static.exercisedb.dev/media/nIR4Rwl.gif',
    videoUrl: 'https://cdn.jsdelivr.net/gh/namnq/workout-free-videos@main/media/video/split-stance-cable-lift.mp4',
    cues: [
      '对侧弓步站稳下盘，重心落于前脚掌与后脚尖。',
      '单臂向前推出同时锁定肋骨与骨盆，匀速收回。',
    ],
    mindMuscleCues: [
      '出拳感从后脚蹬地传导过核心，最后才由手臂干净推出。',
    ],
    defaultSets: 3,
    defaultReps: '8次',
    defaultWeightKg: 15,
    restSeconds: 45,
  },
  {
    id: 'ex_explosive_push_press',
    name: '爆发力借力推举',
    category: 'SHOULDERS',
    targetMuscle: '下肢传导、三角肌、全身爆发力',
    equipment: '杠铃',
    goalTags: ['POWER', 'MAX_STRENGTH'],
    coverImage: 'https://static.exercisedb.dev/media/FS63wTN.gif',
    referenceVideos: [
      ytRef('J1EG3BhwJxs', 'Alan Thrall: How To Push Press / Power Jerk / Split Jerk'),
    ],
    cues: [
      '杠铃置于锁骨前架，屈膝垂直浅蹲蓄力 10–15cm。',
      '髋膝同步猛烈伸展蹬送，借惯性将杠铃直线推至头顶锁定。',
    ],
    mindMuscleCues: [
      '想象把身体当成“弹簧”，把地面踹下去的瞬间把杠铃“弹射”到头顶。',
    ],
    defaultSets: 3,
    defaultReps: '5次',
    defaultWeightKg: 15,
    restSeconds: 90,
  },
  {
    id: 'ex_barbell_power_clean',
    name: '杠铃高翻',
    category: 'LEGS',
    targetMuscle: '臀大肌、腘绳肌、斜方肌、全身爆发力',
    equipment: '杠铃',
    goalTags: ['POWER', 'MAX_STRENGTH'],
    coverImage: `${MOVEKIT_CDN}/images/power-clean.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/power-clean.mp4`,
    referenceVideos: [
      ytRef('YG8M_-11C2A', 'Catalyst Athletics: Power Clean 动作精讲'),
      ytRef('E2z5zK5V-MM', 'TOROKHTIY: How to Power Clean 分步教学'),
    ],
    cues: [
      '双脚与髋同宽，双手在膝外侧正握杠铃，髋部低于肩部、胸口抬起。',
      '伸髋伸膝提起杠铃过膝，保持躯干角度与杠铃贴近双腿。',
      '过膝后髋部猛烈前送，完成踝、膝、髋爆发三关节伸展。',
      '提肩并向上提肘，迅速翻肘钻杠，以四分之一蹲前架接杠后站直。',
    ],
    mindMuscleCues: [
      '不要用手臂提前弯曲去拉，杠铃贴近大腿发力瞬间像“向上起跳”。',
      '接杠时肘尖主动向前弹高，让肩部形成稳固架位。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '3次',
    defaultWeightKg: 20,
    restSeconds: 120,
  },
  {
    id: 'ex_barbell_hang_clean',
    name: '杠铃悬垂高翻',
    category: 'LEGS',
    targetMuscle: '臀大肌、腘绳肌、核心、伸髋爆发力',
    equipment: '杠铃',
    goalTags: ['POWER'],
    coverImage: `${MOVEKIT_CDN}/images/hang-power-clean.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/hang-power-clean.mp4`,
    referenceVideos: [
      ytRef('uUeV3LwisDI', 'Catalyst Athletics: Hang Clean 动作精讲'),
    ],
    cues: [
      '翻铃握距站直，收紧核心与背阔肌，让杠铃贴住大腿前方。',
      '髋部略后移、膝盖微屈、背部中立，杠铃贴腿下滑至大腿中部。',
      '全脚掌发力爆发伸膝伸髋，耸肩并向上向外提肘。',
      '快速转肘绕到杠下，以四分之一蹲前架接杠后站起。',
    ],
    mindMuscleCues: [
      '专注于髋关节蓄力与弹射速度，感受身体“弹跳—接杠”的节奏。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '3次',
    defaultWeightKg: 20,
    restSeconds: 105,
  },
  {
    id: 'ex_barbell_power_snatch',
    name: '杠铃高抓',
    category: 'SHOULDERS',
    targetMuscle: '全身爆发力、上背、肩袖稳定',
    equipment: '杠铃',
    goalTags: ['POWER', 'MAX_STRENGTH'],
    coverImage: `${MOVEKIT_CDN}/images/barbell-power-snatch.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/barbell-power-snatch.mp4`,
    referenceVideos: [
      ytRef('ydHHsju1-Nc', 'Catalyst Athletics: Power Snatch 动作精讲'),
    ],
    cues: [
      '双脚与髋同宽，背部平直，宽握杠铃置于膝略下方。',
      '深吸气收紧核心，双腿蹬地爆发伸髋，杠铃贴近身体加速上升。',
      '迅速下钻至杠铃下方，以浅蹲在头顶直臂锁定接稳杠铃。',
      '起身站直稳住脚掌中部正上方，再受控降回髋部与地面。',
    ],
    mindMuscleCues: [
      '保持杠铃紧贴身体呈垂直轨迹，用“推顶天花板”的张力锁住头顶杠铃。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '3次',
    defaultWeightKg: 20,
    restSeconds: 120,
  },
  {
    id: 'ex_barbell_hang_snatch',
    name: '杠铃悬垂抓举',
    category: 'SHOULDERS',
    targetMuscle: '全身爆发力、臀腿发力链、肩部稳定',
    equipment: '杠铃',
    goalTags: ['POWER'],
    coverImage: `${MOVEKIT_CDN}/images/hang-snatch.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/hang-snatch.mp4`,
    referenceVideos: [
      ytRef('Php-RclQ1yU', 'Catalyst Athletics: Hang Snatch 动作精讲'),
    ],
    cues: [
      '采用宽握抓举握距，站直时杠铃位于髋部折叠处，双肩压在杠正上方。',
      '屈髋控制杠铃下降到膝盖上方悬垂位，胸部挺起保持背部绷紧。',
      '全脚掌蹬地爆发伸髋伸膝，耸肩高提肘并将身体拉到杠下。',
      '双肘锁直在头顶接杠，稳定重心后站起复位。',
    ],
    mindMuscleCues: [
      '像把杠铃沿拉链一样贴身拉开，头顶接杠瞬间主动撑住肩胛。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '3次',
    defaultWeightKg: 15,
    restSeconds: 105,
  },
  {
    id: 'ex_barbell_clean_jerk',
    name: '杠铃挺举',
    category: 'LEGS',
    targetMuscle: '下肢爆发力、肩部推进、核心抗压',
    equipment: '杠铃',
    goalTags: ['POWER', 'MAX_STRENGTH'],
    coverImage: `${MOVEKIT_CDN}/images/barbell-clean-and-jerk.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/barbell-clean-and-jerk.mp4`,
    referenceVideos: [
      ytRef('RP1094HlQOQ', 'TOROKHTIY: Clean & Jerk 完整教学指南'),
      ytRef('sz0TJtoCNW0', 'Squat University: 3 Tips To Improve Your Jerk'),
    ],
    cues: [
      '杠铃置于脚掌中部正上方，过膝后爆发伸髋、伸膝、伸踝加速上提。',
      '迅速钻到杠下以肩前架接杠，保持前架站直并调整呼吸。',
      '躯干竖直做四分之一浅蹲蓄力，随即蹬伸双腿将杠铃挺过头顶。',
      '前后分腿下沉锁肘接杠，收脚至平行稳住后再受控下放。',
    ],
    mindMuscleCues: [
      '浅蹲像压缩弹簧，发力瞬间把自己“钻”到杠铃下方接住。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '2次',
    defaultWeightKg: 20,
    restSeconds: 150,
  },
  {
    id: 'ex_dumbbell_snatch',
    name: '哑铃单臂抓举',
    category: 'GLUTES',
    targetMuscle: '臀大肌、腘绳肌、肩部、单侧爆发力',
    equipment: '哑铃',
    goalTags: ['POWER'],
    coverImage: `${MOVEKIT_CDN}/images/single-arm-dumbbell-snatch.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/single-arm-dumbbell-snatch.mp4`,
    referenceVideos: [
      ytRef('A7Tf-dNMook', 'Monroe Miller: Dumbbell Snatch 标准技术教学'),
    ],
    cues: [
      '双脚略宽于肩站立，单手抓握哑铃置于双脚之间，保持背部平直。',
      '爆发伸髋蹬地带动提肘高拉，哑铃贴身直上。',
      '快速下潜微屈膝接住哑铃于头顶锁定，左右交替训练。',
    ],
    mindMuscleCues: [
      '发力核心在髋部弹射而非手臂硬甩，全程锁定核心防止侧倾。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '6次',
    defaultWeightKg: 8,
    restSeconds: 75,
  },
  {
    id: 'ex_kettlebell_hang_clean',
    name: '悬垂壶铃翻站',
    category: 'ARMS',
    targetMuscle: '前臂、核心、伸髋爆发力',
    equipment: '壶铃',
    goalTags: ['POWER'],
    coverImage: `${MOVEKIT_CDN}/images/single-arm-kettlebell-clean.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/single-arm-kettlebell-clean.mp4`,
    referenceVideos: [
      ytRef('MYpz7OykS7I', 'Mark Wildman: Kettlebell Clean 新手完整指南'),
    ],
    cues: [
      '屈髋微屈膝将壶铃引向双腿之间后方蓄力，背部保持平直。',
      '双脚用力蹬地并迅速向前顶髋夹臀，手肘贴紧肋部向上收拉。',
      '手腕顺势绕过握把，让壶铃落稳于胸前架位，顶峰臀腹收紧。',
    ],
    mindMuscleCues: [
      '手部要“绕过”壶铃而不是让球体猛砸小臂。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '8次',
    defaultWeightKg: 8,
    restSeconds: 60,
  },
  {
    id: 'ex_kettlebell_swing',
    name: '壶铃摆荡',
    category: 'GLUTES',
    targetMuscle: '臀大肌、腘绳肌、核心、后链爆发力',
    equipment: '壶铃',
    goalTags: ['POWER', 'CARDIO'],
    coverImage: `${MOVEKIT_CDN}/previews/kettlebell-swing.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/kettlebell-swing.mp4`,
    referenceVideos: [
      ytRef('1cVT3ee9mgU', 'StrongFirst: Kettlebell Swing 官方示范'),
      ytRef('bDCeXbMJVNs', 'Zack Henderson: 3 分钟学会壶铃摆荡'),
    ],
    cues: [
      '双脚与肩同宽站立，向后坐髋将壶铃摆入双腿之间，保持腰背平直。',
      '瞬间爆发伸髋夹臀，将壶铃自然摆至胸口高度，双臂保持伸直放松。',
      '壶铃在最高点短暂浮起后自然回落，接近大腿根时再快速屈髋缓冲。',
    ],
    mindMuscleCues: [
      '手臂只是绳索，整套动作完全由髋关节“猛力合页弹出”驱动。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '15次',
    defaultWeightKg: 12,
    restSeconds: 60,
  },
  {
    id: 'ex_box_jump',
    name: '箱跳',
    category: 'LEGS',
    targetMuscle: '股四头肌、臀大肌、小腿、弹跳爆发力',
    equipment: '跳箱',
    goalTags: ['POWER'],
    coverImage: `${MOVEKIT_CDN}/previews/box-jump.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/box-jump.mp4`,
    referenceVideos: [
      ytRef('9lfhjmrC8Zo', 'Squat University: Box Jumps 爆发力解析'),
      ytRef('v9cZQqGX1Xk', 'Onnit: Box Jump 新手标准教学'),
    ],
    cues: [
      '站在稳固跳箱前约一脚距离，髋后坐呈四分之一蹲，双臂向后摆蓄力。',
      '双脚爆发蹬地并前摆双臂向上起跳，空中收膝轻柔落于箱顶。',
      '以柔和四分之一蹲全脚掌缓冲落地，站直锁髋后一步步走下跳箱。',
    ],
    mindMuscleCues: [
      '落地像猫一样“无声轻落”，重心稳住后再起身。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '5次',
    defaultWeightKg: 0,
    restSeconds: 90,
  },
  {
    id: 'ex_med_ball_slam',
    name: '药球砸地',
    category: 'CORE',
    targetMuscle: '核心、背阔肌、全身爆发力',
    equipment: '药球',
    goalTags: ['POWER', 'CARDIO'],
    coverImage: `${MOVEKIT_CDN}/images/medicine-ball-slam.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/medicine-ball-slam.mp4`,
    referenceVideos: [
      ytRef('zk2v-PWp_S8', 'First Down Athletes: Medicine Ball Slam 教学'),
    ],
    cues: [
      '双脚与髋同宽挺直站立，双手把药球举过头顶并微抬脚跟蓄力。',
      '收紧核心，屈髋屈膝同时用腹肌和背阔肌发力把球垂直砸向双脚前方。',
      '球落地停稳后下蹲接球，挺胸平背伸髋站起复位。',
    ],
    mindMuscleCues: [
      '想象把药球狠狠“钉进地板里”，用核心折叠带动双臂下砸。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '10次',
    defaultWeightKg: 6,
    restSeconds: 60,
  },
  {
    id: 'ex_jump_squat',
    name: '自重深蹲跳',
    category: 'LEGS',
    targetMuscle: '股四头肌、臀大肌、下肢爆发力',
    equipment: '自重',
    coverImage: `${MOVEKIT_CDN}/images/jump-squats.webp`,
    goalTags: ['POWER', 'CARDIO'],
    videoUrl: `${MOVEKIT_CDN}/videos/jump-squats.mp4`,
    referenceVideos: [
      ytRef('36vnWAkL7ZQ', 'Summit Performance Club: Explosive Jump Squats'),
    ],
    cues: [
      '双脚与肩同宽站立，受控屈髋下蹲至大腿约平行地面。',
      '双手后摆转前摆，双脚爆发蹬地垂直起跳并充分伸展身体。',
      '前脚掌先轻柔着地，迅速过渡整脚掌并顺势屈膝缓冲。',
    ],
    mindMuscleCues: [
      '每一次起跳都追求最大高度，落地保持膝盖与脚尖同向不内扣。',
    ],
    defaultSets: 3,
    defaultReps: '10次',
    defaultWeightKg: 0,
    restSeconds: 60,
  },
  {
    id: 'ex_cat_cow_flow',
    name: '跪姿背部与胸椎伸展',
    category: 'PILATES_STRETCH',
    targetMuscle: '胸椎灵活度、全脊柱减压',
    equipment: '自重',
    coverImage: `${MOVEKIT_CDN}/images/cat-camel.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/cat-camel.mp4`,
    cues: [
      '四足跪姿，双手在肩正下方，双膝在髋正下方。',
      '吸气逐节延展胸椎抬头沉腹，呼气逐节拱起上背收紧腹部。',
    ],
    mindMuscleCues: [
      '把脊柱想象成一条波浪状的“珍珠项链”，一次只动一颗珠子。',
    ],
    defaultSets: 2,
    defaultReps: '10次呼吸',
    defaultWeightKg: 0,
    restSeconds: 20,
  },

  // AEROBIC & CARDIO EXERCISES (MoveKit 3D videos + posters, CC BY 4.0)
  {
    id: 'ex_incline_treadmill_walk',
    name: '跑步机爬坡快走',
    category: 'CARDIO',
    targetMuscle: '心肺系统、臀大肌、小腿肌群',
    equipment: '跑步机',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/incline-treadmill-walk.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/incline-treadmill-walk.mp4`,
    cues: [
      '坡度设为 8%–12%，速度保持大步稳走且不扶扶手。',
      '躯干微前倾但保持脊柱中立，避免耸肩含胸。',
      '控制呼吸维持在能断断续续说整句话的有氧区间。',
    ],
    mindMuscleCues: [
      '每一步用臀部和脚后跟主动向后推开跑带，而不是拖着脚尖走。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '30分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },
  {
    id: 'ex_treadmill_run',
    name: '跑步机慢跑',
    category: 'CARDIO',
    targetMuscle: '心肺系统、股四头肌、小腿肌群',
    equipment: '跑步机',
    goalTags: ['CARDIO'],
    coverImage: `${MOVEKIT_CDN}/images/treadmill-run.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/treadmill-run.mp4`,
    cues: [
      '坡度调至 1% 模拟户外风阻，先快走热身 3 分钟再匀速起跑。',
      '保持步频轻快，落脚尽量靠近身体重心正下方。',
      '双臂前后自然摆动，肩颈放松不耸肩。',
    ],
    mindMuscleCues: [
      '想象脚底轻盈“擦过地面”，尽量减少砸地声。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '25分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },
  {
    id: 'ex_elliptical',
    name: '椭圆机',
    category: 'CARDIO',
    targetMuscle: '心肺系统、臀腿、上下肢协调',
    equipment: '椭圆机',
    goalTags: ['CARDIO'],
    coverImage: `${MOVEKIT_CDN}/images/elliptical.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/elliptical.mp4`,
    cues: [
      '全脚掌稳贴踏板，膝盖保持微屈不完全锁死。',
      '上肢随踏板均匀推拉把手，核心收紧保持骨盆稳定。',
      '匀速维持中等阻力，对膝踝冲击较低。',
    ],
    mindMuscleCues: [
      '把发力平均分给双手和双脚，感受整台机器平滑滚动。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '25分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },
  {
    id: 'ex_arc_trainer',
    name: '弧步机',
    category: 'CARDIO',
    targetMuscle: '心肺系统、臀大肌、股四头肌',
    equipment: '弧步机',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/arc-trainer.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/arc-trainer.mp4`,
    cues: [
      '选择适中坡度与阻力，双手自然握住活动把手。',
      '沿弧形轨道连续蹬踏，脚跟全程不离开踏板。',
      '挺胸收腹，避免身体左右大幅晃动。',
    ],
    mindMuscleCues: [
      '像踩着弹性坡道一样稳步发力，臀腿同时持续发力。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '20分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },
  {
    id: 'ex_stair_climber',
    name: '爬楼机',
    category: 'CARDIO',
    targetMuscle: '心肺系统、臀大肌、股四头肌',
    equipment: '爬楼机',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/stair-climber.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/stair-climber.mp4`,
    cues: [
      '全脚掌踩稳台阶，上身保持轻度前倾但不趴在扶手上。',
      '手指轻搭扶手保持平衡，避免借用上肢承重。',
      '保持稳定节奏连续迈步，呼吸均匀。',
    ],
    mindMuscleCues: [
      '用脚后跟和臀部把身体一格一格向上顶起。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '20分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },
  {
    id: 'ex_indoor_cycling_spin',
    name: '动感单车',
    category: 'CARDIO',
    targetMuscle: '心肺系统、股四头肌、臀部',
    equipment: '动感单车',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/indoor-cycling-spin.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/indoor-cycling-spin.mp4`,
    cues: [
      '座椅调至踩到最低点时膝盖微屈约 25°。',
      '踩踏保持圆顺连续，避免只靠前脚掌死踩。',
      '肩部放松微沉，核心稳住不左右摇晃骨盆。',
    ],
    mindMuscleCues: [
      '脚下画完整圆圈：下压后顺势向后轻刮踏板。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '30分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },
  {
    id: 'ex_assault_bike',
    name: '风阻单车',
    category: 'CARDIO',
    targetMuscle: '心肺系统、全身爆发与耐力',
    equipment: '风阻单车',
    goalTags: ['CARDIO', 'POWER'],
    coverImage: `${MOVEKIT_CDN}/images/assault-bike.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/assault-bike.mp4`,
    cues: [
      '座椅高度同样保持最低点膝盖微屈，握稳活动手杆。',
      '手脚同步交替发力，风扇转速越高阻力越大。',
      '间歇冲刺时保持核心紧绷，恢复期放慢踏频深呼吸。',
    ],
    mindMuscleCues: [
      '推杆和踩踏像联动齿轮一样同时输出。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '1分钟',
    defaultWeightKg: 0,
    restSeconds: 60,
  },
  {
    id: 'ex_rowing_machine_cardio',
    name: '划船机',
    category: 'CARDIO',
    targetMuscle: '心肺系统、上背部、臀腿',
    equipment: '风阻划船机',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/rowing-machine-steady-state.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/rowing-machine-steady-state.mp4`,
    cues: [
      '发力顺序为蹬腿 → 后倾 → 拉手；回程相反为送手 → 前倾 → 屈膝。',
      '背部保持平直中立，把手拉至下肋骨位置。',
      '保持稳定桨频，呼气发力回程吸气。',
    ],
    mindMuscleCues: [
      '把它当成坐姿蹬腿再接划船，约六成力量来自腿部。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '15分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },
  {
    id: 'ex_ski_erg',
    name: '滑雪机',
    category: 'CARDIO',
    targetMuscle: '心肺系统、背阔肌、核心',
    equipment: '滑雪机',
    goalTags: ['CARDIO', 'POWER'],
    coverImage: `${MOVEKIT_CDN}/images/ski-erg.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/ski-erg.mp4`,
    cues: [
      '双脚与肩同宽站在踏板上，双手握紧拉绳把手。',
      '利用屈髋和核心收紧带动双臂向下压拉至大腿两侧。',
      '回程伸臂并顺势起身蓄力，保持节奏流畅。',
    ],
    mindMuscleCues: [
      '用核心折叠的体重去“压”拉绳，而不只是手臂硬拽。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '1分钟',
    defaultWeightKg: 0,
    restSeconds: 60,
  },
  {
    id: 'ex_jump_rope',
    name: '跳绳',
    category: 'CARDIO',
    targetMuscle: '心肺系统、小腿肌群、全身协调',
    equipment: '跳绳',
    goalTags: ['CARDIO', 'POWER'],
    coverImage: `${MOVEKIT_CDN}/images/jump-rope.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/jump-rope.mp4`,
    cues: [
      '大臂贴近躯干，主要靠手腕画小圈摇绳。',
      '前脚掌轻快起跳与缓冲，每次离地约 2–3 厘米即可。',
      '保持核心微紧、目视前方，呼吸均匀有节奏。',
    ],
    mindMuscleCues: [
      '像踩在弹性地垫上轻快弹起，不要笨重砸地。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '2分钟',
    defaultWeightKg: 0,
    restSeconds: 45,
  },
  {
    id: 'ex_battle_ropes',
    name: '战绳',
    category: 'CARDIO',
    targetMuscle: '心肺系统、三角肌、核心',
    equipment: '战绳',
    goalTags: ['CARDIO', 'POWER'],
    coverImage: `${MOVEKIT_CDN}/images/battle-ropes.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/battle-ropes.mp4`,
    cues: [
      '呈半蹲稳定姿态，核心收紧、背部平直。',
      '双臂快速交替上下甩动，把波浪一直送到绳子末端。',
      '保持肩胛稳定不耸肩，动作期间均匀呼气吸气。',
    ],
    mindMuscleCues: [
      '用核心把双脚牢牢钉在地面，让波浪连续不断。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '30秒',
    defaultWeightKg: 0,
    restSeconds: 45,
  },
  {
    id: 'ex_mountain_climber',
    name: '登山跑',
    category: 'CARDIO',
    targetMuscle: '心肺系统、核心、屈髋肌',
    equipment: '自重',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/mountain-climber.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/mountain-climber.mp4`,
    cues: [
      '高平板撑起始，双手位于肩正下方，躯干呈直线。',
      '快速交替提膝靠向胸口，保持臀部不大幅上下跳动。',
      '呼吸短促有节奏，避免憋气。',
    ],
    mindMuscleCues: [
      '双手像推地板一样稳定支撑，腿部像在地面快速奔跑。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '40秒',
    defaultWeightKg: 0,
    restSeconds: 30,
  },
  {
    id: 'ex_high_knees',
    name: '高抬腿跑',
    category: 'CARDIO',
    targetMuscle: '心肺系统、屈髋肌、小腿肌群',
    equipment: '自重',
    goalTags: ['CARDIO', 'POWER'],
    coverImage: `${MOVEKIT_CDN}/images/high-knees-running.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/high-knees-running.mp4`,
    cues: [
      '原地保持躯干直立收紧核心，不向后仰腰。',
      '快速交替将大腿抬至接近水平，双臂协调前后摆动。',
      '前脚掌轻快落地，维持高步频。',
    ],
    mindMuscleCues: [
      '用腹部带动膝盖轻快上提，每一步都迅速离开地面。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '40秒',
    defaultWeightKg: 0,
    restSeconds: 30,
  },
  {
    id: 'ex_freestyle_swim',
    name: '自由泳',
    category: 'CARDIO',
    targetMuscle: '心肺系统、背阔肌、肩部与核心',
    equipment: '自重',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/freestyle-swim.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/freestyle-swim.mp4`,
    cues: [
      '身体保持水平流线型，核心轻收避免腰部下沉。',
      '手臂入水延伸后做高肘抱水与划水，配合身体微侧转。',
      '双腿从髋部带动轻松打水，每 2–3 次划臂侧头换气。',
    ],
    mindMuscleCues: [
      '像一把顺滑切开水面的刀，减少多余水花和阻力。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '30分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },

  // HIGH-FREQUENCY MISSING GYM & ATHLETIC EXERCISES (MoveKit CC BY 4.0)
  {
    id: 'ex_hammer_high_row',
    name: '悍马机高位划船',
    category: 'BACK',
    targetMuscle: '背阔肌上部、大圆肌、菱形肌',
    equipment: '悍马机',
    goalTags: ['HYPERTROPHY', 'MAX_STRENGTH'],
    coverImage: `${MOVEKIT_CDN}/images/hammer-strength-high-row.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/hammer-strength-high-row.mp4`,
    cues: [
      '调整座椅高度让胸部稳贴靠垫，双脚踩实踏板。',
      '沉肩后带动手肘向下向后拉动分动握把，避免耸肩。',
      '顶峰停顿 1 秒夹紧背阔肌，受控慢放回起始拉伸位。',
    ],
    mindMuscleCues: [
      '想象把两只手肘“往裤袋后方斜下拉”。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '10次',
    defaultWeightKg: 20,
    restSeconds: 75,
  },
  {
    id: 'ex_hammer_iso_row',
    name: '悍马机分动划船',
    category: 'BACK',
    targetMuscle: '背阔肌、中下斜方肌、菱形肌',
    equipment: '悍马机',
    goalTags: ['HYPERTROPHY', 'MAX_STRENGTH'],
    coverImage: `${MOVEKIT_CDN}/images/hammer-strength-iso-lateral-row.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/hammer-strength-iso-lateral-row.mp4`,
    cues: [
      '胸口紧贴前靠垫，双手对握或正握左右独立握把。',
      '肩胛先微后收再顺势水平后拉，可双侧同步或单侧交替。',
      '控制离心回放，保持背部持续张力。',
    ],
    mindMuscleCues: [
      '用两侧肩胛骨去“夹紧脊柱中线”，减少手臂硬拽。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '10次',
    defaultWeightKg: 25,
    restSeconds: 75,
  },
  {
    id: 'ex_machine_chest_press',
    name: '坐姿器械推胸',
    category: 'CHEST',
    targetMuscle: '胸大肌、三角肌前束、肱三头肌',
    equipment: '推胸机',
    goalTags: ['HYPERTROPHY', 'MAX_STRENGTH'],
    coverImage: `${MOVEKIT_CDN}/images/machine-chest-press.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/machine-chest-press.mp4`,
    cues: [
      '座椅调至握把对齐胸肌中下部，肩胛骨后收下沉贴稳靠背。',
      '呼气平稳向前推出，手肘微留缓冲不超伸锁死。',
      '缓慢放回 2 秒，感受胸肌充分拉开。',
    ],
    mindMuscleCues: [
      '不要只想伸直手肘，而是把两侧大臂向胸前中间靠拢。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '10次',
    defaultWeightKg: 25,
    restSeconds: 75,
  },
  {
    id: 'ex_incline_machine_chest_press',
    name: '上斜器械推胸',
    category: 'CHEST',
    targetMuscle: '胸大肌上部、三角肌前束、肱三头肌',
    equipment: '悍马机',
    goalTags: ['HYPERTROPHY', 'MAX_STRENGTH'],
    coverImage: `${MOVEKIT_CDN}/images/incline-machine-chest-press.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/incline-machine-chest-press.mp4`,
    cues: [
      '调整座椅使握把与上胸锁骨下方齐平，双脚踩稳地面。',
      '沿固定斜上轨迹呼气推出，全程保持肩胛下沉不耸肩。',
      '受控放回至上胸有明显牵拉感再推起。',
    ],
    mindMuscleCues: [
      '把注意力放在锁骨下方的上胸束，向前上方挤拢大臂。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '10次',
    defaultWeightKg: 20,
    restSeconds: 75,
  },
  {
    id: 'ex_sumo_deadlift',
    name: '相扑硬拉',
    category: 'GLUTES',
    targetMuscle: '臀大肌、内收肌、腘绳肌、股四头肌',
    equipment: '杠铃',
    goalTags: ['MAX_STRENGTH', 'HYPERTROPHY'],
    coverImage: `${MOVEKIT_CDN}/images/sumo-deadlift.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/sumo-deadlift.mp4`,
    cues: [
      '宽站距约 1.5–2 倍肩宽，脚尖外展 30°–45°，双膝对准脚尖方向。',
      '双手窄握位于两腿内侧，拉紧杠铃收紧背阔肌并挺胸。',
      '双脚向外撑地发力启动，杠铃贴紧小腿与大腿上拉至髋部锁直。',
    ],
    mindMuscleCues: [
      '想象双脚把地板“向左右两边撕开”，顺势把髋部送向杠铃。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '5次',
    defaultWeightKg: 60,
    restSeconds: 150,
  },
  {
    id: 'ex_pendlay_row',
    name: '潘德雷划船',
    category: 'BACK',
    targetMuscle: '上背、背阔肌、核心与爆发拉',
    equipment: '杠铃',
    goalTags: ['MAX_STRENGTH', 'POWER'],
    coverImage: `${MOVEKIT_CDN}/images/pendlay-row.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/pendlay-row.mp4`,
    cues: [
      '每次都从地面静止位置起拉，躯干几乎平行地面且背部平直。',
      '核心绷紧，爆发性地将杠铃快速拉向胸骨下缘。',
      '受控将杠铃放回地面完全停稳，重置背压再做下一次。',
    ],
    mindMuscleCues: [
      '像把地板上的杠铃“狠狠撞向上腹”，全程保持躯干不弹起借力。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '5次',
    defaultWeightKg: 40,
    restSeconds: 120,
  },
  {
    id: 'ex_box_squat',
    name: '箱式深蹲',
    category: 'LEGS',
    targetMuscle: '股四头肌、臀大肌、后链爆发启动',
    equipment: '杠铃',
    goalTags: ['MAX_STRENGTH', 'POWER'],
    coverImage: `${MOVEKIT_CDN}/images/barbell-box-squats.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/barbell-box-squats.mp4`,
    cues: [
      '跳箱置于身后约大腿平行高度，屈髋向后受控坐上箱面。',
      '短暂卸掉腿部弹性但保持核心与上背绷紧，不圆腰松懈。',
      '双脚狠蹬地面爆发式垂直起身。',
    ],
    mindMuscleCues: [
      '启动瞬间把膝盖向外打开，像炮弹一样从静止箱面弹起。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '5次',
    defaultWeightKg: 50,
    restSeconds: 120,
  },
  {
    id: 'ex_sled_push',
    name: '雪橇推',
    category: 'LEGS',
    targetMuscle: '股四头肌、臀大肌、心肺爆发力',
    equipment: '雪橇机',
    goalTags: ['POWER', 'CARDIO'],
    coverImage: `${MOVEKIT_CDN}/images/sled-push.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/sled-push.mp4`,
    cues: [
      '双手推住立柱，手臂伸直或微屈锁定肩胛，身体约 45° 前倾。',
      '保持脊柱中立、核心紧收，低重心快步交替蹬地推进。',
      '每步尽量充分伸髋伸膝，不踮脚打滑。',
    ],
    mindMuscleCues: [
      '想象双腿像活塞一样“把地面往身后猛踹”。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '20米',
    defaultWeightKg: 40,
    restSeconds: 90,
  },
  {
    id: 'ex_sled_pull',
    name: '雪橇拉',
    category: 'LEGS',
    targetMuscle: '股四头肌、臀腿后链、抓握与心肺',
    equipment: '雪橇机',
    goalTags: ['POWER', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/sled-pull.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/sled-pull.mp4`,
    cues: [
      '面对雪橇握紧拉带或绳索，屈膝沉髋压低重心。',
      '靠腿部交替后退蹬地拖动雪橇，保持腰背平直不弓腰。',
      '步伐匀速有力，呼吸保持连续。',
    ],
    mindMuscleCues: [
      '把膝盖稳稳向前伸展推地，手臂只做连接挂钩。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 4,
    defaultReps: '20米',
    defaultWeightKg: 35,
    restSeconds: 90,
  },
  {
    id: 'ex_bird_dog',
    name: '鸟狗式',
    category: 'CORE',
    targetMuscle: '腹横肌、竖脊肌、臀大肌稳定性',
    equipment: '自重',
    goalTags: ['MOBILITY', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/bird-dog.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/bird-dog.mp4`,
    cues: [
      '四足跪姿，双手在肩正下方，双膝在髋正下方。',
      '呼气同时慢速向前伸展左手、向后伸展右腿至与躯干平齐。',
      '顶峰停顿 2 秒，保持骨盆水平不塌腰不翻髋，再换边。',
    ],
    mindMuscleCues: [
      '想象后腰放着一杯水，整组动作尽量不让水面晃洒。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '10次',
    defaultWeightKg: 0,
    restSeconds: 30,
  },
  {
    id: 'ex_russian_twist',
    name: '俄罗斯转体',
    category: 'CORE',
    targetMuscle: '腹内外斜肌、腹直肌',
    equipment: '自重',
    goalTags: ['ENDURANCE', 'HYPERTROPHY'],
    coverImage: `${MOVEKIT_CDN}/images/bodyweight-russian-twist.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/bodyweight-russian-twist.mp4`,
    cues: [
      '坐姿屈膝，上身挺胸微后倾约 45°，核心紧收稳定腰椎。',
      '双手合十在胸前，带动整个胸廓与双肩左右旋转，不只甩手臂。',
      '保持下肢稳定不随躯干左右晃动，均匀呼气吸气。',
    ],
    mindMuscleCues: [
      '用肋骨去主动“寻找对侧骨盆”，感受侧腹收紧。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '16次',
    defaultWeightKg: 0,
    restSeconds: 45,
  },
  {
    id: 'ex_cossack_squat',
    name: '哥萨克深蹲',
    category: 'LEGS',
    targetMuscle: '内收肌、臀大肌、股四头肌与髋活动度',
    equipment: '自重',
    goalTags: ['MOBILITY', 'HYPERTROPHY'],
    coverImage: `${MOVEKIT_CDN}/images/cossack-squat.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/cossack-squat.mp4`,
    cues: [
      '超宽站距站立，重心向一侧屈髋屈膝下蹲，另一侧腿保持伸直且脚尖上勾。',
      '支撑脚全脚掌踩稳地面，尽量保持胸口立直不圆背。',
      '底部感受大腿内侧拉伸，稳控推起回到中间再换另一侧。',
    ],
    mindMuscleCues: [
      '像横向滑行一样把臀部压向支撑侧脚后跟。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '10次',
    defaultWeightKg: 0,
    restSeconds: 45,
  },
  {
    id: 'ex_burpee',
    name: '自重波比跳',
    category: 'CARDIO',
    targetMuscle: '心肺系统、全身爆发与耐力',
    equipment: '自重',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/burpee.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/burpee.mp4`,
    cues: [
      '站姿下蹲双手撑地，双脚向后轻跳成高平板撑。',
      '保持核心紧绷不塌腰，可按体能完成俯卧撑或直接收脚。',
      '双脚向前跳回手旁后垂直轻跳击掌，柔和缓冲接下一次。',
    ],
    mindMuscleCues: [
      '保持连贯节奏，宁可放慢速度也不要憋气或砸腰。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 3,
    defaultReps: '12次',
    defaultWeightKg: 0,
    restSeconds: 60,
  },
  {
    id: 'ex_breaststroke_swim',
    name: '蛙泳',
    category: 'CARDIO',
    targetMuscle: '心肺系统、内收肌、胸肩背协调',
    equipment: '自重',
    goalTags: ['CARDIO', 'ENDURANCE'],
    coverImage: `${MOVEKIT_CDN}/images/breaststroke-swim.webp`,
    videoUrl: `${MOVEKIT_CDN}/videos/breaststroke-swim.mp4`,
    cues: [
      '遵循划手抬头吸气 → 伸臂收腿 → 蹬夹腿滑行的清晰节奏。',
      '蹬腿时脚掌外翻向后外侧蹬夹，充分体会滑行省力阶段。',
      '保持肩颈放松，呼吸深长平稳。',
    ],
    mindMuscleCues: [
      '每次蹬夹后让身体像鱼一样顺势往前滑行一拍再接下次划水。',
    ],
    notes: '3D 演示视频来源：hasaneyldrm/exercises-dataset（© MoveKit，CC BY 4.0）',
    defaultSets: 1,
    defaultReps: '30分钟',
    defaultWeightKg: 0,
    restSeconds: 0,
  },
];
