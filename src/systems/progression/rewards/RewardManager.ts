import type { RunResult } from '../../gameModes/RunSessionManager';
import type { MissionConfig } from '../../missions/MissionConfig';
import type { ChallengeConfig } from '../../challenges/ChallengeConfig';
import type { PlayerProfileManager } from '../PlayerProfileManager';
import { XP_REWARDS, COIN_REWARDS } from '../ProgressionConfig';
import { RewardValidator } from './RewardValidator';
import { RewardQueue } from './RewardQueue';

export class RewardManager {
  public readonly queue = new RewardQueue();
  private readonly validator = new RewardValidator();

  constructor(private readonly profileManager: PlayerProfileManager) {}

  public rewardRun(result: RunResult): void {
    const profile = this.profileManager.getProfile();
    profile.statistics.totalRuns++;
    profile.statistics.totalDistance += result.stats.distance;
    profile.statistics.totalSurvivalTime += result.stats.survivalTime;
    profile.statistics.totalObstaclesAvoided += result.stats.obstaclesAvoided;
    profile.statistics.totalJumps += result.stats.jumps;
    profile.statistics.totalSlides += result.stats.slides;
    profile.statistics.totalLaneChanges += result.stats.laneChanges;
    profile.statistics.bestDistance = Math.max(profile.statistics.bestDistance, result.stats.distance);
    profile.statistics.bestSurvivalTime = Math.max(profile.statistics.bestSurvivalTime, result.stats.survivalTime);
    profile.statistics.worldRuns[result.stats.worldId]++;
    profile.statistics.worldDistance[result.stats.worldId] += result.stats.distance;

    const runId = `run:${Date.now()}:${result.stats.worldId}:${Math.round(result.stats.distance)}`;
    const xp = XP_REWARDS.runComplete;
    const coins = COIN_REWARDS.runComplete;
    this.distribute(runId, 'Run complete', xp, coins);

    const milestoneCount = Math.floor(result.stats.distance / 500);
    if (milestoneCount > 0) {
      const milestoneXp = milestoneCount * XP_REWARDS.distanceMilestonePer500;
      const milestoneCoins = milestoneCount * COIN_REWARDS.distanceMilestonePer500;
      this.distribute(`${runId}:distance`, 'Distance milestones', milestoneXp, milestoneCoins);
    }
  }

  public rewardMission(mission: MissionConfig): void {
    const profile = this.profileManager.getProfile();
    if (profile.claimedMissionIds.includes(mission.id)) {
      return;
    }
    profile.claimedMissionIds.push(mission.id);
    profile.statistics.totalMissionsCompleted++;
    const rewardMap = {
      Easy: [XP_REWARDS.missionEasy, COIN_REWARDS.missionEasy],
      Medium: [XP_REWARDS.missionMedium, COIN_REWARDS.missionMedium],
      Hard: [XP_REWARDS.missionHard, COIN_REWARDS.missionHard],
      Extreme: [XP_REWARDS.missionExtreme, COIN_REWARDS.missionExtreme],
    } as const;
    const [xp, coins] = rewardMap[mission.difficulty];
    this.distribute(`mission:${mission.id}`, mission.name, xp, coins);
  }

  public rewardChallenge(challenge: ChallengeConfig): void {
    const profile = this.profileManager.getProfile();
    if (profile.claimedChallengeIds.includes(challenge.id)) {
      return;
    }
    profile.claimedChallengeIds.push(challenge.id);
    profile.statistics.totalChallengesCompleted++;
    this.distribute(`challenge:${challenge.id}`, challenge.name, XP_REWARDS.challenge, COIN_REWARDS.challenge);
  }

  private distribute(id: string, title: string, xp: number, coins: number): void {
    if (!this.validator.validate(id, xp, coins)) {
      console.warn('[Rewards] Invalid reward rejected:', { id, xp, coins });
      return;
    }
    const profile = this.profileManager.getProfile();
    if (profile.rewardHistory.some((entry) => entry.id === id)) {
      return;
    }
    this.profileManager.recordReward(id, title, xp, coins);
    const oldLevel = profile.level;
    this.profileManager.grantXP(xp, title);
    this.profileManager.grantCoins(coins, `coin:${id}`, title);
    this.queue.push({
      id,
      title,
      xp,
      coins,
      ...(profile.level > oldLevel ? { levelUp: profile.level } : {}),
    });
  }
}
