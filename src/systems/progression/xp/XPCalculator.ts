import { xpRequiredForLevel } from './LevelConfig';
import type { PlayerProfile } from '../PlayerProfile';
import type { LevelProgress } from '../PlayerProgress';

export function getLevelProgress(profile: PlayerProfile): LevelProgress {
  const required = xpRequiredForLevel(profile.level);
  return {
    level: profile.level,
    currentXP: profile.currentXP,
    xpRequired: required,
    totalXP: profile.totalXP,
    progressRatio: Math.max(0, Math.min(1, profile.currentXP / required)),
  };
}
