import './styles/main.css';
import { Game } from './core/Game';
import { PlayerState } from './player/PlayerConfig';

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

function bindCharacterPreviewControls(game: Game): () => void {
  const stateLabel = document.getElementById('player-state-label');
  const idleButton = document.getElementById('btn-state-idle');
  const runButton = document.getElementById('btn-state-run');
  const player = game.getPlayer();

  const syncUI = (state: PlayerState): void => {
    if (stateLabel) {
      stateLabel.textContent = state;
    }
    idleButton?.classList.toggle('is-active', state === PlayerState.IDLE);
    runButton?.classList.toggle('is-active', state === PlayerState.RUNNING);
  };

  const handleIdleClick = (): void => {
    player.setState(PlayerState.IDLE);
  };

  const handleRunClick = (): void => {
    player.setState(PlayerState.RUNNING);
  };

  idleButton?.addEventListener('click', handleIdleClick);
  runButton?.addEventListener('click', handleRunClick);

  const unsubscribe = player.onStateChange((nextState) => {
    syncUI(nextState);
  });

  syncUI(player.getState());

  return () => {
    unsubscribe();
    idleButton?.removeEventListener('click', handleIdleClick);
    runButton?.removeEventListener('click', handleRunClick);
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
  const unbindPreview = bindCharacterPreviewControls(game);

  const cleanup = (): void => {
    if (disposed) {
      return;
    }
    disposed = true;
    unbindPreview();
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
