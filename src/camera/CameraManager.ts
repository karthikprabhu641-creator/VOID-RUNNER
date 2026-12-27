import * as THREE from 'three';
import { PlayerState } from '../player/PlayerConfig';
import type { CameraConfig, CameraOffsetConfig } from './CameraConfig';

/**
 * Third-person chase camera system.
 * Tracks horizontal lane changes, vertical jump arcs, forward running progression,
 * and prevents road clipping or excessive camera drop during sliding,
 * using pre-allocated vectors for zero per-frame allocations.
 */
export class CameraManager {
  private readonly camera: THREE.PerspectiveCamera;
  private readonly config: CameraConfig;

  private readonly targetAnchor = new THREE.Vector3(0, 0, 0);
  private targetState: PlayerState = PlayerState.IDLE;
  private groundY = 0;

  private distance: number;
  private height: number;
  private readonly lookAtOffset = new THREE.Vector3();

  private readonly desiredPosition = new THREE.Vector3();
  private readonly currentPosition = new THREE.Vector3();
  private readonly desiredLookAt = new THREE.Vector3();
  private readonly currentLookAt = new THREE.Vector3();

  constructor(config: CameraConfig, width: number, height: number) {
    this.config = config;
    this.distance = config.distance;
    this.height = config.height;
    this.lookAtOffset.set(
      config.lookAtOffset.x,
      config.lookAtOffset.y,
      config.lookAtOffset.z,
    );

    const safeAspect = Math.max(width, 1) / Math.max(height, 1);
    this.camera = new THREE.PerspectiveCamera(config.fov, safeAspect, config.near, config.far);

    this.snapToTarget();
  }

  public setGroundY(groundY: number): void {
    this.groundY = groundY;
  }

  /**
   * Updates the target player position and state without allocating vectors.
   */
  public setTargetPosition(
    x: number,
    y: number,
    z: number,
    state: PlayerState = this.targetState,
  ): void {
    this.targetAnchor.set(x, y, z);
    this.targetState = state;
  }

  /**
   * Updates camera follow distance/height and look-at offset from configuration.
   */
  public setOffsets(followOffset: CameraOffsetConfig, lookAtOffset: CameraOffsetConfig): void {
    this.height = followOffset.y;
    this.distance = followOffset.z;
    this.lookAtOffset.set(lookAtOffset.x, lookAtOffset.y, lookAtOffset.z);
  }

  private computeDesiredVectors(): void {
    const followedX = this.targetAnchor.x * this.config.laneFollowFactor;
    const heightAboveGround = Math.max(0, this.targetAnchor.y - this.groundY);
    const slideOffset =
      this.targetState === PlayerState.SLIDING ? this.config.slideHeightOffset : 0;

    const rawDesiredY =
      this.groundY +
      this.height +
      heightAboveGround * this.config.jumpVerticalFollow +
      slideOffset;

    const clampedY = Math.max(rawDesiredY, this.groundY + this.config.minHeightAboveGround);

    this.desiredPosition.set(followedX, clampedY, this.targetAnchor.z + this.distance);

    this.desiredLookAt.set(
      followedX + this.lookAtOffset.x,
      this.groundY +
        this.lookAtOffset.y +
        heightAboveGround * this.config.jumpVerticalFollow * 0.5,
      this.targetAnchor.z + this.lookAtOffset.z,
    );
  }

  private applyCameraTransform(): void {
    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);

    const { pitch, yaw, roll } = this.config.rotation;
    if (pitch !== 0) {
      this.camera.rotateX(pitch);
    }
    if (yaw !== 0) {
      this.camera.rotateY(yaw);
    }
    if (roll !== 0) {
      this.camera.rotateZ(roll);
    }
  }

  /**
   * Immediately aligns camera position and orientation with the current anchor.
   */
  public snapToTarget(): void {
    this.computeDesiredVectors();
    this.currentPosition.copy(this.desiredPosition);
    this.currentLookAt.copy(this.desiredLookAt);
    this.applyCameraTransform();
  }

  /**
   * Smoothly interpolates camera position per axis and look-at target using exponential damping.
   */
  public update(deltaTime: number): void {
    this.computeDesiredVectors();

    const { horizontal, vertical, forward, lookAt } = this.config.followSmoothing;
    const alphaX = 1 - Math.exp(-horizontal * deltaTime);
    const alphaY = 1 - Math.exp(-vertical * deltaTime);
    const alphaZ = 1 - Math.exp(-forward * deltaTime);
    const alphaLook = 1 - Math.exp(-lookAt * deltaTime);

    this.currentPosition.x += (this.desiredPosition.x - this.currentPosition.x) * alphaX;
    this.currentPosition.y += (this.desiredPosition.y - this.currentPosition.y) * alphaY;
    this.currentPosition.z += (this.desiredPosition.z - this.currentPosition.z) * alphaZ;

    // Prevent interpolated height from dipping below the ground safety threshold.
    const minWorldY = this.groundY + this.config.minHeightAboveGround;
    if (this.currentPosition.y < minWorldY) {
      this.currentPosition.y = minWorldY;
    }

    this.currentLookAt.lerp(this.desiredLookAt, alphaLook);
    this.applyCameraTransform();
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
