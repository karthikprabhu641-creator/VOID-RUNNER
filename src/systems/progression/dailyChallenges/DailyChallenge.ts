export type DailyChallengeType = 'distance' | 'obstacles' | 'jumps' | 'slides' | 'survival' | 'mission' | 'world' | 'mode';

export interface DailyChallenge {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly type: DailyChallengeType;
  readonly target: number;
  readonly xpReward: number;
  readonly coinReward: number;
  readonly worldId?: 'jungle' | 'cyber' | 'desert' | 'frozen';
  readonly modeId?: string;
}
