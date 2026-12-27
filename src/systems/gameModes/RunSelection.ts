import type { GameModeId } from './GameModeConfig';
import type { ChallengeDifficulty } from '../challenges/ChallengeConfig';

export interface RunSelection {
  readonly modeId: GameModeId;
  readonly missionId?: string;
  readonly challengeId?: string;
  readonly challengeDifficulty?: ChallengeDifficulty;
}
