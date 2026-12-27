import * as THREE from 'three';
import type { AssetManager } from '../assets/AssetManager';
import { PlayerAnimator } from './PlayerAnimator';
import {
  type AnimationName,
  DEFAULT_PLAYER_CONFIG,
  type PlayerConfig,
  PlayerState,
} from './PlayerConfig';
import { PlayerModel } from './PlayerModel';
import { PlayerStateMachine, type PlayerStateChangeListener } from './PlayerState';

const STATE_TO_ANIMATION: Readonly<Record<PlayerState, AnimationName>> = {
  [PlayerState.IDLE]: 'idle',
  [PlayerState.RUNNING]: 'run',
  [PlayerState.JUMPING]: 'jump',
  [PlayerState.SLIDING]: 'slide',
  [PlayerState.FALLING]: 'fall',
  [PlayerState.DEAD]: 'fall',
};

/**
 * Main player controller coordinating character model loading, skeletal animation,
 * position/rotation transform, and state transitions.
 */
export class Player {
  private readonly root = new THREE.Group();
  private readonly config: PlayerConfig;
  private readonly stateMachine: PlayerStateMachine;
  private readonly model: PlayerModel;
  private readonly animator: PlayerAnimator;

  private initialized = false;
  private disposed = false;

  constructor(assetManager: AssetManager, config: PlayerConfig = DEFAULT_PLAYER_CONFIG) {
    this.config = config;
    this.root.name = 'PlayerRoot';
    this.root.position.set(
      config.startPosition.x,
      config.startPosition.y,
      config.startPosition.z,
    );

    this.stateMachine = new PlayerStateMachine(config.defaultState);
    this.model = new PlayerModel(assetManager, config);
    this.animator = new PlayerAnimator(config);

    this.root.add(this.model.getRoot());
  }

  public async initialize(): Promise<void> {
    if (this.disposed || this.initialized) {
      return;
    }

    await this.model.load();
    if (this.disposed) {
      return;
    }

    this.animator.initialize(
      this.model.getRoot(),
      this.model.getAnimations(),
      this.model.isFallback(),
    );

    const initialAnimation = STATE_TO_ANIMATION[this.stateMachine.getState()];
    this.animator.play(initialAnimation, 0);
    this.initialized = true;
  }

  public setState(nextState: PlayerState): boolean {
    const transitioned = this.stateMachine.transitionTo(nextState);
    if (!transitioned) {
      return false;
    }

    if (this.initialized) {
      const targetAnim = STATE_TO_ANIMATION[nextState];
      if (!this.animator.play(targetAnim)) {
        // Safe fallback to idle if a future state's clip is not yet present.
        if (targetAnim !== 'idle') {
          this.animator.play('idle');
        }
      }
    }

    return true;
  }

  public getState(): PlayerState {
    return this.stateMachine.getState();
  }

  public onStateChange(listener: PlayerStateChangeListener): () => void {
    return this.stateMachine.onChange(listener);
  }

  public update(deltaTime: number): void {
    if (!this.initialized || this.disposed) {
      return;
    }

    this.stateMachine.update(deltaTime);
    this.animator.update(deltaTime);
  }

  public setPosition(x: number, y: number, z: number): void {
    this.root.position.set(x, y, z);
  }

  public getPosition(): THREE.Vector3 {
    return this.root.position;
  }

  public setRotationY(radians: number): void {
    this.root.rotation.y = radians;
  }

  public getRotation(): THREE.Euler {
    return this.root.rotation;
  }

  public getObject3D(): THREE.Group {
    return this.root;
  }

  public getConfig(): PlayerConfig {
    return this.config;
  }

  public getAvailableAnimations(): AnimationName[] {
    return this.animator.getAvailableAnimations();
  }

  public isUsingFallbackModel(): boolean {
    return this.model.isFallback();
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    this.animator.dispose();
    this.model.dispose();
    this.stateMachine.dispose();
    this.root.clear();
  }
}
