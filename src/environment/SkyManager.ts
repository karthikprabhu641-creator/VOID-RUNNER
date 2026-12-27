import * as THREE from 'three';
import { Sky } from 'three/examples/jsm/objects/Sky.js';
import type { LightingConfig } from '../config/GameConfig';
import type { WorldConfig } from '../worlds/WorldConfig';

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

  public setWorldConfig(config: WorldConfig): void {
    this.sky.visible = config.id !== 'cyber';
    const uniforms = this.sky.material.uniforms;
    uniforms['turbidity'].value = config.sky.turbidity;
    uniforms['rayleigh'].value = config.sky.rayleigh;
    uniforms['mieCoefficient'].value = config.sky.mieCoefficient;
    uniforms['mieDirectionalG'].value = config.sky.mieDirectionalG;
    uniforms['sunPosition'].value.set(
      config.lighting.sunPosition.x,
      config.lighting.sunPosition.y,
      config.lighting.sunPosition.z,
    ).normalize();
  }

  public dispose(): void {
    this.scene.remove(this.sky);
    this.sky.geometry.dispose();
    this.sky.material.dispose();
  }
}
