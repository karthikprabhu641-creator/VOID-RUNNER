import * as THREE from 'three';
import type { MaterialManager } from '../graphics/MaterialManager';
import type { TrackConfig } from '../world/TrackConfig';

interface SwayingInstance {
  readonly target: 'pine' | 'canopy';
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly scale: THREE.Vector3;
  readonly phase: number;
}

export class VegetationManager {
  private readonly group = new THREE.Group();
  private readonly trunks: THREE.InstancedMesh;
  private readonly pines: THREE.InstancedMesh;
  private readonly canopies: THREE.InstancedMesh;
  private readonly bushes: THREE.InstancedMesh;
  private readonly rocks: THREE.InstancedMesh;
  private readonly grass: THREE.InstancedMesh;
  private readonly swayingInstances: SwayingInstance[] = [];
  private readonly matrix = new THREE.Matrix4();
  private readonly position = new THREE.Vector3();
  private readonly quaternion = new THREE.Quaternion();
  private readonly scale = new THREE.Vector3();
  private readonly windAxis = new THREE.Vector3(0, 0, 1);
  private time = 0;
  private densityOverride: number | null = null;
  private segmentIndex = 0;

  constructor(
    private readonly config: TrackConfig,
    materials: MaterialManager,
    private readonly segmentLength: number,
  ) {
    this.group.name = 'SegmentVegetation';
    this.trunks = this.createMesh(materials.trunkGeometry, materials.trunkMaterial, 8, 'TreeTrunks');
    this.pines = this.createMesh(materials.pineGeometry, materials.pineMaterial, 16, 'PineCanopies');
    this.canopies = this.createMesh(
      materials.canopyGeometry,
      materials.canopyMaterial,
      8,
      'BroadCanopies',
    );
    this.bushes = this.createMesh(materials.bushGeometry, materials.bushMaterial, 8, 'RoadsideBushes');
    this.rocks = this.createMesh(materials.rockGeometry, materials.rockMaterial, 8, 'RoadsideRocks');
    this.grass = this.createMesh(materials.grassGeometry, materials.grassMaterial, 48, 'GrassClumps');
  }

