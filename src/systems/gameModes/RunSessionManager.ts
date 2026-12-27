import type { ChallengeConfig } from '../challenges/ChallengeConfig';
import { CHALLENGE_DIFFICULTY_MULTIPLIERS, CHALLENGE_REGISTRY } from '../challenges/ChallengeConfig';
import { getGameMode } from './GameModeConfig';
import type { RunSelection } from './RunSelection';
import { getMission } from '../missions/MissionRegistry';
import { MissionTracker, type ObjectiveProgress } from '../missions/MissionTracker';
import { RunStatistics, type RunStatisticsSnapshot } from '../tracking/RunStatistics';
import type { WorldId } from '../../worlds/WorldConfig';

export type RunOutcome = 'completed' | 'failed';
export interface RunResult {
  readonly outcome: RunOutcome;
  readonly reason: string;
  readonly stats: RunStatisticsSnapshot;
  readonly objective?: ObjectiveProgress;
}

export interface RunSessionSnapshot {
  readonly stats: RunStatisticsSnapshot;
  readonly objective?: ObjectiveProgress;
  readonly remainingTime?: number;
  readonly status: 'ready' | 'running' | RunOutcome;
  readonly challenge?: ChallengeConfig;
}

export class RunSessionManager {
  private readonly stats = new RunStatistics();
  private selection: RunSelection = { modeId: 'classic' };
  private missionTracker: MissionTracker | undefined;
  private challenge: ChallengeConfig | undefined;
  private challengeTarget = 0;
  private status: RunSessionSnapshot['status'] = 'ready';

  public begin(selection: RunSelection, worldId: WorldId, initialSpeed: number): void {
    this.selection = selection;
    this.stats.reset(worldId, selection.modeId, initialSpeed);
    this.status = 'running';
    this.missionTracker = selection.missionId
      ? new MissionTracker(getMission(selection.missionId))
      : undefined;
    this.challenge = selection.challengeId
      ? CHALLENGE_REGISTRY.find((item) => item.id === selection.challengeId)
      : undefined;
    if (selection.challengeId && !this.challenge) {
      throw new Error(`Unknown challenge "${selection.challengeId}".`);
    }
    if (this.challenge?.worldId && this.challenge.worldId !== worldId) {
      throw new Error(`Challenge "${this.challenge.name}" requires the ${this.challenge.worldId} world.`);
    }
    if (this.challenge) {
      const difficulty = selection.challengeDifficulty ?? this.challenge.difficulty;
      this.challengeTarget = Math.max(
        1,
        Math.round(this.challenge.target * CHALLENGE_DIFFICULTY_MULTIPLIERS[difficulty]),
      );
    }
  }

  public advance(deltaTime: number, speed: number): void {
    if (this.status === 'running') {
      this.stats.advance(deltaTime, speed);
    }
  }

  public recordJump(): void {
    this.stats.recordJump();
  }

  public recordSlide(): void {
    this.stats.recordSlide();
  }

  public recordLaneChange(): void {
    this.stats.recordLaneChange();
  }

  public recordObstaclePassed(): void {
    this.stats.recordAvoidedObstacle();
  }

  public recordCollision(): void {
    this.stats.recordCollision();
  }

  public getSpeed(elapsedTime: number, initialSpeed: number, increasePerSecond: number): number {
    return initialSpeed + elapsedTime * increasePerSecond;
  }

  public getElapsedTime(): number {
    return this.stats.survivalTime;
  }

  public getMissionId(): string | undefined {
    return this.selection.missionId;
  }

  public getChallengeId(): string | undefined {
    return this.selection.challengeId;
  }

  public getModeConfig() {
    return getGameMode(this.selection.modeId);
  }

  public getObjective(): ObjectiveProgress | undefined {
    const snapshot = this.stats.snapshot();
    if (this.missionTracker) {
      return this.missionTracker.getProgress(snapshot);
    }
    if (this.challenge) {
      const current = this.getChallengeValue(this.challenge);
      return {
        label: this.challenge.name,
        current,
        target: this.challengeTarget,
        unit: this.challenge.unit,
        complete: current >= this.challengeTarget,
      };
    }
    const mode = getGameMode(this.selection.modeId);
    if (mode.distanceTarget !== undefined) {
      return {
        label: mode.name,
        current: snapshot.distance,
        target: mode.distanceTarget,
        unit: 'm',
        complete: snapshot.distance >= mode.distanceTarget,
      };
    }
    if (mode.timeLimitSeconds !== undefined) {
      return {
        label: mode.name,
        current: snapshot.survivalTime,
        target: mode.timeLimitSeconds,
        unit: 's',
        complete: snapshot.survivalTime >= mode.timeLimitSeconds,
      };
    }
    return undefined;
  }

  public getSnapshot(): RunSessionSnapshot {
    const mode = getGameMode(this.selection.modeId);
    return {
      stats: this.stats.snapshot(),
      ...(this.getObjective() ? { objective: this.getObjective() } : {}),
      ...(mode.timeLimitSeconds !== undefined
        ? { remainingTime: Math.max(0, mode.timeLimitSeconds - this.stats.survivalTime) }
        : {}),
      status: this.status,
      ...(this.challenge ? { challenge: this.challenge } : {}),
    };
  }

  public update(): RunResult | undefined {
    if (this.status !== 'running') {
      return undefined;
    }
    const mode = getGameMode(this.selection.modeId);
    const objective = this.getObjective();
    if (objective?.complete && this.selection.modeId !== 'classic') {
      this.status = 'completed';
      return {
        outcome: 'completed',
        reason: `${objective.label} complete.`,
        stats: this.stats.snapshot(),
        objective,
      };
    }
    if (mode.timeLimitSeconds !== undefined && this.stats.survivalTime >= mode.timeLimitSeconds) {
      this.status = 'completed';
      return {
        outcome: 'completed',
        reason: 'Time trial complete.',
        stats: this.stats.snapshot(),
        objective,
      };
    }
    return undefined;
  }

  public fail(reason: string): RunResult | undefined {
    if (this.status !== 'running') {
      return undefined;
    }
    this.status = 'failed';
    return {
      outcome: 'failed',
      reason,
      stats: this.stats.snapshot(),
      ...(this.getObjective() ? { objective: this.getObjective() } : {}),
    };
  }

  private getChallengeValue(challenge: ChallengeConfig): number {
    const snapshot = this.stats.snapshot();
    switch (challenge.type) {
      case 'speed':
        return snapshot.survivalTime;
      case 'survival':
        return snapshot.survivalTime;
      case 'distance':
        return snapshot.distance;
      case 'jumps':
        return snapshot.jumps;
      case 'slides':
        return snapshot.slides;
      case 'obstacle_avoidance':
        return snapshot.obstaclesAvoided;
      case 'world':
        return challenge.unit === 'm' ? snapshot.distance
          : challenge.unit === 'obstacles' ? snapshot.obstaclesAvoided
            : snapshot.survivalTime;
    }
  }
}
