import type { RunResult } from '../../gameModes/RunSessionManager';
import type { PlayerProfileManager } from '../PlayerProfileManager';
import { ACHIEVEMENT_REGISTRY } from './AchievementRegistry';
import { AchievementTracker } from './AchievementTracker';
import type { Achievement } from './Achievement';

export class AchievementManager {
  private readonly tracker = new AchievementTracker();

  constructor(private readonly profileManager: PlayerProfileManager) {}

  public check(lastResult?: RunResult): Achievement[] {
    const profile = this.profileManager.getProfile();
    const unlocked: Achievement[] = [];
    for (const achievement of ACHIEVEMENT_REGISTRY) {
      const stored = profile.achievements[achievement.id];
      if (stored?.unlocked) {
        continue;
      }
      if (!this.tracker.getUnlocked(achievement, profile, lastResult)) {
        continue;
      }
      profile.achievements[achievement.id] = {
        unlocked: true,
        unlockedAt: new Date().toISOString(),
      };
      profile.totalAchievementsUnlocked++;
      const rewardId = `achievement:${achievement.id}`;
      this.profileManager.recordReward(rewardId, achievement.name, achievement.xpReward, achievement.coinReward);
      this.profileManager.grantXP(achievement.xpReward, achievement.name);
      this.profileManager.grantCoins(achievement.coinReward, rewardId, achievement.name);
      this.profileManager.emit({ type: 'achievement', achievementId: achievement.id, name: achievement.name });
      unlocked.push(achievement);
    }
    return unlocked;
  }

  public getDefinitions(): readonly Achievement[] {
    return ACHIEVEMENT_REGISTRY;
  }
}
