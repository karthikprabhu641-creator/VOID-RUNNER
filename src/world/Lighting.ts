import * as THREE from 'three';
import type { LightingConfig } from '../config/GameConfig';

/**
 * Configures foundational PBR outdoor lighting:
 * sky/ground hemisphere bounce, subtle ambient fill, and shadow-casting directional sunlight.
 */
export class Lighting {
  private readonly group = new THREE.Group();
  private readonly hemisphereLight: THREE.HemisphereLight;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly sunLight: THREE.DirectionalLight;

  constructor(config: LightingConfig, shadowMapSize: number) {
    this.group.name = 'LightingRig';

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
    this.sunLight.target.position.set(0, 0, -45);
    this.sunLight.castShadow = true;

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

  public getObject3D(): THREE.Group {
    return this.group;
  }

  public dispose(): void {
    this.sunLight.shadow.map?.dispose();
    this.hemisphereLight.dispose();
    this.ambientLight.dispose();
    this.sunLight.dispose();
    this.group.clear();
  }
}
