import type { GameModeId } from '../gameModes/GameModeConfig';
import type { WorldId } from '../../worlds/WorldConfig';

export type MissionCategory = 'distance' | 'survival' | 'movement' | 'obstacles';
export type MissionObjectiveType =
  | 'distance'
  | 'survival_time'
  | 'jumps'
  | 'jumps_and_slides'
  | 'slides'
  | 'lane_changes'
  | 'obstacles_avoided'
  | 'no_collision';
export type MissionDifficulty = 'Easy' | 'Medium' | 'Hard' | 'Extreme';

export interface MissionConfig {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly category: MissionCategory;
  readonly objectiveType: MissionObjectiveType;
  readonly target: number;
  readonly unit: string;
  readonly difficulty: MissionDifficulty;
  readonly mode: GameModeId;
  readonly worldId?: WorldId;
}
