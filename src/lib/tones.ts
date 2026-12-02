export type Tone =
  | 'Casual'
  | 'Funny'
  | 'Flirty'
  | 'Confident'
  | 'Supportive'
  | 'Serious';

export interface ToneStyle {
  id: Tone;
  label: string;
  emoji: string;
  description: string;
}

export const TONES: ToneStyle[] = [
  { id: 'Casual', label: 'Casual', emoji: '😊', description: 'Relaxed and friendly' },
  { id: 'Funny', label: 'Funny', emoji: '😂', description: 'Playful with humor' },
  { id: 'Flirty', label: 'Flirty', emoji: '😏', description: 'Charming and warm' },
  { id: 'Confident', label: 'Confident', emoji: '💪', description: 'Bold and direct' },
  { id: 'Supportive', label: 'Supportive', emoji: '🤝', description: 'Caring and encouraging' },
  { id: 'Serious', label: 'Serious', emoji: '🎯', description: 'Thoughtful and clear' },
];
