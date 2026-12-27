import * as THREE from 'three';
import type { LaneIndex, ObstacleBounds, ObstacleType } from './ObstacleTypes';
import type { ObstaclePalette } from '../worlds/WorldConfig';

export class Obstacle {
  private readonly group = new THREE.Group();
  private bounds: ObstacleBounds = {
    width: 1,
    height: 1,
    depth: 1,
    laneOffset: 0,
    y: 0.5,
  };
  private type: ObstacleType = 'blocker';
  private palette: ObstaclePalette = {
    ground: 0x95613a,
    overhead: 0x705033,
    blocker: 0x77502f,
    moving: 0x657a50,
    hazard: 0x687548,
    emissive: 0x21170b,
  };
  private lane: LaneIndex = 0;
  private active = false;
  private passed = false;
  private phase = 0;
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor() {
    this.group.name = 'PooledObstacle';
  }

  public activate(
    type: ObstacleType,
    lane: LaneIndex,
    laneWidth: number,
    z: number,
    seed: number,
    palette: ObstaclePalette,
  ): void {
    this.clearVisual();
    this.type = type;
    this.palette = palette;
    this.lane = lane;
    this.phase = seed * 0.013;
    this.group.visible = true;
    this.active = true;
    this.passed = false;
    this.buildVisual(laneWidth);
    this.group.position.set(lane * laneWidth, 0, z);
  }

  public setPalette(palette: ObstaclePalette): void {
    this.palette = palette;
    const mesh = this.group.children.find(
      (child): child is THREE.Mesh => child instanceof THREE.Mesh &&
        child.name === `${this.type}-obstacle`,
    );
    if (!mesh) {
      return;
    }
    const material = mesh.material;
    if (material instanceof THREE.MeshStandardMaterial) {
      material.color.setHex(palette[this.type]);
      material.emissive.setHex(palette.emissive);
    }
  }

  private clearVisual(): void {
    for (const child of [...this.group.children]) {
      this.group.remove(child);
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          material.dispose();
        }
      }
    }
    this.disposables.length = 0;
  }

  private trackDisposable<T extends { dispose: () => void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  private buildVisual(laneWidth: number): void {
    let width = 1.6;
    let height = 1.15;
    let depth = 0.55;
    let y = height / 2;
    let color = 0xb45309;
    let emissive = 0x271000;

    if (this.type === 'overhead') {
      width = 2.55;
      height = 1.18;
      depth = 0.38;
      y = 1.55;
      color = 0x475569;
      emissive = 0x0f172a;
    } else if (this.type === 'blocker') {
      width = 1.8;
      height = 1.7;
      depth = 1.2;
      y = height / 2;
      color = 0x7c2d12;
    } else if (this.type === 'moving') {
      width = 1.25;
      height = 1.45;
      depth = 0.5;
      y = height / 2;
      color = 0x7c3aed;
      emissive = 0x2e1065;
    } else if (this.type === 'hazard') {
      width = 2.1;
      height = 0.48;
      depth = 0.75;
      y = height / 2;
      color = 0x4d7c0f;
    }
    color = this.palette[this.type];
    emissive = this.palette.emissive;

    const geometry = this.trackDisposable(new THREE.BoxGeometry(width, height, depth));
    const material = this.trackDisposable(new THREE.MeshStandardMaterial({
      color,
      emissive,
      emissiveIntensity: 0.12,
      roughness: 0.72,
      metalness: this.type === 'overhead' ? 0.45 : 0.12,
    }));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = `${this.type}-obstacle`;
    mesh.position.y = y;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    this.group.add(mesh);

    if (this.type === 'overhead') {
      const postGeometry = this.trackDisposable(new THREE.BoxGeometry(0.22, 1.55, 0.22));
      const postMaterial = this.trackDisposable(new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.6,
        metalness: 0.35,
      }));
      for (const side of [-1, 1]) {
        const post = new THREE.Mesh(postGeometry, postMaterial);
        post.position.set(side * (width / 2 - 0.12), 0.775, 0);
        post.castShadow = true;
        this.group.add(post);
      }
    }

    this.bounds = {
      width,
      height,
      depth,
      laneOffset: this.lane * laneWidth,
      y,
    };
  }

  public update(_deltaTime: number, elapsedTime: number): void {
    if (!this.active) {
      return;
    }
    if (this.type === 'moving') {
      const amplitude = 0.9;
      this.group.position.x =
        this.bounds.laneOffset + Math.sin(elapsedTime * 1.8 + this.phase) * amplitude;
    } else if (this.type === 'hazard') {
      this.group.rotation.y = Math.sin(elapsedTime * 0.8 + this.phase) * 0.08;
    }
  }

  public getPosition(): THREE.Vector3 {
    return this.group.position;
  }

  public getBounds(): ObstacleBounds {
    return this.bounds;
  }

  public getType(): ObstacleType {
    return this.type;
  }

  public isActive(): boolean {
    return this.active;
  }

  public markPassed(): boolean {
    if (!this.active || this.passed) {
      return false;
    }
    this.passed = true;
    return true;
  }

  public deactivate(): void {
    this.active = false;
    this.group.visible = false;
  }

  public getObject3D(): THREE.Group {
    return this.group;
  }

  public dispose(): void {
    this.clearVisual();
    for (const resource of this.disposables) {
      resource.dispose();
    }
    this.disposables.length = 0;
    this.group.clear();
  }
}
