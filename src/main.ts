import './styles/main.css';
import { Game } from './core/Game';
import type { PlayerState } from './player/PlayerConfig';
import type { LaneIndex } from './player/PlayerMovement';

function showWebGLError(message: string): void {
  const errorOverlay = document.getElementById('webgl-error');
  const errorMessage = document.getElementById('webgl-error-message');

  if (errorMessage) {
    errorMessage.textContent = message;
  }
  if (errorOverlay) {
    errorOverlay.hidden = false;
  }
}

function formatLaneLabel(lane: LaneIndex): string {
  if (lane < 0) {
    return 'LEFT';
  }
  if (lane > 0) {
    return 'RIGHT';
  }
  return 'CENTER';
}

function bindRunnerStatusControls(game: Game): () => void {
  const stateLabel = document.getElementById('player-state-label');
  const laneLabel = document.getElementById('player-lane-label');
  const toggleButton = document.getElementById('btn-toggle-run');
  const player = game.getPlayer();

  const syncUI = (state: PlayerState = player.getState()): void => {
    if (stateLabel) {
      stateLabel.textContent = state;
    }
    if (laneLabel) {
      laneLabel.textContent = formatLaneLabel(player.getLaneIndex());
    }
    if (toggleButton) {
      const paused = game.isPaused();
      toggleButton.textContent = paused ? 'Resume' : 'Pause';
      toggleButton.classList.toggle('is-active', !paused);
    }
  };

  const handleToggleClick = (): void => {
    game.setPaused(!game.isPaused());
    toggleButton?.blur();
    syncUI();
  };

  toggleButton?.addEventListener('click', handleToggleClick);

  const unsubscribeState = player.onStateChange((nextState) => {
    syncUI(nextState);
  });
  const unsubscribeLane = player.onLaneChange(() => {
    syncUI();
  });

  syncUI();

  return () => {
    unsubscribeState();
    unsubscribeLane();
    toggleButton?.removeEventListener('click', handleToggleClick);
  };
}

async function bootstrap(): Promise<void> {
  const container = document.getElementById('canvas-container');
  if (!container) {
    throw new Error('Missing required #canvas-container element.');
  }

  let game: Game;
  try {
    game = new Game(container);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'An unexpected error occurred while initializing the 3D scene.';
    console.error('[Bootstrap] Initialization failed:', error);
    showWebGLError(message);
    return;
  }

  let disposed = false;
  const unbindStatus = bindRunnerStatusControls(game);

  const cleanup = (): void => {
    if (disposed) {
      return;
    }
    disposed = true;
    unbindStatus();
    game.dispose();
  };

  window.addEventListener('beforeunload', cleanup);
  if (import.meta.hot) {
    import.meta.hot.dispose(cleanup);
  }

  try {
    await game.initialize();
    if (!disposed) {
      game.start();
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Failed to load initial game assets.';
    console.error('[Bootstrap] Asset loading failed:', error);
    showWebGLError(message);
  }
}

void bootstrap();
