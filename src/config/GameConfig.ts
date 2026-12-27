import { DEFAULT_PLAYER_CONFIG, type PlayerConfig } from '../player/PlayerConfig';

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

export interface CameraConfig {
  readonly fov: number;
  readonly near: number;
  readonly far: number;
  /** Offset behind the future player anchor (origin facing -Z). */
  readonly followOffset: Vector3Config;
  /** Look-ahead target relative to the future player anchor. */
  readonly lookAtOffset: Vector3Config;
  /** Exponential damping factor for smooth position tracking. */
  readonly positionDamping: number;
  /** Exponential damping factor for smooth look-at tracking. */
  readonly lookAtDamping: number;
}

export interface TrackConfig {
  readonly laneCount: number;
  readonly laneWidth: number;
  readonly roadWidth: number;
  readonly roadLength: number;
  /** Positive Z start behind camera so the track fills the entire frustum. */
  readonly roadStartZ: number;
  readonly curbWidth: number;
  readonly curbHeight: number;
  readonly groundWidth: number;
  readonly groundLength: number;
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
  camera: {
    fov: 55,
    near: 0.1,
    far: 320,
    followOffset: DEFAULT_PLAYER_CONFIG.cameraFollowOffset,
    lookAtOffset: DEFAULT_PLAYER_CONFIG.cameraLookAtOffset,
    positionDamping: 8,
    lookAtDamping: 10,
  },
  track: {
    laneCount: 3,
    laneWidth: 3.0,
    roadWidth: 9.6,
    roadLength: 240,
    roadStartZ: 20,
    curbWidth: 0.45,
    curbHeight: 0.24,
    groundWidth: 280,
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
};
