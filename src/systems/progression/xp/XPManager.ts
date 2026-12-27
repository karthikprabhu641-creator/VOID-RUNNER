import type { PlayerProfile } from '../PlayerProfile';
import { xpRequiredForLevel } from './LevelConfig';

export interface XPGrantResult {
  readonly oldLevel: number;
  readonly newLevel: number;
  readonly levelsGained: number;
}

export class XPManager {
  public grant(profile: PlayerProfile, amount: number): XPGrantResult {
    if (!Number.isSafeInteger(amount) || amount < 0) {
      throw new Error('XP rewards must be non-negative safe integers.');
    }
    const oldLevel = profile.level;
    profile.totalXP += amount;
    profile.currentXP += amount;
    while (profile.currentXP >= xpRequiredForLevel(profile.level)) {
      profile.currentXP -= xpRequiredForLevel(profile.level);
      profile.level++;
    }
    return {
      oldLevel,
      newLevel: profile.level,
      levelsGained: profile.level - oldLevel,
    };
  }
}
