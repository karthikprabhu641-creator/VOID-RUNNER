export type ObstacleType =
  | 'ground'
  | 'overhead'
  | 'blocker'
  | 'moving'
  | 'hazard';

export type LaneIndex = -1 | 0 | 1;

export interface ObstacleBounds {
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly laneOffset: number;
  readonly y: number;
}
