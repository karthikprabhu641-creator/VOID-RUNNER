export type AudioCategory = 'master' | 'music' | 'sfx' | 'environment' | 'ui';
export type AudioPriority = 'low' | 'normal' | 'high';

export interface AudioSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  environmentVolume: number;
  uiVolume: number;
  masterMuted: boolean;
  musicMuted: boolean;
  sfxMuted: boolean;
  uiMuted: boolean;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  masterVolume: 0.8,
  musicVolume: 0.55,
  sfxVolume: 0.72,
  environmentVolume: 0.48,
  uiVolume: 0.62,
  masterMuted: false,
  musicMuted: false,
  sfxMuted: false,
  uiMuted: false,
};
