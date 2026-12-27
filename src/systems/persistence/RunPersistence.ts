import type { GameModeId } from '../gameModes/GameModeConfig';
import type { RunSelection } from '../gameModes/RunSelection';
import type { RunStatisticsSnapshot } from '../tracking/RunStatistics';
import type { WorldId } from '../../worlds/WorldConfig';
import { WORLD_REGISTRY } from '../../worlds/WorldRegistry';
import { GAME_MODES } from '../gameModes/GameModeConfig';
import { CHALLENGE_DIFFICULTY_MULTIPLIERS } from '../challenges/ChallengeConfig';

const STORAGE_KEY = 'void-runner-phase8';
const STORAGE_VERSION = 1;

export interface BestRunRecord {
  readonly distance: number;
  readonly survivalTime: number;
}

export interface PersistentRunData {
  readonly completedMissionIds: readonly string[];
  readonly bestRuns: Readonly<Partial<Record<GameModeId, BestRunRecord>>>;
  readonly challengeBest: Readonly<Record<string, number>>;
  readonly lastSelection: RunSelection & { readonly worldId: WorldId };
}

interface StoredData extends PersistentRunData {
  readonly version: number;
}

const DEFAULT_SELECTION: RunSelection & { worldId: WorldId } = {
  modeId: 'classic',
  worldId: 'jungle',
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isGameModeId(value: unknown): value is GameModeId {
  return typeof value === 'string' && GAME_MODES.some((mode) => mode.id === value);
}

function isWorldId(value: unknown): value is WorldId {
  return typeof value === 'string' && WORLD_REGISTRY.some((world) => world.id === value);
}

function isChallengeDifficulty(value: unknown): value is keyof typeof CHALLENGE_DIFFICULTY_MULTIPLIERS {
  return typeof value === 'string' && value in CHALLENGE_DIFFICULTY_MULTIPLIERS;
}

export class RunPersistence {
  private data: StoredData = {
    version: STORAGE_VERSION,
    completedMissionIds: [],
    bestRuns: {},
    challengeBest: {},
    lastSelection: DEFAULT_SELECTION,
  };

  constructor() {
    this.load();
  }

  public getData(): PersistentRunData {
    return this.data;
  }

  public saveSelection(selection: RunSelection, worldId: WorldId): void {
    this.data = {
      ...this.data,
      lastSelection: { ...selection, worldId },
    };
    this.save();
  }

  public recordRun(
    stats: RunStatisticsSnapshot,
    missionId?: string,
    challengeId?: string,
    completed = false,
    challengeScore?: number,
  ): void {
    const oldBest = this.data.bestRuns[stats.gameModeId];
    const bestRuns = {
      ...this.data.bestRuns,
      [stats.gameModeId]: {
        distance: Math.max(oldBest?.distance ?? 0, stats.distance),
        survivalTime: Math.max(oldBest?.survivalTime ?? 0, stats.survivalTime),
      },
    };
    const completedMissionIds = completed && missionId
      ? [...new Set([...this.data.completedMissionIds, missionId])]
      : [...this.data.completedMissionIds];
    const challengeBest = { ...this.data.challengeBest };
    if (completed && challengeId) {
      challengeBest[challengeId] = Math.max(
        challengeBest[challengeId] ?? 0,
        challengeScore ?? stats.distance,
      );
    }
    this.data = { ...this.data, bestRuns, completedMissionIds, challengeBest };
    this.save();
  }

  private load(): void {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isRecord(parsed) || parsed['version'] !== STORAGE_VERSION) {
        console.warn('[RunPersistence] Ignoring unsupported or malformed saved data.');
        return;
      }
      const completed = parsed['completedMissionIds'];
      const bestRuns = parsed['bestRuns'];
      const challengeBest = parsed['challengeBest'];
      const lastSelection = parsed['lastSelection'];
      const hasValidBestRuns = isRecord(bestRuns) &&
        Object.values(bestRuns).every((record) =>
          isRecord(record) &&
          typeof record['distance'] === 'number' &&
          Number.isFinite(record['distance']) &&
          typeof record['survivalTime'] === 'number' &&
          Number.isFinite(record['survivalTime']),
        );
      const hasValidChallengeBest = isRecord(challengeBest) &&
        Object.values(challengeBest).every((value) =>
          typeof value === 'number' && Number.isFinite(value),
        );
      if (
        !Array.isArray(completed) ||
        !completed.every((id) => typeof id === 'string') ||
        !hasValidBestRuns ||
        !hasValidChallengeBest ||
        !isRecord(lastSelection) ||
        !isGameModeId(lastSelection['modeId']) ||
        !isWorldId(lastSelection['worldId'])
      ) {
        console.warn('[RunPersistence] Ignoring malformed saved data.');
        return;
      }
      this.data = {
        version: STORAGE_VERSION,
        completedMissionIds: completed,
        bestRuns: bestRuns as PersistentRunData['bestRuns'],
        challengeBest: challengeBest as Record<string, number>,
        lastSelection: {
          modeId: lastSelection['modeId'],
          worldId: lastSelection['worldId'],
          ...(typeof lastSelection['missionId'] === 'string'
            ? { missionId: lastSelection['missionId'] }
            : {}),
          ...(typeof lastSelection['challengeId'] === 'string'
            ? { challengeId: lastSelection['challengeId'] }
            : {}),
          ...(isChallengeDifficulty(lastSelection['challengeDifficulty'])
            ? { challengeDifficulty: lastSelection['challengeDifficulty'] }
            : {}),
        },
      };
    } catch (error) {
      console.warn('[RunPersistence] Could not load saved run data:', error);
    }
  }

  private save(): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.data));
    } catch (error) {
      console.warn('[RunPersistence] Could not save run data:', error);
    }
  }
}
