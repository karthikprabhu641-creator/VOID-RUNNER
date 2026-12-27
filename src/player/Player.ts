import * as THREE from 'three';
import type { AssetManager } from '../assets/AssetManager';
import { DEFAULT_MOVEMENT_CONFIG, type MovementConfig } from '../config/MovementConfig';
import { PlayerAnimator } from './PlayerAnimator';
import {
  type AnimationName,
  DEFAULT_PLAYER_CONFIG,
  type PlayerConfig,
  PlayerState,
} from './PlayerConfig';
import { PlayerAction, PlayerInput } from './PlayerInput';
import { PlayerModel } from './PlayerModel';
import { type LaneChangeListener, type LaneIndex, PlayerMovement } from './PlayerMovement';
import { PlayerStateMachine, type PlayerStateChangeListener } from './PlayerState';
import type { CharacterSkinDefinition } from '../systems/customization/CharacterAppearance';
import type { AccessoryDefinition } from '../systems/customization/accessories/AccessoryRegistry';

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
 * three-lane movement physics, input handling, and state transitions.
 */
export class Player {
  private readonly root = new THREE.Group();
  private readonly config: PlayerConfig;
  private readonly stateMachine: PlayerStateMachine;
  private readonly model: PlayerModel;
  private readonly animator: PlayerAnimator;
  private readonly movement: PlayerMovement;
  private readonly input: PlayerInput;

  private initialized = false;
  private disposed = false;

  // Frame-local action aggregation flags to handle simultaneous inputs cleanly.
  private pendingLeft = 0;
  private pendingRight = 0;
  private pendingJump = false;
  private pendingSlide = false;
  private readonly actionListeners = new Set<(action: PlayerAction) => void>();

