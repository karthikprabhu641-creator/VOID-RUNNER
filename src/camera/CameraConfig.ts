export interface CameraOffsetConfig {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface CameraSmoothingConfig {
  /** Horizontal lane-tracking damping rate. */
  readonly horizontal: number;
  /** Vertical jump-tracking damping rate. */
  readonly vertical: number;
  /** Forward Z-axis tracking damping rate. */
  readonly forward: number;
  /** Look-at target interpolation rate. */
  readonly lookAt: number;
}

export interface CameraRotationConfig {
  /** Additional pitch offset in radians (positive tilts up, negative tilts down). */
  readonly pitch: number;
  /** Additional yaw offset in radians. */
  readonly yaw: number;
  /** Additional roll offset in radians. */
  readonly roll: number;
}

export interface CameraConfig {
  readonly fov: number;
  readonly near: number;
  readonly far: number;
  /** Chase distance behind the player along +Z. */
  readonly distance: number;
  /** Chase elevation above the ground/player. */
  readonly height: number;
  /** Look-at target offset relative to the player anchor. */
  readonly lookAtOffset: CameraOffsetConfig;
  /** Per-axis follow damping rates. */
  readonly followSmoothing: CameraSmoothingConfig;
  /** Optional rotational trim applied after lookAt. */
  readonly rotation: CameraRotationConfig;
  /** Minimum height above groundY to prevent road clipping. */
  readonly minHeightAboveGround: number;
  /** Fraction of player's jump height followed by the camera (0..1). */
  readonly jumpVerticalFollow: number;
  /** Subtle vertical dip applied during sliding without jarring camera drop. */
  readonly slideHeightOffset: number;
  /** Fraction of horizontal lane position followed by camera (0..1). */
  readonly laneFollowFactor: number;
}

export const DEFAULT_CAMERA_CONFIG: CameraConfig = {
  fov: 56,
  near: 0.1,
  far: 320,
  distance: 6.4,
  height: 3.15,
  lookAtOffset: { x: 0, y: 1.35, z: -10.5 },
  followSmoothing: {
    horizontal: 9.0,
    vertical: 6.5,
    forward: 24.0,
    lookAt: 12.0,
  },
  rotation: {
    pitch: 0,
    yaw: 0,
    roll: 0,
  },
  minHeightAboveGround: 1.25,
  jumpVerticalFollow: 0.65,
  slideHeightOffset: -0.18,
  laneFollowFactor: 0.85,
};
