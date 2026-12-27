import * as THREE from 'three';
import type { MovementConfig } from '../config/MovementConfig';
import { PlayerState } from './PlayerConfig';

export type LaneIndex = -1 | 0 | 1;
export type LaneChangeListener = (laneIndex: LaneIndex) => void;

export interface MovementStepResult {
  readonly desiredState: PlayerState;
  readonly justLanded: boolean;
  readonly isAirborne: boolean;
  readonly isSliding: boolean;
  readonly visualLeanZ: number;
  readonly visualSlideBlend: number;
  readonly visualAirPitchX: number;
}

/**
 * Pure gameplay movement and vertical physics controller for the three-lane runner.
 * Independent of DOM/keyboard events; handles automatic forward progression,
 * bounded lane switching, jumping with gravity, and timed sliding posture.
 */
export class PlayerMovement {
  private readonly config: MovementConfig;
  private readonly position = new THREE.Vector3();

  private laneIndex: LaneIndex = 0;
  private forwardSpeed: number;
  private velocityY = 0;
  private grounded = true;
  private sliding = false;
  private slideTimer = 0;
  private landing = false;
  private landingTimer = 0;
  private active = false;

  private visualLeanZ = 0;
  private visualSlideBlend = 0;
  private visualAirPitchX = 0;
  private readonly laneListeners = new Set<LaneChangeListener>();
  private readonly startPosition: THREE.Vector3;

  constructor(config: MovementConfig, startPosition?: { x: number; y: number; z: number }) {
    this.config = config;
    this.forwardSpeed = config.forwardSpeed;
    this.startPosition = new THREE.Vector3(
      startPosition?.x ?? 0,
      startPosition?.y ?? config.groundY,
      startPosition?.z ?? 0,
    );
    this.position.set(
      startPosition?.x ?? 0,
      startPosition?.y ?? config.groundY,
      startPosition?.z ?? 0,
    );
  }

  public setActive(active: boolean): void {
    this.active = active;
    if (!active) {
      this.visualLeanZ = 0;
    }
  }

  public isActive(): boolean {
    return this.active;
  }

  public setForwardSpeed(speed: number): void {
    this.forwardSpeed = Math.max(0, speed);
  }

  public getForwardSpeed(): number {
    return this.forwardSpeed;
  }

  public moveLeft(): boolean {
    if (!this.active) {
      return false;
    }
    if (this.laneIndex > -1) {
      this.laneIndex = (this.laneIndex - 1) as LaneIndex;
      this.emitLaneChange();
      return true;
    }
    return false;
  }

  public moveRight(): boolean {
    if (!this.active) {
      return false;
    }
    if (this.laneIndex < 1) {
      this.laneIndex = (this.laneIndex + 1) as LaneIndex;
      this.emitLaneChange();
      return true;
    }
    return false;
  }

  public onLaneChange(listener: LaneChangeListener): () => void {
    this.laneListeners.add(listener);
    return () => {
      this.laneListeners.delete(listener);
    };
  }

  private emitLaneChange(): void {
    for (const listener of this.laneListeners) {
      listener(this.laneIndex);
    }
  }

  public jump(): boolean {
    if (!this.active || !this.grounded || this.sliding) {
      return false;
    }
    this.grounded = false;
    this.landing = false;
    this.landingTimer = 0;
    this.velocityY = this.config.jumpVelocity;
    return true;
  }

  public slide(): boolean {
    if (!this.active || !this.grounded || this.sliding) {
      return false;
    }
    this.sliding = true;
    this.landing = false;
    this.landingTimer = 0;
    this.slideTimer = this.config.slideDuration;
    return true;
  }

