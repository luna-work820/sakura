import { PlanDay, WorkoutLog } from '../types';

export interface DayColorScheme {
  key: string;
  label: string;
  kaomoji: string;
  miniKaomoji: string;
  cardUrl: string;
  heroUrl: string;
  heroObjectPosition: string;
  heroTranslateY?: string;
  bgTop: string;
  bgMid: string;
  accent: string;
  muted: string;
  divider: string;
  pillTint: string;
  imageUrl?: string;    // Transparent character/flower illustration for card bottom 3/4
  surface: string;      // Translucent GlassCard tint extracted from image palette
  surfaceAlt: string;   // Lighter soft tint for chips / modal headers
  border: string;       // Subtle 0.5px accent border
  solid: string;        // Accent solid color for charts / active states
  gradient: string;     // Translucent tinted liquid glass button gradient
  text: string;         // High-contrast accessible text matching theme hue
  shadow: string;       // Soft ambient glow tint
}

// 8 Clear Card & Hero color schemes synchronized with uploaded tarot cards & hero illustrations
export const CARD_IMAGE_PALETTE: DayColorScheme[] = [
  {
    key: 'tarot_1',
    label: '星樱',
    kaomoji: '✨',
    miniKaomoji: '星',
    cardUrl: '/assets/tarot/tarot_1.webp',
    heroUrl: '/assets/tarot/hero_1.webp',
    heroObjectPosition: '50% 24%',
    bgTop: '#FCF2F4',
    bgMid: '#FDF8F7',
    accent: '#9E2B42',
    muted: '#7B5F65',
    divider: 'rgba(158, 43, 66, 0.14)',
    pillTint: 'rgba(252, 242, 244, 0.72)',
    imageUrl: '/assets/tarot/stamp_v2_1.webp',
    surface: 'rgba(196, 60, 84, 0.22)',
    surfaceAlt: 'rgba(253, 241, 243, 0.84)',
    border: 'rgba(196, 60, 84, 0.40)',
    solid: '#C43C54',
    gradient: 'linear-gradient(135deg, rgba(229, 169, 59, 0.92), rgba(196, 60, 84, 0.95))',
    text: '#8D2338',
    shadow: 'rgba(196, 60, 84, 0.28)',
  },
  {
    key: 'tarot_2',
    label: '水樱',
    kaomoji: '🫧',
    miniKaomoji: '水',
    cardUrl: '/assets/tarot/tarot_3.webp',
    heroUrl: '/assets/tarot/hero_2.webp',
    heroObjectPosition: '50% 22%',
    bgTop: '#E2F3F7',
    bgMid: '#F2F9FB',
    accent: '#17607A',
    muted: '#50727E',
    divider: 'rgba(23, 96, 122, 0.14)',
    pillTint: 'rgba(226, 243, 247, 0.72)',
    imageUrl: '/assets/tarot/stamp_v2_2.webp',
    surface: 'rgba(90, 196, 222, 0.22)',
    surfaceAlt: 'rgba(229, 245, 250, 0.84)',
    border: 'rgba(58, 167, 199, 0.40)',
    solid: '#3AA7C7',
    gradient: 'linear-gradient(135deg, rgba(128, 212, 234, 0.92), rgba(58, 167, 199, 0.95))',
    text: '#17607A',
    shadow: 'rgba(58, 167, 199, 0.28)',
  },
  {
    key: 'tarot_3',
    label: '森樱',
    kaomoji: '🌿',
    miniKaomoji: '森',
    cardUrl: '/assets/tarot/tarot_4.webp',
    heroUrl: '/assets/tarot/hero_3.webp',
    heroObjectPosition: '50% 24%',
    bgTop: '#ECF7F0',
    bgMid: '#F6FBF7',
    accent: '#236B42',
    muted: '#587464',
    divider: 'rgba(35, 107, 66, 0.14)',
    pillTint: 'rgba(236, 247, 240, 0.72)',
    imageUrl: '/assets/tarot/stamp_v2_3.webp',
    surface: 'rgba(138, 206, 132, 0.24)',
    surfaceAlt: 'rgba(236, 248, 239, 0.84)',
    border: 'rgba(94, 163, 93, 0.40)',
    solid: '#5EA35D',
    gradient: 'linear-gradient(135deg, rgba(168, 220, 156, 0.92), rgba(94, 163, 93, 0.95))',
    text: '#236B42',
    shadow: 'rgba(94, 163, 93, 0.28)',
  },
  {
    key: 'tarot_4',
    label: '书樱',
    kaomoji: '📖',
    miniKaomoji: '书',
    cardUrl: '/assets/tarot/tarot_6.webp',
    heroUrl: '/assets/tarot/hero_4.webp',
    heroObjectPosition: '50% 28%',
    bgTop: '#F9F3E7',
    bgMid: '#FCF9F3',
    accent: '#8A5A19',
    muted: '#746753',
    divider: 'rgba(138, 90, 25, 0.14)',
    pillTint: 'rgba(249, 243, 231, 0.72)',
    imageUrl: '/assets/tarot/stamp_v2_4.webp',
    surface: 'rgba(205, 148, 64, 0.22)',
    surfaceAlt: 'rgba(252, 246, 232, 0.84)',
    border: 'rgba(185, 124, 40, 0.40)',
    solid: '#B97C28',
    gradient: 'linear-gradient(135deg, rgba(235, 194, 114, 0.92), rgba(185, 124, 40, 0.95))',
    text: '#7A4F14',
    shadow: 'rgba(185, 124, 40, 0.28)',
  },
  {
    key: 'tarot_5',
    label: '花樱',
    kaomoji: '🌸',
    miniKaomoji: '花',
    cardUrl: '/assets/tarot/tarot_2.webp',
    heroUrl: '/assets/tarot/hero_5.webp',
    heroObjectPosition: '50% 42%',
    heroTranslateY: '-7%',
    bgTop: '#FCECF3',
    bgMid: '#FCF5F8',
    accent: '#A02658',
    muted: '#7B5F6B',
    divider: 'rgba(160, 38, 88, 0.14)',
    pillTint: 'rgba(252, 236, 243, 0.72)',
    imageUrl: '/assets/tarot/stamp_v2_5.webp',
    surface: 'rgba(213, 105, 137, 0.22)',
    surfaceAlt: 'rgba(252, 236, 243, 0.84)',
    border: 'rgba(213, 105, 137, 0.40)',
    solid: '#D56989',
    gradient: 'linear-gradient(135deg, rgba(234, 156, 175, 0.92), rgba(213, 105, 137, 0.95))',
    text: '#882E4C',
    shadow: 'rgba(213, 105, 137, 0.28)',
  },
  {
    key: 'tarot_6',
    label: '汐樱',
    kaomoji: '🌊',
    miniKaomoji: '汐',
    cardUrl: '/assets/tarot/tarot_5.webp',
    heroUrl: '/assets/tarot/hero_6.webp',
    heroObjectPosition: '50% 44%',
    bgTop: '#E6F2FA',
    bgMid: '#F3F8FC',
    accent: '#1D5776',
    muted: '#567181',
    divider: 'rgba(29, 87, 118, 0.14)',
    pillTint: 'rgba(230, 242, 250, 0.72)',
    imageUrl: '/assets/tarot/stamp_v2_6.webp',
    surface: 'rgba(44, 124, 164, 0.22)',
    surfaceAlt: 'rgba(232, 244, 250, 0.84)',
    border: 'rgba(44, 124, 164, 0.42)',
    solid: '#2C7CA4',
    gradient: 'linear-gradient(135deg, rgba(110, 184, 222, 0.92), rgba(44, 124, 164, 0.95))',
    text: '#1D5776',
    shadow: 'rgba(44, 124, 164, 0.28)',
  },
  {
    key: 'tarot_7',
    label: '莲樱',
    kaomoji: '🪷',
    miniKaomoji: '莲',
    cardUrl: '/assets/tarot/tarot_7.webp',
    heroUrl: '/assets/tarot/hero_7.webp',
    heroObjectPosition: '50% 32%',
    bgTop: '#E8F6F4',
    bgMid: '#F4FAF9',
    accent: '#23665F',
    muted: '#577370',
    divider: 'rgba(35, 102, 95, 0.14)',
    pillTint: 'rgba(232, 246, 244, 0.72)',
    imageUrl: '/assets/tarot/stamp_v2_7.webp',
    surface: 'rgba(72, 159, 149, 0.22)',
    surfaceAlt: 'rgba(234, 248, 246, 0.84)',
    border: 'rgba(72, 159, 149, 0.42)',
    solid: '#489F95',
    gradient: 'linear-gradient(135deg, rgba(136, 212, 202, 0.92), rgba(72, 159, 149, 0.95))',
    text: '#23665F',
    shadow: 'rgba(72, 159, 149, 0.28)',
  },
  {
    key: 'tarot_8',
    label: '雪樱',
    kaomoji: '❄️',
    miniKaomoji: '雪',
    cardUrl: '/assets/tarot/tarot_8.webp',
    heroUrl: '/assets/bg/bg_1.webp',
    heroObjectPosition: '50% 24%',
    bgTop: '#EEF6FC',
    bgMid: '#F6FAFE',
    accent: '#00749E',
    muted: '#526E80',
    divider: 'rgba(0, 116, 158, 0.14)',
    pillTint: 'rgba(238, 246, 252, 0.72)',
    imageUrl: '/assets/tarot/stamp_2.webp',
    surface: 'rgba(110, 184, 228, 0.22)',
    surfaceAlt: 'rgba(238, 247, 254, 0.86)',
    border: 'rgba(92, 168, 218, 0.42)',
    solid: '#3B96C8',
    gradient: 'linear-gradient(135deg, rgba(146, 210, 245, 0.92), rgba(59, 150, 200, 0.95))',
    text: '#00749E',
    shadow: 'rgba(59, 150, 200, 0.28)',
  },
];