  private createMesh(
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    count: number,
    name: string,
  ): THREE.InstancedMesh {
    const mesh = new THREE.InstancedMesh(geometry, material, count);
    mesh.name = name;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);
    return mesh;
  }

  public getObject3D(): THREE.Group {
    return this.group;
  }

  public setSegmentIndex(segmentIndex: number): void {
    this.segmentIndex = segmentIndex;
    this.swayingInstances.length = 0;
    const variation = ((segmentIndex % 4) + 4) % 4;
    const density = THREE.MathUtils.clamp(
      this.densityOverride ?? this.config.environmentDensity,
      0.25,
      1,
    );
    const treeCount = Math.max(4, Math.round((5 + variation % 3) * density));
    const evenTreeCount = treeCount % 2 === 0 ? treeCount : treeCount - 1;
    const treesPerSide = evenTreeCount / 2;
    const matrix = this.matrix;

    this.trunks.count = evenTreeCount;
    this.pines.count = 16;
    this.canopies.count = 8;
    this.bushes.count = Math.max(4, Math.round((5 + variation) * density));
    this.rocks.count = Math.max(4, Math.round((4 + (variation % 3)) * density));
    this.grass.count = Math.max(12, Math.round(32 * density));

    let trunkIndex = 0;
    let pineIndex = 0;
    let canopyIndex = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < treesPerSide; i++) {
        const seed = 7919 * (segmentIndex + 1) + side * 101 + i * 37;
        const z = (this.hash(seed) - 0.5) * (this.segmentLength - 10);
        const x = side * (10 + this.hash(seed + 11) * 12);
        const height = 4.2 + this.hash(seed + 23) * 4.1;
        const trunkScale = new THREE.Vector3(0.8, height, 0.8);
        this.composeAt(x, height / 2 - 0.02, z, trunkScale);
        this.trunks.setMatrixAt(trunkIndex++, matrix);

        const isBroad = (i + variation) % 3 === 0;
        if (isBroad && canopyIndex < this.canopies.count) {
          const canopyScale = new THREE.Vector3(1.8, 2.1, 1.8);
          const canopyY = height * 0.78;
          this.composeAt(x, canopyY, z, canopyScale);
          this.canopies.setMatrixAt(canopyIndex, matrix);
          this.swayingInstances.push({
            target: 'canopy',
            index: canopyIndex++,
            x,
            y: canopyY,
            z,
            scale: canopyScale,
            phase: this.hash(seed + 31) * Math.PI * 2,
          });
        } else {
          for (const layer of [0, 1]) {
            const canopyScale = new THREE.Vector3(
              1.35 + this.hash(seed + layer * 41) * 0.5,
              2.1 + this.hash(seed + layer * 43) * 0.8,
              1.35 + this.hash(seed + layer * 47) * 0.5,
            );
            const canopyY = height * (layer === 0 ? 0.57 : 0.83);
            this.composeAt(x, canopyY, z, canopyScale);
            this.pines.setMatrixAt(pineIndex, matrix);
            this.swayingInstances.push({
              target: 'pine',
              index: pineIndex++,
              x,
              y: canopyY,
              z,
              scale: canopyScale,
              phase: this.hash(seed + layer * 53) * Math.PI * 2,
            });
          }

        }
      }
    }
    this.pines.count = pineIndex;
    this.canopies.count = canopyIndex;

    this.populateSmallScenery(segmentIndex, variation);
    for (const mesh of [
      this.trunks,
      this.pines,
      this.canopies,
      this.bushes,
      this.rocks,
      this.grass,
    ]) {
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  public setDensity(density: number): void {
    this.densityOverride = density;
    this.setSegmentIndex(this.segmentIndex);
  }

  private populateSmallScenery(segmentIndex: number, variation: number): void {
    let bushIndex = 0;
    let rockIndex = 0;
    let grassIndex = 0;
    const curbEdge = this.config.roadWidth / 2 + this.config.curbWidth + 0.35;

    while (bushIndex < this.bushes.count) {
      const side = bushIndex % 2 === 0 ? -1 : 1;
      const seed = segmentIndex * 131 + bushIndex * 29 + 17;
      const x = side * (curbEdge + 2 + this.hash(seed) * 3.5);
      const z = (this.hash(seed + 1) - 0.5) * (this.segmentLength - 6);
      const bushScale = 0.55 + this.hash(seed + 2) * 0.7;
      this.composeAt(
        x,
        bushScale * 0.72 - 0.02,
        z,
        new THREE.Vector3(bushScale, bushScale, bushScale),
      );
      this.bushes.setMatrixAt(bushIndex++, this.matrix);
    }

    while (rockIndex < this.rocks.count) {
      const side = rockIndex % 2 === 0 ? -1 : 1;
      const seed = segmentIndex * 193 + rockIndex * 31 + variation;
      const size = 0.45 + this.hash(seed) * 0.65;
      this.composeAt(
        side * (curbEdge + 1.7 + this.hash(seed + 1) * 4.5),
        size * 0.4 - 0.02,
        (this.hash(seed + 2) - 0.5) * (this.segmentLength - 8),
        new THREE.Vector3(size, size * 0.75, size),
      );
      this.rocks.setMatrixAt(rockIndex++, this.matrix);
    }

    while (grassIndex < this.grass.count) {
      const side = grassIndex % 2 === 0 ? -1 : 1;
      const seed = segmentIndex * 211 + grassIndex * 19 + 5;
      const size = 0.55 + this.hash(seed) * 1.05;
      const x = side * (curbEdge + 2 + this.hash(seed + 1) * 8);
      const z = (this.hash(seed + 2) - 0.5) * (this.segmentLength - 4);
      const rotation = this.hash(seed + 3) * Math.PI;
      this.position.set(x, size * 0.3, z);
      this.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotation);
      this.scale.set(size, size, size);
      this.matrix.compose(this.position, this.quaternion, this.scale);
      this.grass.setMatrixAt(grassIndex++, this.matrix);
    }
  }

  private composeAt(x: number, y: number, z: number, scale: THREE.Vector3): void {
    this.position.set(x, y, z);
    this.quaternion.identity();
    this.matrix.compose(this.position, this.quaternion, scale);
  }

  private hash(value: number): number {
    const x = Math.sin(value * 12.9898) * 43758.5453;
    return x - Math.floor(x);
  }

  public update(deltaTime: number, active: boolean): void {
    if (!active) {
      return;
    }
    this.time += deltaTime;
    for (const instance of this.swayingInstances) {
      const sway = Math.sin(this.time * 0.9 + instance.phase) * 0.012;
      this.quaternion.setFromAxisAngle(this.windAxis, sway);
      this.position.set(instance.x, instance.y, instance.z);
      this.matrix.compose(this.position, this.quaternion, instance.scale);
      if (instance.target === 'pine') {
        this.pines.setMatrixAt(instance.index, this.matrix);
      } else {
        this.canopies.setMatrixAt(instance.index, this.matrix);
      }
    }
    this.pines.instanceMatrix.needsUpdate = true;
    this.canopies.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.group.clear();
    this.swayingInstances.length = 0;
  }
}
