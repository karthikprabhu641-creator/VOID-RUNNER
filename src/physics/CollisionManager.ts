import * as THREE from 'three';
import type { Obstacle } from '../obstacles/Obstacle';
import type { CollisionConfig } from './CollisionConfig';

export type CollisionListener = (obstacle: Obstacle) => void;

export class CollisionManager {
  private readonly listeners = new Set<CollisionListener>();
  private cooldown = 0;
  private enabled = true;

  constructor(private readonly config: CollisionConfig) {}

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public onCollision(listener: CollisionListener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  public update(
    deltaTime: number,
    playerPosition: THREE.Vector3,
    playerHeight: number,
    playerSliding: boolean,
    obstacles: readonly Obstacle[],
  ): Obstacle | null {
    this.cooldown = Math.max(0, this.cooldown - deltaTime);
    if (!this.enabled || this.cooldown > 0) {
      return null;
    }

    for (const obstacle of obstacles) {
      if (!obstacle.isActive()) {
        continue;
      }
      const obstaclePosition = obstacle.getPosition();
      const bounds = obstacle.getBounds();

      const zDistance = Math.abs(playerPosition.z - obstaclePosition.z);
      if (zDistance > (bounds.depth + this.config.depthTolerance) / 2) {
        continue;
      }

      const playerHalfWidth = this.config.playerWidth / 2;
      const obstacleHalfWidth = bounds.width / 2;
      const xDistance = Math.abs(playerPosition.x - obstaclePosition.x);
      if (xDistance > playerHalfWidth + obstacleHalfWidth) {
        continue;
      }

      const playerBottom = playerPosition.y;
      const playerTop = playerPosition.y + playerHeight;
      const obstacleBottom = bounds.y - bounds.height / 2;
      const obstacleTop = bounds.y + bounds.height / 2;

      let collided = true;
      if (obstacle.getType() === 'ground') {
        collided = playerBottom < obstacleTop - 0.15;
      } else if (obstacle.getType() === 'overhead') {
        collided = !playerSliding && playerBottom < obstacleBottom &&
          playerTop > obstacleBottom;
      } else if (obstacle.getType() === 'hazard') {
        collided = playerBottom < obstacleTop && playerTop > obstacleBottom;
      }

      if (collided) {
        this.cooldown = this.config.collisionCooldown;
        for (const listener of this.listeners) {
          listener(obstacle);
        }
        return obstacle;
      }
    }
    return null;
  }

  public dispose(): void {
    this.listeners.clear();
  }
}
