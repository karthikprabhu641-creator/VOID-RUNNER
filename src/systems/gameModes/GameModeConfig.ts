export type GameModeId =
  | 'classic'
  | 'mission'
  | 'time_trial'
  | 'distance_challenge'
  | 'world_challenge';

export interface GameModeConfig {
  readonly id: GameModeId;
  readonly name: string;
  readonly description: string;
  readonly countdownSeconds: number;
  readonly speedIncreasePerSecond: number;
  readonly timeLimitSeconds?: number;
  readonly distanceTarget?: number;
}

export const GAME_MODES: readonly GameModeConfig[] = [
  {
    id: 'classic',
    name: 'Classic Endless',
    description: 'Run as far as you can. Speed steadily rises until the run ends.',
    countdownSeconds: 3,
    speedIncreasePerSecond: 0.08,
  },
  {
    id: 'mission',
    name: 'Mission Mode',
    description: 'Choose a mission and complete its objective before you crash.',
    countdownSeconds: 3,
    speedIncreasePerSecond: 0.035,
  },
  {
    id: 'time_trial',
    name: 'Time Trial',
    description: 'Beat the clock by surviving the configured time limit.',
    countdownSeconds: 3,
    speedIncreasePerSecond: 0.04,
    timeLimitSeconds: 90,
  },
  {
    id: 'distance_challenge',
    name: 'Distance Challenge',
    description: 'Reach the finish distance without colliding.',
    countdownSeconds: 3,
    speedIncreasePerSecond: 0.04,
    distanceTarget: 500,
  },
  {
    id: 'world_challenge',
    name: 'World Challenge',
    description: 'Take on a configurable challenge in your selected world.',
    countdownSeconds: 3,
    speedIncreasePerSecond: 0.06,
  },
];

export function getGameMode(id: GameModeId): GameModeConfig {
  const mode = GAME_MODES.find((candidate) => candidate.id === id);
  if (!mode) {
    throw new Error(`Unknown game mode "${id}".`);
  }
  return mode;
}
