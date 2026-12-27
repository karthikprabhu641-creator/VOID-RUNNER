import * as THREE from 'three';
import type { CameraConfig } from '../config/GameConfig';

/**
 * Third-person chase camera foundation.
 * Positioned behind and slightly above the future player anchor at origin (facing -Z),
 * using pre-allocated vectors and frame-rate-independent damping for zero loop allocations.
 */
export class CameraManager {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly config: CameraConfig;

  private readonly targetAnchor = new THREE.Vector3(0, 0, 0);
  private readonly followOffset = new THREE.Vector3();
  private readonly lookAtOffset = new THREE.Vector3();

  private readonly desiredPosition = new THREE.Vector3();
  private readonly currentPosition = new THREE.Vector3();
  private readonly desiredLookAt = new THREE.Vector3();
  private readonly currentLookAt = new THREE.Vector3();

  constructor(config: CameraConfig, width: number, height: number) {
    this.config = config;
    const safeAspect = Math.max(width, 1) / Math.max(height, 1);

    this.camera = new THREE.PerspectiveCamera(config.fov, safeAspect, config.near, config.far);

    this.followOffset.set(config.followOffset.x, config.followOffset.y, config.followOffset.z);
    this.lookAtOffset.set(config.lookAtOffset.x, config.lookAtOffset.y, config.lookAtOffset.z);

    this.snapToTarget();
  }

  /**
   * Updates the player anchor position without allocating vectors.
   */
  public setTargetPosition(x: number, y: number, z: number): void {
    this.targetAnchor.set(x, y, z);
  }

  /**
   * Updates the camera follow and look-at offsets relative to the target anchor.
   */
  public setOffsets(
    followOffset: { x: number; y: number; z: number },
    lookAtOffset: { x: number; y: number; z: number },
  ): void {
    this.followOffset.set(followOffset.x, followOffset.y, followOffset.z);
    this.lookAtOffset.set(lookAtOffset.x, lookAtOffset.y, lookAtOffset.z);
  }

  /**
   * Immediately aligns camera position and orientation with the current anchor.
   */
  public snapToTarget(): void {
    this.currentPosition.copy(this.targetAnchor).add(this.followOffset);
    this.currentLookAt.copy(this.targetAnchor).add(this.lookAtOffset);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  /**
   * Smoothly interpolates camera position and look-at target using exponential damping.
   */
  public update(deltaTime: number): void {
    this.desiredPosition.copy(this.targetAnchor).add(this.followOffset);
    this.desiredLookAt.copy(this.targetAnchor).add(this.lookAtOffset);

    const posAlpha = 1 - Math.exp(-this.config.positionDamping * deltaTime);
    const lookAlpha = 1 - Math.exp(-this.config.lookAtDamping * deltaTime);

    this.currentPosition.lerp(this.desiredPosition, posAlpha);
    this.currentLookAt.lerp(this.desiredLookAt, lookAlpha);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  public resize(width: number, height: number): void {
    const safeWidth = Math.max(width, 1);
    const safeHeight = Math.max(height, 1);
    this.camera.aspect = safeWidth / safeHeight;
    this.camera.updateProjectionMatrix();
  }

  public getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }
}