// Keep DAY_COLOR_PALETTE exported for existing components; maps cleanly to the 8 tarot themes
export const DAY_COLOR_PALETTE: DayColorScheme[] = CARD_IMAGE_PALETTE;

const LEGACY_KEY_MAP: Record<string, string> = {
  snow: 'tarot_8',
  plum: 'tarot_2',
  orange: 'tarot_2',
  blue: 'tarot_3',
  teal: 'tarot_3',
  star: 'tarot_4',
  grass: 'tarot_4',
  amber: 'tarot_4',
  heart: 'tarot_5',
  crimson: 'tarot_5',
  nurse: 'tarot_6',
  alice: 'tarot_7',
  iris: 'tarot_7',
};

export function getDayColorScheme(colorKeyOrIndex?: string | number): DayColorScheme {
  if (typeof colorKeyOrIndex === 'string') {
    const mapped = LEGACY_KEY_MAP[colorKeyOrIndex] || colorKeyOrIndex;
    const found = DAY_COLOR_PALETTE.find((c) => c.key === mapped);
    if (found) return found;
  }
  const idx = typeof colorKeyOrIndex === 'number' && colorKeyOrIndex >= 0 ? colorKeyOrIndex : 0;
  return DAY_COLOR_PALETTE[idx % DAY_COLOR_PALETTE.length];
}

