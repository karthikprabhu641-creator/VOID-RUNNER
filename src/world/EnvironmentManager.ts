import * as THREE from 'three';
import type { TrackConfig } from './TrackConfig';

export interface EnvironmentLayout {
  readonly objectCount: number;
  readonly seed: number;
  readonly variation: number;
}

export class EnvironmentManager {
  private readonly layouts = new Map<number, EnvironmentLayout>();
  private readonly rocks: THREE.InstancedMesh;
  private readonly bushes: THREE.InstancedMesh;
  private readonly segmentLength: number;
  private readonly disposables: Array<{ dispose: () => void }> = [];
  private segmentIndex = 0;

  constructor(private readonly config: TrackConfig) {
    this.segmentLength = config.segmentLength;

    const rockGeometry = this.trackDisposable(new THREE.DodecahedronGeometry(0.65, 0));
    const rockMaterial = this.trackDisposable(new THREE.MeshStandardMaterial({
      color: 0x718096,
      roughness: 0.92,
      metalness: 0.02,
      flatShading: true,
    }));

    const bushGeometry = this.trackDisposable(new THREE.IcosahedronGeometry(0.85, 1));
    const bushMaterial = this.trackDisposable(new THREE.MeshStandardMaterial({
      color: 0x466b43,
      roughness: 0.9,
      metalness: 0,
      flatShading: true,
    }));

    this.rocks = new THREE.InstancedMesh(
      rockGeometry,
      rockMaterial,
      8,
    );
    this.rocks.name = 'ReusableRoadsideRocks';
    this.rocks.castShadow = true;
    this.rocks.receiveShadow = true;

    this.bushes = new THREE.InstancedMesh(
      bushGeometry,
      bushMaterial,
      8,
    );
    this.bushes.name = 'ReusableRoadsideBushes';
    this.bushes.castShadow = true;
    this.bushes.receiveShadow = true;
  }

  private trackDisposable<T extends { dispose: () => void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  public build(group: THREE.Group, segmentIndex: number): void {
    group.add(this.rocks, this.bushes);
    this.setSegmentIndex(segmentIndex);
  }

  public setSegmentIndex(segmentIndex: number): void {
    this.segmentIndex = segmentIndex;
    const layout = this.getLayout(segmentIndex);
    this.rocks.count = layout.objectCount;
    this.bushes.count = layout.objectCount;

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const quaternion = new THREE.Quaternion();
    const scale = new THREE.Vector3();
    let instanceIndex = 0;

    for (const side of [-1, 1]) {
      for (let i = 0; i < layout.objectCount / 2; i++) {
        const lanePosition = this.hash(layout.seed + i * 17 + (side > 0 ? 11 : 5));
        const z = (lanePosition - 0.5) * (this.segmentLength - 8);
        const x = side * (7.2 + this.hash(layout.seed + i * 29) * 5.5);
        const rockScale = 0.55 + this.hash(layout.seed + i * 31) * 0.75;
        position.set(x, rockScale * 0.45 - 0.02, z);
        scale.set(rockScale, rockScale * 0.7, rockScale);
        matrix.compose(position, quaternion, scale);
        this.rocks.setMatrixAt(instanceIndex, matrix);

        const bushScale = 0.65 + this.hash(layout.seed + i * 37) * 0.55;
        position.set(
          side * (6.3 + this.hash(layout.seed + i * 43) * 6),
          bushScale * 0.72 - 0.02,
          z + (side > 0 ? 3.5 : -3.5),
        );
        scale.set(bushScale, bushScale, bushScale);
        matrix.compose(position, quaternion, scale);
        this.bushes.setMatrixAt(instanceIndex, matrix);
        instanceIndex++;
      }
    }

    this.rocks.instanceMatrix.needsUpdate = true;
    this.bushes.instanceMatrix.needsUpdate = true;
  }

  private getLayout(segmentIndex: number): EnvironmentLayout {
    let layout = this.layouts.get(segmentIndex);
    if (layout) {
      return layout;
    }

    const normalizedIndex = ((segmentIndex % 4) + 4) % 4;
    const density = THREE.MathUtils.clamp(this.config.environmentDensity, 0.2, 1);
    const objectCount = normalizedIndex === 1 ? 4 : normalizedIndex === 3 ? 8 : 6;
    let count = Math.max(4, Math.round(objectCount * density));
    layout = {
      objectCount: count % 2 === 0 ? count : count - 1,
      seed: 104729 + segmentIndex * 7919,
      variation: normalizedIndex,
    };
    this.layouts.set(segmentIndex, layout);
    return layout;
  }

  private hash(value: number): number {
    const x = Math.sin(value * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  public getSegmentIndex(): number {
    return this.segmentIndex;
  }

  public dispose(): void {
    for (const resource of this.disposables) {
      resource.dispose();
    }
    this.disposables.length = 0;
    this.layouts.clear();
  }
}
