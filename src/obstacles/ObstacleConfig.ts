export interface ObstacleConfig {
  readonly spawnDistance: number;
  readonly minimumSpawnGap: number;
  readonly maximumActiveObstacles: number;
  readonly recycleDistance: number;
  readonly collisionEnabled: boolean;
  readonly seededRandom: boolean;
  readonly randomSeed: number;
}

export const DEFAULT_OBSTACLE_CONFIG: ObstacleConfig = {
  spawnDistance: 72,
  minimumSpawnGap: 20,
  maximumActiveObstacles: 24,
  recycleDistance: 25,
  collisionEnabled: true,
  seededRandom: true,
  randomSeed: 2026,
};
