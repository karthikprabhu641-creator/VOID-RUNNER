import type { CollisionConfig } from './CollisionConfig';

export interface PlayerCollider {
  readonly width: number;
  readonly height: number;
  readonly depth: number;
}

export class ColliderFactory {
  constructor(private readonly config: CollisionConfig) {}

  public standing(): PlayerCollider {
    return {
      width: this.config.playerWidth,
      height: this.config.playerHeight,
      depth: this.config.playerWidth,
    };
  }

  public sliding(): PlayerCollider {
    return {
      width: this.config.playerWidth * 1.12,
      height: this.config.slidingHeight,
      depth: this.config.playerWidth * 1.35,
    };
  }
}
