import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import type { LightingConfig } from '../config/GameConfig';

export class SkyManager {
  private readonly sky: Sky;

  constructor(
    private readonly scene: THREE.Scene,
    config: LightingConfig,
  ) {
    this.sky = new Sky();
    this.sky.name = 'AtmosphericSky';
    this.sky.scale.setScalar(300);
    const uniforms = this.sky.material.uniforms;
    uniforms['turbidity'].value = 7.5;
    uniforms['rayleigh'].value = 1.8;
    uniforms['mieCoefficient'].value = 0.004;
    uniforms['mieDirectionalG'].value = 0.82;
    uniforms['sunPosition'].value.set(
      config.sunPosition.x,
      config.sunPosition.y,
      config.sunPosition.z,
    ).normalize();
    this.scene.add(this.sky);
  }

  public followPlayer(position: THREE.Vector3): void {
    this.sky.position.copy(position);
  }

  public dispose(): void {
    this.scene.remove(this.sky);
    this.sky.geometry.dispose();
    this.sky.material.dispose();
  }
}
