import type { RunResult } from '../../gameModes/RunSessionManager';
import type { PlayerProfile } from '../PlayerProfile';
import type { Achievement } from './Achievement';

export class AchievementTracker {
  public getUnlocked(achievement: Achievement, profile: PlayerProfile, lastResult?: RunResult): boolean {
    return achievement.isUnlocked(profile, lastResult);
  }
}
