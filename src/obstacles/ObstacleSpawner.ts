import type { LaneIndex, ObstacleType } from './ObstacleTypes';

export interface ObstacleSpawnPattern {
  readonly z: number;
  readonly obstacles: readonly {
    readonly type: ObstacleType;
    readonly lane: LaneIndex;
  }[];
}

export class ObstacleSpawner {
  private seed: number;
  private readonly initialSeed: number;
  private nextSpawnZ: number | null = null;
  private waitingForCapacity = false;
  private readonly lanes: readonly LaneIndex[] = [-1, 0, 1];
  private readonly types: readonly ObstacleType[] = [
    'ground',
    'overhead',
    'blocker',
    'moving',
    'hazard',
  ];

  constructor(seed: number) {
    this.initialSeed = seed >>> 0;
    this.seed = this.initialSeed;
  }

  private random(): number {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0;
    return this.seed / 0x100000000;
  }

  private laneChoice(): LaneIndex {
    return this.lanes[Math.floor(this.random() * this.lanes.length)];
  }

  public update(
    playerZ: number,
    spawnDistance: number,
    minimumGap: number,
    availableObstacleSlots: number,
  ): ObstacleSpawnPattern[] {
    const patterns: ObstacleSpawnPattern[] = [];
    if (this.nextSpawnZ === null) {
      this.nextSpawnZ = playerZ - spawnDistance;
    }

    const farthestNeededZ = playerZ - spawnDistance;
    if (this.waitingForCapacity && availableObstacleSlots > 0) {
      this.nextSpawnZ = farthestNeededZ;
      this.waitingForCapacity = false;
    }

    while (this.nextSpawnZ >= farthestNeededZ && availableObstacleSlots > 0) {
      const seedBeforePattern = this.seed;
      const patternIndex = Math.floor(this.random() * 5);
      let obstacles: ObstacleSpawnPattern['obstacles'];

      if (patternIndex === 0 || availableObstacleSlots === 1) {
        obstacles = [{ type: this.types[Math.floor(this.random() * this.types.length)], lane: this.laneChoice() }];
      } else if (patternIndex === 1) {
        const lane = this.laneChoice();
        obstacles = [{ type: 'ground', lane }];
      } else if (patternIndex === 2) {
        const lane = this.laneChoice();
        obstacles = [{ type: 'overhead', lane }];
      } else if (patternIndex === 3) {
        const openLane = this.laneChoice();
        obstacles = this.lanes
          .filter((lane) => lane !== openLane)
          .map((lane) => ({ type: 'blocker' as const, lane }));
      } else {
        const openLane = this.laneChoice();
        obstacles = this.lanes
          .filter((lane) => lane !== openLane)
          .map((lane, index) => ({
            type: (index === 0 ? 'moving' : 'hazard') as ObstacleType,
            lane,
          }));
      }

      if (obstacles.length > availableObstacleSlots) {
        this.seed = seedBeforePattern;
        obstacles = [{ type: this.types[Math.floor(this.random() * this.types.length)], lane: this.laneChoice() }];
      }

      patterns.push({ z: this.nextSpawnZ, obstacles });
      availableObstacleSlots -= obstacles.length;
      this.nextSpawnZ -= minimumGap + this.random() * 8;
    }
    if (availableObstacleSlots === 0 && this.nextSpawnZ >= farthestNeededZ) {
      this.waitingForCapacity = true;
    }
    return patterns;
  }

  public reset(playerZ = 0): void {
    this.seed = this.initialSeed;
    this.nextSpawnZ = playerZ - 72;
    this.waitingForCapacity = false;
  }
}
