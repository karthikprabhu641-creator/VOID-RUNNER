import * as THREE from 'three';
import type { TrackConfig } from './TrackConfig';
import { TrackManager } from './TrackManager';
import { MaterialManager } from '../graphics/MaterialManager';

/**
 * Manages a bounded pool of reusable road segments around the player.
 * Segments leaving the rear view window are reassigned ahead of the player,
 * keeping memory and draw overhead stable during endless runs.
 */
export class World {
  private readonly lanePositions: readonly number[];
  private readonly trackManager: TrackManager;
  private readonly materials: MaterialManager;
  private disposed = false;

  constructor(config: TrackConfig) {
    this.lanePositions = [-config.laneWidth, 0, config.laneWidth];
    this.materials = new MaterialManager(config);
    this.trackManager = new TrackManager(config, this.materials);
    this.trackManager.update(0);
  }

  public followPlayerZ(playerZ: number): void {
    this.trackManager.update(playerZ);
  }

  public update(deltaTime: number, active = true): void {
    this.trackManager.updateAnimations(deltaTime, active);
  }

  public getLanePositions(): readonly number[] {
    return this.lanePositions;
  }

  public getSegmentCount(): number {
    return this.trackManager.getActiveSegmentCount();
  }

  public setVegetationDensity(density: number): void {
    this.trackManager.setVegetationDensity(density);
  }

  public getObject3D(): THREE.Group {
    return this.trackManager.getObject3D();
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    this.trackManager.dispose();
    this.materials.dispose();
  }
}
