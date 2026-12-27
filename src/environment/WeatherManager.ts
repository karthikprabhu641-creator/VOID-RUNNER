import * as THREE from 'three';

export class WeatherManager {
  private readonly group = new THREE.Group();
  private readonly geometry = new THREE.BufferGeometry();
  private readonly points: THREE.Points;
  private readonly positions: Float32Array;
  private readonly phases: Float32Array;
  private count = 0;
  private time = 0;

  constructor(scene: THREE.Scene, count: number) {
    this.group.name = 'AmbientParticles';
    this.positions = new Float32Array(count * 3);
    this.phases = new Float32Array(count);
    this.setParticleCount(count);

    const material = new THREE.PointsMaterial({
      color: 0xb9ad82,
      size: 0.12,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(this.geometry, material);
    this.points.name = 'DustAndLeafParticles';
    this.points.frustumCulled = false;
    this.group.add(this.points);
    scene.add(this.group);
  }

  public setParticleCount(count: number): void {
    this.count = Math.min(this.phases.length, Math.max(0, Math.floor(count)));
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
    this.geometry.setDrawRange(0, this.count);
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
      this.positions[offset + 1] += deltaTime * (0.08 + (i % 5) * 0.025);
      this.positions[offset] += Math.sin(this.time + this.phases[i]) * windStrength * deltaTime;
      this.positions[offset + 2] += Math.cos(this.time * 0.4 + this.phases[i]) *
        windStrength * deltaTime;

      if (this.positions[offset + 1] > 7) {
        this.positions[offset + 1] = 0.3;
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
