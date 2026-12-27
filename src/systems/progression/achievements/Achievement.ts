import type { RunResult } from '../../gameModes/RunSessionManager';
import type { PlayerProfile } from '../PlayerProfile';

export type AchievementCategory = 'Distance' | 'Survival' | 'Movement' | 'Obstacle' | 'Mission' | 'World' | 'Progression';

export interface Achievement {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: AchievementCategory;
  readonly icon: string;
  readonly xpReward: number;
  readonly coinReward: number;
  readonly isUnlocked: (profile: PlayerProfile, lastResult?: RunResult) => boolean;
}
