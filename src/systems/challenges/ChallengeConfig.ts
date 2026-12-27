import type { WorldId } from '../../worlds/WorldConfig';

export type ChallengeDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Extreme';
export type ChallengeType =
  | 'speed'
  | 'survival'
  | 'distance'
  | 'jumps'
  | 'slides'
  | 'obstacle_avoidance'
  | 'world';

export interface ChallengeConfig {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly type: ChallengeType;
  readonly difficulty: ChallengeDifficulty;
  readonly target: number;
  readonly unit: string;
  readonly worldId?: WorldId;
}

export const CHALLENGE_REGISTRY: readonly ChallengeConfig[] = [
  { id: 'speed-medium', name: 'Velocity Test', description: 'Build speed and hold on for 45 seconds.', type: 'speed', difficulty: 'Medium', target: 45, unit: 's' },
  { id: 'survive-easy', name: 'Survivor', description: 'Stay alive for 30 seconds.', type: 'survival', difficulty: 'Easy', target: 30, unit: 's' },
  { id: 'distance-hard', name: 'Half-Kilometre', description: 'Reach 750 metres.', type: 'distance', difficulty: 'Hard', target: 750, unit: 'm' },
  { id: 'jumps-easy', name: 'Air Time', description: 'Perform 8 jumps.', type: 'jumps', difficulty: 'Easy', target: 8, unit: 'jumps' },
  { id: 'slides-medium', name: 'Slide Line', description: 'Perform 14 slides.', type: 'slides', difficulty: 'Medium', target: 14, unit: 'slides' },
  { id: 'avoid-hard', name: 'Hazard Threader', description: 'Pass 30 obstacles.', type: 'obstacle_avoidance', difficulty: 'Hard', target: 30, unit: 'obstacles' },
  { id: 'jungle-world', name: 'Jungle Survivor', description: 'Avoid 12 obstacles in Jungle Run.', type: 'world', difficulty: 'Medium', target: 12, unit: 'obstacles', worldId: 'jungle' },
  { id: 'cyber-world', name: 'City Circuit', description: 'Survive 60 seconds in Cyber City.', type: 'world', difficulty: 'Hard', target: 60, unit: 's', worldId: 'cyber' },
  { id: 'desert-world', name: 'Desert Crossing', description: 'Run 1,000 metres in Desert Escape.', type: 'world', difficulty: 'Hard', target: 1000, unit: 'm', worldId: 'desert' },
  { id: 'frozen-world', name: 'Icebound', description: 'Survive 60 seconds in Frozen Mountains.', type: 'world', difficulty: 'Hard', target: 60, unit: 's', worldId: 'frozen' },
];

export const CHALLENGE_DIFFICULTY_MULTIPLIERS = {
  Easy: 0.75,
  Medium: 1,
  Hard: 1.35,
  Extreme: 1.8,
} as const;
