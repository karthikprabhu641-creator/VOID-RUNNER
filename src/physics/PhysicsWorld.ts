import type { CollisionConfig } from './CollisionConfig';
import { CollisionManager } from './CollisionManager';
import { ColliderFactory } from './ColliderFactory';

/**
 * Lightweight fixed-state physics facade for the runner.
 * Uses the existing Phase 3 movement/gravity system; this module owns only
 * collision volumes and collision filtering.
 */
export class PhysicsWorld {
  public readonly colliders: ColliderFactory;
  public readonly collisions: CollisionManager;

  constructor(config: CollisionConfig) {
    this.colliders = new ColliderFactory(config);
    this.collisions = new CollisionManager(config);
  }

  public dispose(): void {
    this.collisions.dispose();
  }
}
