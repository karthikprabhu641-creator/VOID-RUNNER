import './styles/main.css';
import { Game } from './core/Game';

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

function bootstrap(): void {
  const container = document.getElementById('canvas-container');
  if (!container) {
    throw new Error('Missing required #canvas-container element.');
  }

  let game: Game;
  try {
    game = new Game(container);
    game.start();
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'An unexpected error occurred while initializing the 3D scene.';
    console.error('[Bootstrap] Initialization failed:', error);
    showWebGLError(message);
    return;
  }

  window.addEventListener('beforeunload', () => {
    game.dispose();
  });

  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      game.dispose();
    });
  }
}

bootstrap();
