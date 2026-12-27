export interface CollisionConfig {
  readonly playerWidth: number;
  readonly playerHeight: number;
  readonly slidingHeight: number;
  readonly collisionCooldown: number;
  readonly depthTolerance: number;
}

export const DEFAULT_COLLISION_CONFIG: CollisionConfig = {
  playerWidth: 0.9,
  playerHeight: 1.92,
  slidingHeight: 0.92,
  collisionCooldown: 1,
  depthTolerance: 0.55,
};
