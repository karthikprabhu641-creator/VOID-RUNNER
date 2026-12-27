import type { Vector3Config } from '../config/GameConfig';

export const PlayerState = {
  IDLE: 'IDLE',
  RUNNING: 'RUNNING',
  JUMPING: 'JUMPING',
  SLIDING: 'SLIDING',
  FALLING: 'FALLING',
  DEAD: 'DEAD',
} as const;

export type PlayerState = (typeof PlayerState)[keyof typeof PlayerState];

export type AnimationName =
  | 'idle'
  | 'run'
  | 'walk'
  | 'jump'
  | 'slide'
  | 'land'
  | 'fall';

export interface PlayerConfig {
  readonly modelPath: string;
  readonly scale: number;
  readonly startPosition: Vector3Config;
  readonly rotationY: number;
  readonly groundY: number;
  readonly defaultState: PlayerState;
  readonly transitionDuration: number;
  readonly animationSpeeds: Readonly<Record<AnimationName, number>>;
  readonly clipAliases: Readonly<Record<AnimationName, readonly string[]>>;
  readonly cameraFollowOffset: Vector3Config;
  readonly cameraLookAtOffset: Vector3Config;
  /** Future gameplay metrics (unused in Phase 2). */
  readonly dimensions: {
    readonly height: number;
    readonly radius: number;
  };
}

export const DEFAULT_PLAYER_CONFIG: PlayerConfig = {
  modelPath: '/assets/models/characters/Soldier.glb',
  scale: 1.05,
  startPosition: { x: 0, y: 0, z: 0 },
  rotationY: 0,
  groundY: 0,
  defaultState: PlayerState.IDLE,
  transitionDuration: 0.22,
  animationSpeeds: {
    idle: 1.0,
    run: 1.05,
    walk: 1.0,
    jump: 1.0,
    slide: 1.0,
    land: 1.0,
    fall: 1.0,
  },
  clipAliases: {
    idle: ['Idle', 'idle', 'Standing', 'Breath'],
    run: ['Run', 'Running', 'run', 'Sprint'],
    walk: ['Walk', 'Walking', 'walk'],
    jump: ['Jump', 'Jumping', 'jump'],
    slide: ['Slide', 'Sliding', 'Roll', 'slide'],
    land: ['Land', 'Landing', 'land'],
    fall: ['Fall', 'Falling', 'fall'],
  },
  cameraFollowOffset: { x: 0, y: 3.1, z: 6.0 },
  cameraLookAtOffset: { x: 0, y: 1.3, z: -10.0 },
  dimensions: {
    height: 1.92,
    radius: 0.42,
  },
};
