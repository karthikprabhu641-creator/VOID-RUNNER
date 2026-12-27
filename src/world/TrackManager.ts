import * as THREE from 'three';
import { SegmentPool } from './SegmentPool';
import { TrackGenerator } from './TrackGenerator';
import type { TrackConfig } from './TrackConfig';
import type { TrackSegment } from './TrackSegment';
import type { MaterialManager } from '../graphics/MaterialManager';
import type { WorldConfig } from '../worlds/WorldConfig';

export class TrackManager {
  private readonly pool: SegmentPool;
  private readonly generator: TrackGenerator;
  private readonly segments = new Map<number, TrackSegment>();
  private readonly group = new THREE.Group();
  private vegetationScale = 1;
  private worldConfig: WorldConfig;
  private disposed = false;

  constructor(
    private readonly config: TrackConfig,
    materials: MaterialManager,
    worldConfig: WorldConfig,
  ) {
    this.group.name = 'ProceduralTrack';
    this.worldConfig = worldConfig;
    this.pool = new SegmentPool(config, materials);
    this.generator = new TrackGenerator(config);
  }

  private getCenterIndex(playerZ: number): number {
    return Math.floor((this.config.roadStartZ - playerZ) / this.config.segmentLength);
  }

  public update(playerZ: number): void {
    if (this.disposed) {
      return;
    }

    const centerIndex = this.getCenterIndex(playerZ);
    const firstIndex = centerIndex - this.config.segmentsBehind;
    const lastIndex = centerIndex + this.config.segmentsAhead;
    const needed = new Set<number>();

    for (let index = firstIndex; index <= lastIndex; index++) {
      needed.add(index);
    }

    for (const [index, segment] of this.segments) {
      if (!needed.has(index)) {
        this.segments.delete(index);
        this.group.remove(segment.getObject3D());
        this.pool.release(segment);
      }
    }

    for (const index of needed) {
      if (this.segments.has(index)) {
        continue;
      }
      this.generator.generate(index);
      const segment = this.pool.acquire(index);
      segment.setWorldConfig(this.worldConfig);
      segment.setVegetationDensity(this.vegetationScale);
      this.segments.set(index, segment);
      this.group.add(segment.getObject3D());
    }
  }

  public getObject3D(): THREE.Group {
    return this.group;
  }

  public getActiveSegmentCount(): number {
    return this.segments.size;
  }

  public updateAnimations(deltaTime: number, active: boolean): void {
    for (const segment of this.segments.values()) {
      segment.update(deltaTime, active);
    }
  }

  public setVegetationDensity(density: number): void {
    this.vegetationScale = THREE.MathUtils.clamp(density, 0.25, 1);
    for (const segment of this.segments.values()) {
      segment.setVegetationDensity(this.vegetationScale);
    }
  }

  public setWorldConfig(worldConfig: WorldConfig): void {
    this.worldConfig = worldConfig;
    for (const segment of this.segments.values()) {
      segment.setWorldConfig(worldConfig);
    }
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.segments.clear();
    this.group.clear();
    this.pool.dispose();
  }
}
