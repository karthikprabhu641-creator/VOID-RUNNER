import { Obstacle } from './Obstacle';
import type { LaneIndex, ObstacleType } from './ObstacleTypes';
import type { ObstaclePalette } from '../worlds/WorldConfig';

export class ObstacleFactory {
  constructor(private readonly laneWidth: number) {}

  public activate(
    obstacle: Obstacle,
    type: ObstacleType,
    lane: LaneIndex,
    z: number,
    seed: number,
    palette: ObstaclePalette,
  ): void {
    obstacle.activate(type, lane, this.laneWidth, z, seed, palette);
  }
}