  public update(deltaTime: number): MovementStepResult {
    let justLanded = false;

    if (this.active) {
      this.position.z -= this.forwardSpeed * deltaTime;
    }

    // Smooth lateral lane interpolation.
    const targetX = this.laneIndex * this.config.laneWidth;
    const dx = targetX - this.position.x;
    const laneAlpha = 1 - Math.exp(-this.config.laneChangeSpeed * deltaTime);

    if (Math.abs(dx) < 0.002) {
      this.position.x = targetX;
    } else {
      this.position.x += dx * laneAlpha;
    }

    // Subtle body banking toward the target lane, smoothly returning to upright.
    const normalizedDelta = THREE.MathUtils.clamp(dx / this.config.laneWidth, -1, 1);
    const targetLeanZ = this.active ? -normalizedDelta * this.config.laneLeanAngle : 0;
    const leanAlpha = 1 - Math.exp(-14 * deltaTime);
    this.visualLeanZ += (targetLeanZ - this.visualLeanZ) * leanAlpha;

    // Vertical jump & gravity integration.
    if (!this.grounded) {
      this.velocityY -= this.config.gravity * deltaTime;
      this.position.y += this.velocityY * deltaTime;

      if (this.position.y <= this.config.groundY) {
        this.position.y = this.config.groundY;
        this.velocityY = 0;
        this.grounded = true;
        this.landing = true;
        this.landingTimer = this.config.landingDuration;
        justLanded = true;
      }
    }

    // Timed slide lifecycle.
    if (this.sliding) {
      this.slideTimer -= deltaTime;
      if (this.slideTimer <= 0) {
        this.sliding = false;
        this.slideTimer = 0;
      }
    }

    // Timed landing recovery window.
    if (this.landing) {
      this.landingTimer -= deltaTime;
      if (this.landingTimer <= 0) {
        this.landing = false;
        this.landingTimer = 0;
      }
    }

    const slideTarget = this.sliding ? 1 : 0;
    const slideBlendAlpha = 1 - Math.exp(-16 * deltaTime);
    this.visualSlideBlend += (slideTarget - this.visualSlideBlend) * slideBlendAlpha;
    if (Math.abs(slideTarget - this.visualSlideBlend) < 0.002) {
      this.visualSlideBlend = slideTarget;
    }

    const targetAirPitch = !this.grounded
      ? THREE.MathUtils.clamp(-this.velocityY * 0.015, -0.14, 0.1)
      : 0;
    this.visualAirPitchX += (targetAirPitch - this.visualAirPitchX) * (1 - Math.exp(-10 * deltaTime));

    let desiredState: PlayerState;
    if (!this.active) {
      desiredState = PlayerState.IDLE;
    } else if (!this.grounded) {
      desiredState = this.velocityY >= 0 ? PlayerState.JUMPING : PlayerState.FALLING;
    } else if (this.sliding) {
      desiredState = PlayerState.SLIDING;
    } else {
      desiredState = PlayerState.RUNNING;
    }

    return {
      desiredState,
      justLanded,
      isAirborne: !this.grounded,
      isSliding: this.sliding,
      visualLeanZ: this.visualLeanZ,
      visualSlideBlend: this.visualSlideBlend,
      visualAirPitchX: this.visualAirPitchX,
    };
  }

  public getPosition(): THREE.Vector3 {
    return this.position;
  }

  public getLaneIndex(): LaneIndex {
    return this.laneIndex;
  }

  public isGrounded(): boolean {
    return this.grounded;
  }

  public isSliding(): boolean {
    return this.sliding;
  }

  public getColliderHeight(): number {
    return THREE.MathUtils.lerp(
      this.config.standingHeight,
      this.config.slidingHeight,
      this.visualSlideBlend,
    );
  }

  public reset(): void {
    this.laneIndex = 0;
    this.position.copy(this.startPosition);
    this.velocityY = 0;
    this.grounded = true;
    this.sliding = false;
    this.slideTimer = 0;
    this.landing = false;
    this.landingTimer = 0;
    this.visualLeanZ = 0;
    this.visualSlideBlend = 0;
    this.visualAirPitchX = 0;
    this.forwardSpeed = this.config.forwardSpeed;
    this.active = false;
  }

  public dispose(): void {
    this.laneListeners.clear();
  }
}
