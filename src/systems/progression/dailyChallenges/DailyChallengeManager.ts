import type { RunResult } from '../../gameModes/RunSessionManager';
import type { PlayerProfileManager } from '../PlayerProfileManager';
import type { DailyChallenge } from './DailyChallenge';
import { DAILY_CHALLENGE_REGISTRY } from './DailyChallengeRegistry';
import { getLocalDateKey } from './DailyChallengeConfig';

function seededIndex(seed: number, count: number): number {
  return Math.abs(seed * 1103515245 + 12345) % count;
}

export class DailyChallengeManager {
  constructor(private readonly profileManager: PlayerProfileManager) {
    this.ensureToday();
  }

  public ensureToday(): void {
    const date = getLocalDateKey();
    const profile = this.profileManager.getProfile();
    if (profile.dailyChallenges.length > 0 && profile.dailyChallenges.every((item) => item.date === date)) {
      return;
    }
    const seed = Number(date.replaceAll('-', ''));
    const first = seededIndex(seed, DAILY_CHALLENGE_REGISTRY.length);
    let second = seededIndex(seed + 1, DAILY_CHALLENGE_REGISTRY.length);
    let third = seededIndex(seed + 2, DAILY_CHALLENGE_REGISTRY.length);
    if (second === first) second = (second + 1) % DAILY_CHALLENGE_REGISTRY.length;
    if (third === first || third === second) third = (third + 1) % DAILY_CHALLENGE_REGISTRY.length;
    profile.dailyChallenges = [first, second, third].map((index) => {
      const challenge = DAILY_CHALLENGE_REGISTRY[index];
      return { id: challenge.id, date, progress: 0, complete: false, rewarded: false };
    });
  }

  public update(result: RunResult): void {
    this.ensureToday();
    const date = getLocalDateKey();
    const profile = this.profileManager.getProfile();
    for (const progress of profile.dailyChallenges) {
      if (progress.date !== date || progress.rewarded) continue;
      const challenge = DAILY_CHALLENGE_REGISTRY.find((item) => item.id === progress.id);
      if (!challenge) continue;
      let increment = 0;
      switch (challenge.type) {
        case 'distance': increment = result.stats.distance; break;
        case 'obstacles': increment = result.stats.obstaclesAvoided; break;
        case 'jumps': increment = result.stats.jumps; break;
        case 'slides': increment = result.stats.slides; break;
        case 'survival': increment = result.stats.survivalTime; break;
        case 'mission': increment = result.outcome === 'completed' && profile.claimedMissionIds.length > 0 ? 1 : 0; break;
        case 'world': increment = challenge.worldId === result.stats.worldId ? 1 : 0; break;
      }
      progress.progress = Math.min(challenge.target, progress.progress + increment);
      progress.complete = progress.progress >= challenge.target;
      if (progress.complete) {
        const rewardId = `daily:${date}:${challenge.id}`;
        if (!profile.rewardHistory.some((entry) => entry.id === rewardId)) {
          profileManagerRecord(this.profileManager, profile, rewardId, challenge);
        }
      }
    }
  }

  public getChallenges(): readonly (DailyChallenge & { readonly progress: number; readonly complete: boolean; readonly rewarded: boolean })[] {
    this.ensureToday();
    const profile = this.profileManager.getProfile();
    return profile.dailyChallenges.map((progress) => {
      const definition = DAILY_CHALLENGE_REGISTRY.find((item) => item.id === progress.id);
      return definition ? { ...definition, progress: progress.progress, complete: progress.complete, rewarded: progress.rewarded } : undefined;
    }).filter((item): item is DailyChallenge & { progress: number; complete: boolean; rewarded: boolean } => Boolean(item));
  }
}

function profileManagerRecord(profileManager: PlayerProfileManager, profile: ReturnType<PlayerProfileManager['getProfile']>, rewardId: string, challenge: DailyChallenge): void {
  profileManager.recordReward(rewardId, challenge.title, challenge.xpReward, challenge.coinReward);
  profileManager.grantXP(challenge.xpReward, challenge.title);
  profileManager.grantCoins(challenge.coinReward, rewardId, challenge.title);
  const progress = profile.dailyChallenges.find((item) => item.id === challenge.id);
  if (progress) progress.rewarded = true;
  profileManager.emit({ type: 'daily', challengeId: challenge.id });
}
