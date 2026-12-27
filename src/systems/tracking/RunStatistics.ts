import type { GameModeId } from '../gameModes/GameModeConfig';
import type { WorldId } from '../../worlds/WorldConfig';

export interface RunStatisticsSnapshot {
  readonly distance: number;
  readonly survivalTime: number;
  readonly obstaclesAvoided: number;
  readonly obstaclesCollided: number;
  readonly jumps: number;
  readonly slides: number;
  readonly laneChanges: number;
  readonly currentSpeed: number;
  readonly worldId: WorldId;
  readonly gameModeId: GameModeId;
}

export class RunStatistics implements RunStatisticsSnapshot {
  public distance = 0;
  public survivalTime = 0;
  public obstaclesAvoided = 0;
  public obstaclesCollided = 0;
  public jumps = 0;
  public slides = 0;
  public laneChanges = 0;
  public currentSpeed = 0;
  public worldId: WorldId = 'jungle';
  public gameModeId: GameModeId = 'classic';

  public reset(worldId: WorldId, gameModeId: GameModeId, initialSpeed: number): void {
    this.distance = 0;
    this.survivalTime = 0;
    this.obstaclesAvoided = 0;
    this.obstaclesCollided = 0;
    this.jumps = 0;
    this.slides = 0;
    this.laneChanges = 0;
    this.currentSpeed = initialSpeed;
    this.worldId = worldId;
    this.gameModeId = gameModeId;
  }

  public advance(deltaTime: number, speed: number): void {
    if (deltaTime <= 0) {
      return;
    }
    this.survivalTime += deltaTime;
    this.distance += speed * deltaTime;
    this.currentSpeed = speed;
  }

  public recordJump(): void {
    this.jumps++;
  }

  public recordSlide(): void {
    this.slides++;
  }

  public recordLaneChange(): void {
    this.laneChanges++;
  }

  public recordAvoidedObstacle(): void {
    this.obstaclesAvoided++;
  }

  public recordCollision(): void {
    this.obstaclesCollided++;
  }

  public snapshot(): RunStatisticsSnapshot {
    return {
      distance: this.distance,
      survivalTime: this.survivalTime,
      obstaclesAvoided: this.obstaclesAvoided,
      obstaclesCollided: this.obstaclesCollided,
      jumps: this.jumps,
      slides: this.slides,
      laneChanges: this.laneChanges,
      currentSpeed: this.currentSpeed,
      worldId: this.worldId,
      gameModeId: this.gameModeId,
    };
  }
}
