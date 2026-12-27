import * as THREE from 'three';
import type { WorldConfig } from '../worlds/WorldConfig';

export class WeatherManager {
  private readonly group = new THREE.Group();
  private readonly geometry = new THREE.BufferGeometry();
  private readonly points: THREE.Points;
  private readonly positions: Float32Array;
  private readonly phases: Float32Array;
  private count: number;
  private qualityCount: number;
  private density = 1;
  private style: WorldConfig['particleStyle'] = 'leaves';
  private windDirection = 1;
  private time = 0;

  constructor(scene: THREE.Scene, capacity: number) {
    this.group.name = 'AmbientParticles';
    this.positions = new Float32Array(capacity * 3);
    this.phases = new Float32Array(capacity);
    this.qualityCount = capacity;
    this.count = capacity;

    const material = new THREE.PointsMaterial({
      color: 0xb9ad82,
      size: 0.12,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geometry, material);
    this.points.name = 'AmbientParticles';
    this.points.frustumCulled = false;
    this.group.add(this.points);
    this.initializePositions();
    scene.add(this.group);
  }

  private initializePositions(): void {
    for (let i = 0; i < this.phases.length; i++) {
      this.phases[i] = (i * 2.399963) % (Math.PI * 2);
      const offset = i * 3;
      const angle = this.phases[i];
      const radius = 5 + ((i * 17) % 24);
      this.positions[offset] = Math.cos(angle) * radius;
      this.positions[offset + 1] = 0.5 + ((i * 13) % 55) / 10;
      this.positions[offset + 2] = -8 - ((i * 23) % 56);
    }
    this.geometry.setAttribute(
      'position',
      new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage),
    );
    this.applyCount();
  }

  private applyCount(): void {
    this.count = Math.floor(this.qualityCount * this.density);
    this.geometry.setDrawRange(0, this.count);
  }

  public setParticleCount(count: number): void {
    this.qualityCount = Math.min(this.phases.length, Math.max(0, Math.floor(count)));
    this.applyCount();
  }

  public setWorldConfig(worldConfig: WorldConfig): void {
    this.style = worldConfig.particleStyle;
    this.density = THREE.MathUtils.clamp(worldConfig.particleDensity, 0, 1);
    this.windDirection = worldConfig.id === 'cyber' ? -1 : 1;
    const material = this.points.material as THREE.PointsMaterial;
    material.color.setHex(worldConfig.particleColor);
    material.opacity = this.style === 'snow' ? 0.68 : this.style === 'neon' ? 0.65 : 0.42;
    this.applyCount();
    this.initializePositions();
  }

  public update(
    deltaTime: number,
    playerPosition: THREE.Vector3,
    active: boolean,
    windStrength: number,
  ): void {
    if (!active) {
      return;
    }
    this.time += deltaTime;
    this.group.position.set(playerPosition.x, 0, playerPosition.z);
    for (let i = 0; i < this.count; i++) {
      const offset = i * 3;
      const snow = this.style === 'snow';
      const verticalDirection = snow ? -1 : 1;
      this.positions[offset + 1] +=
        verticalDirection * deltaTime * (snow ? 0.8 : 0.08 + (i % 5) * 0.025);
      this.positions[offset] +=
        (Math.sin(this.time + this.phases[i]) * windStrength +
          this.windDirection * (this.style === 'sand' ? 0.35 : 0.04)) * deltaTime;
      this.positions[offset + 2] +=
        Math.cos(this.time * 0.4 + this.phases[i]) * windStrength * deltaTime;

      const outsideVerticalRange = snow
        ? this.positions[offset + 1] < 0
        : this.positions[offset + 1] > 7;
      if (outsideVerticalRange) {
        this.positions[offset + 1] = snow ? 7 : 0.3;
        this.positions[offset] = Math.cos(this.phases[i]) * (5 + ((i * 17) % 24));
        this.positions[offset + 2] = -8 - ((i * 23) % 56);
      }
    }
    const position = this.geometry.getAttribute('position') as THREE.BufferAttribute;
    position.needsUpdate = true;
  }

  public dispose(scene: THREE.Scene): void {
    scene.remove(this.group);
    this.geometry.dispose();
    const material = this.points.material;
    if (material instanceof THREE.Material) {
      material.dispose();
    }
    this.group.clear();
  }
}
