import { createDefaultStatistics, type PlayerStatistics } from './PlayerStatistics';

export interface StoredAchievement {
  readonly unlocked: boolean;
  readonly unlockedAt?: string;
}

export interface RewardHistoryEntry {
  readonly id: string;
  readonly source: string;
  readonly xp: number;
  readonly coins: number;
  readonly timestamp: string;
}

export interface DailyChallengeProgress {
  id: string;
  date: string;
  progress: number;
  complete: boolean;
  rewarded: boolean;
}

export interface PlayerProfile {
  level: number;
  totalXP: number;
  currentXP: number;
  totalCoinsEarned: number;
  coinBalance: number;
  totalAchievementsUnlocked: number;
  firstPlayDate: string;
  lastPlayDate: string;
  statistics: PlayerStatistics;
  achievements: Record<string, StoredAchievement>;
  rewardHistory: RewardHistoryEntry[];
  dailyChallenges: DailyChallengeProgress[];
  claimedMissionIds: string[];
  claimedChallengeIds: string[];
  transactionIds: string[];
  ownedSkinIds: string[];
  equippedSkinId: string;
  ownedAccessoryIds: string[];
  equippedAccessoryIds: string[];
  selectedCosmeticPreferences: Record<string, string>;
}

export function createDefaultProfile(now = new Date().toISOString()): PlayerProfile {
  return {
    level: 1,
    totalXP: 0,
    currentXP: 0,
    totalCoinsEarned: 0,
    coinBalance: 0,
    totalAchievementsUnlocked: 0,
    firstPlayDate: now,
    lastPlayDate: now,
    statistics: createDefaultStatistics(),
    achievements: {},
    rewardHistory: [],
    dailyChallenges: [],
    claimedMissionIds: [],
    claimedChallengeIds: [],
    transactionIds: [],
    ownedSkinIds: ['original_runner'],
    equippedSkinId: 'original_runner',
    ownedAccessoryIds: [],
    equippedAccessoryIds: [],
    selectedCosmeticPreferences: {},
  };
}
