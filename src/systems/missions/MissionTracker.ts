import type { MissionConfig } from './MissionConfig';
import type { RunStatisticsSnapshot } from '../tracking/RunStatistics';

export interface ObjectiveProgress {
  readonly label: string;
  readonly current: number;
  readonly target: number;
  readonly unit: string;
  readonly complete: boolean;
}

function getObjectiveValue(
  mission: MissionConfig,
  stats: RunStatisticsSnapshot,
): number {
  switch (mission.objectiveType) {
    case 'distance':
      return stats.distance;
    case 'survival_time':
      return stats.survivalTime;
    case 'jumps':
      return stats.jumps;
    case 'jumps_and_slides':
      return Math.min(stats.jumps, stats.slides);
    case 'slides':
      return stats.slides;
    case 'lane_changes':
      return stats.laneChanges;
    case 'obstacles_avoided':
      return stats.obstaclesAvoided;
    case 'no_collision':
      return stats.obstaclesCollided === 0 ? stats.distance : 0;
  }
}

export class MissionTracker {
  constructor(private readonly mission: MissionConfig) {}

  public getMission(): MissionConfig {
    return this.mission;
  }

  public getProgress(stats: RunStatisticsSnapshot): ObjectiveProgress {
    const current = getObjectiveValue(this.mission, stats);
    return {
      label: this.mission.name,
      current,
      target: this.mission.target,
      unit: this.mission.unit,
      complete: current >= this.mission.target,
    };
  }
}
