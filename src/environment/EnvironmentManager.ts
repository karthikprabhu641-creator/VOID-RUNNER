import * as THREE from 'three';
import type { LightingConfig, SceneConfig } from '../config/GameConfig';
import type { EnvironmentConfig } from './EnvironmentConfig';
import { AtmosphereManager } from './AtmosphereManager';
import { SkyManager } from './SkyManager';
import { WeatherManager } from './WeatherManager';
import type { WorldConfig } from '../worlds/WorldConfig';

export class EnvironmentManager {
  private readonly skyManager?: SkyManager;
  private readonly atmosphereManager: AtmosphereManager;
  private readonly weatherManager: WeatherManager;
  private disposed = false;

  constructor(
    private readonly scene: THREE.Scene,
    config: EnvironmentConfig,
    sceneConfig: SceneConfig,
    lightingConfig: LightingConfig,
  ) {
    this.atmosphereManager = new AtmosphereManager(scene, sceneConfig);
    if (config.skyEnabled) {
      this.skyManager = new SkyManager(scene, lightingConfig);
    }
    this.atmosphereManager.setEnabled(config.fogEnabled);
    this.weatherManager = new WeatherManager(scene, config.particleCount);
    this.windStrength = config.windStrength;
  }

  private readonly windStrength: number;

  public setParticleCount(count: number): void {
    this.weatherManager.setParticleCount(count);
  }

  public setWorldConfig(worldConfig: WorldConfig): void {
    this.atmosphereManager.setWorldConfig(worldConfig);
    this.skyManager?.setWorldConfig(worldConfig);
    this.weatherManager.setWorldConfig(worldConfig);
  }

  public update(
    deltaTime: number,
    playerPosition: THREE.Vector3,
    active: boolean,
  ): void {
    if (!this.disposed) {
      this.skyManager?.followPlayer(playerPosition);
      this.weatherManager.update(deltaTime, playerPosition, active, this.windStrength);
    }
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    this.weatherManager.dispose(this.scene);
    this.skyManager?.dispose();
  }
}
