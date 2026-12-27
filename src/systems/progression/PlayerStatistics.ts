import type { WorldId } from '../../worlds/WorldConfig';

export interface PlayerStatistics {
  totalDistance: number;
  totalSurvivalTime: number;
  totalRuns: number;
  totalMissionsCompleted: number;
  totalChallengesCompleted: number;
  totalObstaclesAvoided: number;
  totalJumps: number;
  totalSlides: number;
  totalLaneChanges: number;
  bestDistance: number;
  bestSurvivalTime: number;
  worldRuns: Record<WorldId, number>;
  worldDistance: Record<WorldId, number>;
}

export function createDefaultStatistics(): PlayerStatistics {
  return {
    totalDistance: 0,
    totalSurvivalTime: 0,
    totalRuns: 0,
    totalMissionsCompleted: 0,
    totalChallengesCompleted: 0,
    totalObstaclesAvoided: 0,
    totalJumps: 0,
    totalSlides: 0,
    totalLaneChanges: 0,
    bestDistance: 0,
    bestSurvivalTime: 0,
    worldRuns: { jungle: 0, cyber: 0, desert: 0, frozen: 0 },
    worldDistance: { jungle: 0, cyber: 0, desert: 0, frozen: 0 },
  };
}