export function findPresetSchemeByImageUrl(imageUrl?: string): DayColorScheme | undefined {
  if (!imageUrl) return undefined;
  const clean = imageUrl.trim();
  return CARD_IMAGE_PALETTE.find(
    (c) => c.cardUrl === clean || c.heroUrl === clean
  );
}

export function getNextDayColorKey(existingDays: PlanDay[]): string {
  const used = new Set(existingDays.map((d) => LEGACY_KEY_MAP[d.colorKey || ''] || d.colorKey).filter(Boolean));
  const unused = DAY_COLOR_PALETTE.find((c) => !used.has(c.key));
  if (unused) return unused.key;
  return DAY_COLOR_PALETTE[existingDays.length % DAY_COLOR_PALETTE.length].key;
}

/**
 * Extracts a concise 2-3 character project label for calendar grid cells
 */
export function getDayShortProjectLabel(dayName: string): string {
  if (!dayName) return '训练';
  const parts = dayName.split(/[—\-]/);
  const focusPart = (parts.length > 1 ? parts.slice(1).join('') : dayName)
    .replace(/Day\s*\d+/i, '')
    .replace(/[\s/·•]+/g, '')
    .trim();

  if (!focusPart) return '训练';
  if (focusPart.includes('拉') && focusPart.includes('背')) return '拉背';
  if (focusPart.includes('推') && focusPart.includes('胸')) return '胸肩';
  if (focusPart.includes('抗旋转') || focusPart.includes('核心')) return '核心';
  if (focusPart.includes('休息') || focusPart.includes('恢复')) return '恢复';
  return focusPart.slice(0, 2);
}

/**
 * Resolves the color scheme for a workout log based on its dayId, dayColorKey, or matching plan day
 */
export function resolveLogDayColor(
  log: WorkoutLog,
  planDays: PlanDay[] = []
): DayColorScheme {
  if (log.dayColorKey) {
    return getDayColorScheme(log.dayColorKey);
  }

  if (log.dayId) {
    const idx = planDays.findIndex((d) => d.id === log.dayId);
    if (idx >= 0) {
      return getDayColorScheme(planDays[idx].colorKey ?? idx);
    }
  }

  const logNameNorm = (log.dayName || '').trim().toLowerCase();
  const matchedIdx = planDays.findIndex((d) => {
    const dNorm = d.dayName.trim().toLowerCase();
    if (dNorm === logNameNorm) return true;
    const prefix = dNorm.split('—')[0].trim();
    return Boolean(prefix && logNameNorm.startsWith(prefix));
  });

  if (matchedIdx >= 0) {
    return getDayColorScheme(planDays[matchedIdx].colorKey ?? matchedIdx);
  }

  let hash = 0;
  for (let i = 0; i < logNameNorm.length; i++) {
    hash = (hash * 31 + logNameNorm.charCodeAt(i)) >>> 0;
  }
  return DAY_COLOR_PALETTE[hash % DAY_COLOR_PALETTE.length];
}
