export const PlayerAction = {
  MOVE_LEFT: 'MOVE_LEFT',
  MOVE_RIGHT: 'MOVE_RIGHT',
  JUMP: 'JUMP',
  SLIDE: 'SLIDE',
} as const;

export type PlayerAction = (typeof PlayerAction)[keyof typeof PlayerAction];

const KEY_TO_ACTION: Readonly<Record<string, PlayerAction>> = {
  KeyA: PlayerAction.MOVE_LEFT,
  ArrowLeft: PlayerAction.MOVE_LEFT,
  KeyD: PlayerAction.MOVE_RIGHT,
  ArrowRight: PlayerAction.MOVE_RIGHT,
  KeyW: PlayerAction.JUMP,
  ArrowUp: PlayerAction.JUMP,
  Space: PlayerAction.JUMP,
  KeyS: PlayerAction.SLIDE,
  ArrowDown: PlayerAction.SLIDE,
};

const SCROLL_PREVENT_CODES = new Set<string>([
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Space',
]);

/**
 * Centralized, device-agnostic input queue for player actions.
 * Handles keyboard events (WASD + Arrow keys + Space), prevents browser scrolling
 * and key-hold repeats, and supports future touch controls via enqueueAction().
 */
export class PlayerInput {
  private readonly heldKeys = new Set<string>();
  private readonly actionQueue: PlayerAction[] = [];
  private enabled = true;
  private disposed = false;

  constructor() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.actionQueue.length = 0;
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Programmatic action entry point for future touch/swipe or gamepad adapters.
   */
  public enqueueAction(action: PlayerAction): void {
    if (!this.enabled || this.disposed) {
      return;
    }
    this.actionQueue.push(action);
  }

  /**
   * Delivers queued actions in order without allocating a new array.
   */
  public drainActions(consumer: (action: PlayerAction) => void): void {
    for (let i = 0; i < this.actionQueue.length; i++) {
      consumer(this.actionQueue[i]);
    }
    this.actionQueue.length = 0;
  }

  public clearQueue(): void {
    this.actionQueue.length = 0;
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    if (this.disposed) {
      return;
    }

    // Do not intercept browser shortcuts (Ctrl+R, Alt+Left, etc.).
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    const action = KEY_TO_ACTION[event.code];
    if (!action) {
      return;
    }

    if (SCROLL_PREVENT_CODES.has(event.code)) {
      event.preventDefault();
    }

    if (!this.enabled) {
      return;
    }

    // Ignore OS key-repeat and already-held keys so one press triggers one action.
    if (event.repeat || this.heldKeys.has(event.code)) {
      return;
    }

    this.heldKeys.add(event.code);
    this.actionQueue.push(action);
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    this.heldKeys.delete(event.code);
  };

  private readonly handleWindowBlur = (): void => {
    this.heldKeys.clear();
    this.actionQueue.length = 0;
  };

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.heldKeys.clear();
    this.actionQueue.length = 0;
  }
}
