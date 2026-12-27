import { type CameraConfig, DEFAULT_CAMERA_CONFIG } from '../camera/CameraConfig';
import { DEFAULT_PLAYER_CONFIG, type PlayerConfig } from '../player/PlayerConfig';
import { DEFAULT_MOVEMENT_CONFIG, type MovementConfig } from './MovementConfig';
import type { TrackConfig } from '../world/TrackConfig';
import type { ObstacleConfig } from '../obstacles/ObstacleConfig';
import { DEFAULT_OBSTACLE_CONFIG } from '../obstacles/ObstacleConfig';
import type { CollisionConfig } from '../physics/CollisionConfig';
import { DEFAULT_COLLISION_CONFIG } from '../physics/CollisionConfig';
import type { EnvironmentConfig } from '../environment/EnvironmentConfig';
import { DEFAULT_ENVIRONMENT_CONFIG } from '../environment/EnvironmentConfig';
import type { GraphicsConfig } from '../graphics/GraphicsConfig';
import { DEFAULT_GRAPHICS_CONFIG } from '../graphics/GraphicsConfig';
export type { TrackConfig } from '../world/TrackConfig';

export interface Vector3Config {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface RendererConfig {
  readonly antialias: boolean;
  readonly maxPixelRatio: number;
  readonly toneMappingExposure: number;
  readonly shadowMapSize: number;
  readonly powerPreference: WebGLPowerPreference;
}

export interface SceneConfig {
  readonly backgroundColor: number;
  readonly fogColor: number;
  readonly fogNear: number;
  readonly fogFar: number;
}

export interface LightingConfig {
  readonly hemisphereSkyColor: number;
  readonly hemisphereGroundColor: number;
  readonly hemisphereIntensity: number;
  readonly ambientColor: number;
  readonly ambientIntensity: number;
  readonly sunColor: number;
  readonly sunIntensity: number;
  readonly sunPosition: Vector3Config;
  readonly shadowCameraSize: number;
  readonly shadowCameraNear: number;
  readonly shadowCameraFar: number;
  readonly shadowBias: number;
  readonly shadowNormalBias: number;
}

export interface GameLoopConfig {
  /** Clamp frame delta to prevent huge simulation steps after tab switching. */
  readonly maxDeltaTime: number;
}

export interface GameConfig {
  readonly title: string;
  readonly renderer: RendererConfig;
  readonly scene: SceneConfig;
  readonly camera: CameraConfig;
  readonly track: TrackConfig;
  readonly lighting: LightingConfig;
  readonly loop: GameLoopConfig;
  readonly player: PlayerConfig;
  readonly movement: MovementConfig;
  readonly obstacles: ObstacleConfig;
  readonly collision: CollisionConfig;
  readonly environment: EnvironmentConfig;
  readonly graphics: GraphicsConfig;
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  title: 'VOID RUNNER',
  renderer: {
    antialias: true,
    maxPixelRatio: 2,
    toneMappingExposure: 1.05,
    shadowMapSize: 2048,
    powerPreference: 'high-performance',
  },
  scene: {
    backgroundColor: 0xbfd8ec,
    fogColor: 0xbfd8ec,
    fogNear: 55,
    fogFar: 210,
  },
  camera: DEFAULT_CAMERA_CONFIG,
  track: {
    laneCount: 3,
    laneWidth: DEFAULT_MOVEMENT_CONFIG.laneWidth,
    roadWidth: 9.6,
    roadLength: 240,
    segmentLength: 48,
    segmentsBehind: 2,
    segmentsAhead: 7,
    environmentDensity: 0.7,
    roadStartZ: 20,
    curbWidth: 0.45,
    curbHeight: 0.24,
    groundWidth: 1200,
    groundLength: 320,
  },
  lighting: {
    hemisphereSkyColor: 0xdbeafe,
    hemisphereGroundColor: 0x5d6452,
    hemisphereIntensity: 0.75,
    ambientColor: 0xffffff,
    ambientIntensity: 0.2,
    sunColor: 0xfff3d6,
    sunIntensity: 2.3,
    sunPosition: { x: 28, y: 48, z: 18 },
    shadowCameraSize: 80,
    shadowCameraNear: 1,
    shadowCameraFar: 220,
    shadowBias: -0.0004,
    shadowNormalBias: 0.02,
  },
  loop: {
    maxDeltaTime: 0.1,
  },
  player: DEFAULT_PLAYER_CONFIG,
  movement: DEFAULT_MOVEMENT_CONFIG,
  obstacles: DEFAULT_OBSTACLE_CONFIG,
  collision: DEFAULT_COLLISION_CONFIG,
  environment: DEFAULT_ENVIRONMENT_CONFIG,
  graphics: DEFAULT_GRAPHICS_CONFIG,
};
