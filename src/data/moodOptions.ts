import { WorkoutMood } from '../types';

export interface MoodOption {
  id: WorkoutMood;
  kaomoji: string;
  label: string;
}

export const MOOD_OPTIONS: MoodOption[] = [
  { id: 'VIBRANT', kaomoji: '(๑•̀ㅂ•́)و✧', label: '活力满满' },
  { id: 'GRACEFUL', kaomoji: '( ˘͈ ᵕ ˘͈ )', label: '优雅从容' },
  { id: 'CHALLENGED', kaomoji: '(ง •̀_•́)ง', label: '酸胀突破' },
  { id: 'TIRED', kaomoji: '( ˘ω˘ )zzZ', label: '略感疲惫' },
];

export function getMoodKaomoji(mood?: WorkoutMood): string {
  const found = MOOD_OPTIONS.find((item) => item.id === mood);
  return found ? found.kaomoji : MOOD_OPTIONS[0].kaomoji;
}