  constructor(
    assetManager: AssetManager,
    config: PlayerConfig = DEFAULT_PLAYER_CONFIG,
    movementConfig: MovementConfig = DEFAULT_MOVEMENT_CONFIG,
  ) {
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
    this.movement = new PlayerMovement(movementConfig, config.startPosition);
    this.input = new PlayerInput();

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

  public setRunningActive(active: boolean): void {
    this.movement.setActive(active);
    this.input.setEnabled(active);

    if (!active) {
      this.setState(PlayerState.IDLE);
    } else if (this.stateMachine.getState() === PlayerState.IDLE) {
      this.setState(PlayerState.RUNNING);
    }
  }

  public isRunningActive(): boolean {
    return this.movement.isActive();
  }

  public setState(nextState: PlayerState): boolean {
    const transitioned = this.stateMachine.transitionTo(nextState);
    if (!transitioned) {
      return false;
    }

    if (this.initialized) {
      const targetAnim = STATE_TO_ANIMATION[nextState];
      if (!this.animator.play(targetAnim)) {
        // Keep active locomotion animation if optional clip (jump/slide/fall) is absent.
        const fallbackAnim: AnimationName =
          nextState === PlayerState.IDLE || nextState === PlayerState.DEAD ? 'idle' : 'run';
        if (this.animator.getCurrentAnimation() !== fallbackAnim) {
          this.animator.play(fallbackAnim);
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

  public onLaneChange(listener: LaneChangeListener): () => void {
    return this.movement.onLaneChange(listener);
  }

  public onAction(listener: (action: PlayerAction) => void): () => void {
    this.actionListeners.add(listener);
    return () => this.actionListeners.delete(listener);
  }

  private emitAction(action: PlayerAction): void {
    for (const listener of this.actionListeners) {
      listener(action);
    }
  }

  private readonly collectAction = (action: PlayerAction): void => {
    switch (action) {
      case PlayerAction.MOVE_LEFT:
        this.pendingLeft++;
        break;
      case PlayerAction.MOVE_RIGHT:
        this.pendingRight++;
        break;
      case PlayerAction.JUMP:
        this.pendingJump = true;
        break;
      case PlayerAction.SLIDE:
        this.pendingSlide = true;
        break;
    }
  };

  private processInputs(): void {
    this.pendingLeft = 0;
    this.pendingRight = 0;
    this.pendingJump = false;
    this.pendingSlide = false;

    this.input.drainActions(this.collectAction);

    // Opposite horizontal inputs in the same frame cancel cleanly; otherwise move 1 lane.
    const netHorizontal = this.pendingRight - this.pendingLeft;
    if (netHorizontal < 0) {
      if (this.movement.moveLeft()) {
        this.emitAction(PlayerAction.MOVE_LEFT);
      }
    } else if (netHorizontal > 0) {
      if (this.movement.moveRight()) {
        this.emitAction(PlayerAction.MOVE_RIGHT);
      }
    }

    // Resolve vertical/posture actions cleanly without jump+slide conflict.
    if (this.pendingJump) {
      if (this.movement.jump()) {
        this.emitAction(PlayerAction.JUMP);
      }
    } else if (this.pendingSlide) {
      if (this.movement.slide()) {
        this.emitAction(PlayerAction.SLIDE);
      }
    }
  }

  public update(deltaTime: number): void {
    if (!this.initialized || this.disposed) {
      return;
    }

    if (this.stateMachine.getState() === PlayerState.DEAD) {
      this.animator.update(deltaTime);
      this.stateMachine.update(deltaTime);
      return;
    }

    this.processInputs();

    const step = this.movement.update(deltaTime);
    this.root.position.copy(this.movement.getPosition());

    // Sync state machine and animation system.
    if (step.justLanded && this.animator.hasAnimation('land')) {
      this.animator.play('land', 0.08);
    }

    if (step.desiredState !== this.stateMachine.getState()) {
      this.setState(step.desiredState);
    }

    // Visual posture fallback when optional jump/slide clips are absent.
    const modelRoot = this.model.getRoot();
    modelRoot.rotation.z = step.visualLeanZ;

    if (!this.animator.hasAnimation('slide')) {
      modelRoot.scale.y = 1 - 0.38 * step.visualSlideBlend;
      modelRoot.rotation.x = 0.52 * step.visualSlideBlend + step.visualAirPitchX;
    } else {
      modelRoot.scale.y = 1;
      modelRoot.rotation.x = step.visualAirPitchX;
    }

    if (step.isAirborne && !this.animator.hasAnimation('jump') && !this.animator.hasAnimation('fall')) {
      this.animator.setActiveTimeScaleMultiplier(0.35);
    } else {
      this.animator.setActiveTimeScaleMultiplier(1);
    }

    this.stateMachine.update(deltaTime);
    this.animator.update(deltaTime);
  }

  public getPosition(): THREE.Vector3 {
    return this.root.position;
  }

  public getRotation(): THREE.Euler {
    return this.root.rotation;
  }

  public getLaneIndex(): LaneIndex {
    return this.movement.getLaneIndex();
  }

  public getForwardSpeed(): number {
    return this.movement.getForwardSpeed();
  }

  public setForwardSpeed(speed: number): void {
    this.movement.setForwardSpeed(speed);
  }

  public getColliderHeight(): number {
    return this.movement.getColliderHeight();
  }

  public isGrounded(): boolean {
    return this.movement.isGrounded();
  }

  public isSliding(): boolean {
    return this.movement.isSliding();
  }

  public kill(): void {
    if (this.disposed) {
      return;
    }
    this.movement.setActive(false);
    this.input.setEnabled(false);
    this.setState(PlayerState.DEAD);
  }

  public reset(): void {
    if (this.disposed) {
      return;
    }
    this.input.setEnabled(false);
    this.input.clearQueue();
    this.movement.reset();
    this.root.position.copy(this.movement.getPosition());
    this.model.getRoot().scale.set(1, 1, 1);
    this.model.getRoot().rotation.set(0, 0, 0);
    if (this.stateMachine.getState() !== PlayerState.IDLE) {
      this.stateMachine.transitionTo(PlayerState.IDLE);
    }
    if (this.initialized) {
      this.animator.play('idle', 0);
    }
  }

  public getInput(): PlayerInput {
    return this.input;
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

  public applyCustomization(
    skin: CharacterSkinDefinition,
    accessories: readonly AccessoryDefinition[],
  ): void {
    if (!this.initialized) {
      return;
    }
    this.model.applyCustomization(skin, accessories);
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    this.input.dispose();
    this.actionListeners.clear();
    this.movement.dispose();
    this.animator.dispose();
    this.model.dispose();
    this.stateMachine.dispose();
    this.root.clear();
  }
}
