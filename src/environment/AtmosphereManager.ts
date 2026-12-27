import * as THREE from 'three';
import type { SceneConfig } from '../config/GameConfig';

export class AtmosphereManager {
  constructor(private readonly scene: THREE.Scene, private readonly config: SceneConfig) {
    this.apply();
  }

  public setEnabled(enabled: boolean): void {
    if (!enabled) {
      this.scene.fog = null;
      return;
    }
    this.apply();
  }

  private apply(): void {
    this.scene.fog = new THREE.Fog(
      this.config.fogColor,
      this.config.fogNear,
      this.config.fogFar,
    );
  }
}
