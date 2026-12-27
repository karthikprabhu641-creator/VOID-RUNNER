import { PlayerState } from './PlayerConfig';

export type PlayerStateChangeListener = (
  nextState: PlayerState,
  previousState: PlayerState,
) => void;

const VALID_TRANSITIONS: Readonly<Record<PlayerState, ReadonlySet<PlayerState>>> = {
  [PlayerState.IDLE]: new Set([
    PlayerState.RUNNING,
    PlayerState.JUMPING,
    PlayerState.FALLING,
    PlayerState.DEAD,
  ]),
  [PlayerState.RUNNING]: new Set([
    PlayerState.IDLE,
    PlayerState.JUMPING,
    PlayerState.SLIDING,
    PlayerState.FALLING,
    PlayerState.DEAD,
  ]),
  [PlayerState.JUMPING]: new Set([
    PlayerState.FALLING,
    PlayerState.RUNNING,
    PlayerState.IDLE,
    PlayerState.DEAD,
  ]),
  [PlayerState.SLIDING]: new Set([
    PlayerState.RUNNING,
    PlayerState.IDLE,
    PlayerState.FALLING,
    PlayerState.DEAD,
  ]),
  [PlayerState.FALLING]: new Set([
    PlayerState.RUNNING,
    PlayerState.IDLE,
    PlayerState.DEAD,
  ]),
  [PlayerState.DEAD]: new Set([
    PlayerState.IDLE,
  ]),
};

/**
 * Manages the player lifecycle state machine and guards against invalid transitions.
 * Phase 2 actively uses IDLE and RUNNING while keeping future gameplay states ready.
 */
export class PlayerStateMachine {
  private currentState: PlayerState;
  private previousState: PlayerState;
  private elapsedInState = 0;
  private readonly listeners = new Set<PlayerStateChangeListener>();

  constructor(initialState: PlayerState = PlayerState.IDLE) {
    this.currentState = initialState;
    this.previousState = initialState;
  }

  public getState(): PlayerState {
    return this.currentState;
  }

  public getPreviousState(): PlayerState {
    return this.previousState;
  }

  public getElapsedInState(): number {
    return this.elapsedInState;
  }

  public canTransitionTo(nextState: PlayerState): boolean {
    if (nextState === this.currentState) {
      return false;
    }
    return VALID_TRANSITIONS[this.currentState].has(nextState);
  }

  public transitionTo(nextState: PlayerState): boolean {
    if (nextState === this.currentState) {
      return true;
    }

    if (!this.canTransitionTo(nextState)) {
      console.warn(
        `[PlayerState] Ignored invalid state transition: ${this.currentState} -> ${nextState}`,
      );
      return false;
    }

    this.previousState = this.currentState;
    this.currentState = nextState;
    this.elapsedInState = 0;

    for (const listener of this.listeners) {
      listener(this.currentState, this.previousState);
    }

    return true;
  }

  public update(deltaTime: number): void {
    this.elapsedInState += deltaTime;
  }

  public onChange(listener: PlayerStateChangeListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public dispose(): void {
    this.listeners.clear();
  }
}
