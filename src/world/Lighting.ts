import * as THREE from 'three';
import type { LightingConfig } from '../config/GameConfig';
import type { WorldConfig } from '../worlds/WorldConfig';

/**
 * Configures foundational PBR outdoor lighting:
 * sky/ground hemisphere bounce, subtle ambient fill, and shadow-casting directional sunlight.
 */
export class Lighting {
  private readonly group = new THREE.Group();
  private readonly hemisphereLight: THREE.HemisphereLight;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly sunLight: THREE.DirectionalLight;

  private baseSunZ: number;
  private readonly baseTargetZ = -45;
  private shadowTexelSize: number;
  private readonly shadowCameraSize: number;
  private shadowMapSize: number;

  constructor(config: LightingConfig, shadowMapSize: number) {
    this.group.name = 'LightingRig';
    this.baseSunZ = config.sunPosition.z;
    this.shadowCameraSize = config.shadowCameraSize;
    this.shadowMapSize = shadowMapSize;
    this.shadowTexelSize = (config.shadowCameraSize * 2) / Math.max(shadowMapSize, 1);

    this.hemisphereLight = new THREE.HemisphereLight(
      config.hemisphereSkyColor,
      config.hemisphereGroundColor,
      config.hemisphereIntensity,
    );
    this.group.add(this.hemisphereLight);

    this.ambientLight = new THREE.AmbientLight(config.ambientColor, config.ambientIntensity);
    this.group.add(this.ambientLight);

    this.sunLight = new THREE.DirectionalLight(config.sunColor, config.sunIntensity);
    this.sunLight.position.set(
      config.sunPosition.x,
      config.sunPosition.y,
      config.sunPosition.z,
    );
    this.sunLight.target.position.set(0, 0, this.baseTargetZ);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.radius = 2;

    this.sunLight.shadow.mapSize.set(shadowMapSize, shadowMapSize);
    this.sunLight.shadow.camera.near = config.shadowCameraNear;
    this.sunLight.shadow.camera.far = config.shadowCameraFar;

    const halfSize = config.shadowCameraSize;
    this.sunLight.shadow.camera.left = -halfSize;
    this.sunLight.shadow.camera.right = halfSize;
    this.sunLight.shadow.camera.top = halfSize;
    this.sunLight.shadow.camera.bottom = -halfSize;
    this.sunLight.shadow.bias = config.shadowBias;
    this.sunLight.shadow.normalBias = config.shadowNormalBias;

    this.group.add(this.sunLight);
    this.group.add(this.sunLight.target);
  }

  /**
   * Advances the directional shadow frustum along -Z in texel-snapped steps
   * so shadows remain sharp without shimmering as the player runs forward.
   */
  public followPlayerZ(playerZ: number): void {
    const snappedZ = Math.round(playerZ / this.shadowTexelSize) * this.shadowTexelSize;
    this.sunLight.position.z = this.baseSunZ + snappedZ;
    this.sunLight.target.position.z = this.baseTargetZ + snappedZ;
    this.sunLight.target.updateMatrixWorld();
  }

  public getObject3D(): THREE.Group {
    return this.group;
  }

  public setQuality(shadowMapSize: number, shadowsEnabled: boolean): void {
    this.sunLight.castShadow = shadowsEnabled;
    this.sunLight.shadow.map?.dispose();
    this.sunLight.shadow.map = null;
    const size = Math.max(256, Math.floor(shadowMapSize));
    this.sunLight.shadow.mapSize.set(size, size);
    this.shadowMapSize = size;
    this.shadowTexelSize = (this.shadowCameraSize * 2) / size;
  }

  public setWorldConfig(config: WorldConfig): void {
    const preset = config.lighting;
    this.hemisphereLight.color.setHex(preset.skyColor);
    this.hemisphereLight.groundColor.setHex(preset.groundColor);
    this.hemisphereLight.intensity = preset.hemisphereIntensity;
    this.ambientLight.color.setHex(preset.ambientColor);
    this.ambientLight.intensity = preset.ambientIntensity;
    this.sunLight.color.setHex(preset.sunColor);
    this.sunLight.intensity = preset.sunIntensity;
    this.baseSunZ = preset.sunPosition.z;
    this.sunLight.position.set(
      preset.sunPosition.x,
      preset.sunPosition.y,
      this.baseSunZ,
    );
    this.sunLight.shadow.mapSize.set(this.shadowMapSize, this.shadowMapSize);
    this.sunLight.shadow.map?.dispose();
    this.sunLight.shadow.map = null;
    this.sunLight.target.position.set(0, 0, this.baseTargetZ);
    this.sunLight.target.updateMatrixWorld();
  }

  public dispose(): void {
    this.sunLight.shadow.map?.dispose();
    this.hemisphereLight.dispose();
    this.ambientLight.dispose();
    this.sunLight.dispose();
    this.group.clear();
  }
}
