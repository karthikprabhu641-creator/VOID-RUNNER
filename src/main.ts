import './styles/main.css';
import { Game } from './core/Game';
import type { PlayerState } from './player/PlayerConfig';
import type { LaneIndex } from './player/PlayerMovement';
import { DEFAULT_GAME_CONFIG } from './config/GameConfig';
import { WorldLoader } from './worlds/WorldLoader';
import { WORLD_REGISTRY } from './worlds/WorldRegistry';
import type { WorldId } from './worlds/WorldConfig';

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
  const worldLabel = document.getElementById('player-world-label');
  const toggleButton = document.getElementById('btn-toggle-run');
  const player = game.getPlayer();

  const syncUI = (state: PlayerState = player.getState()): void => {
    if (stateLabel) {
      stateLabel.textContent = state;
    }
    if (laneLabel) {
      laneLabel.textContent = formatLaneLabel(player.getLaneIndex());
    }
    if (worldLabel) {
      worldLabel.textContent = game.getCurrentWorld().name;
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

  const selector = document.getElementById('world-select');
  const startButton = document.getElementById('btn-start-game') as HTMLButtonElement | null;
  const loading = document.getElementById('world-loading');
  const loadingLabel = document.getElementById('world-loading-label');
  const loadingProgress = document.getElementById('world-loading-progress') as HTMLProgressElement | null;
  const worldCards = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-world-id]'));
  if (!selector || !startButton || !loading || !loadingLabel || !loadingProgress || worldCards.length === 0) {
    throw new Error('World selection interface is missing required elements.');
  }

  const worldLoader = new WorldLoader();
  let selectedWorldId: WorldId = 'jungle';
  let game: Game | null = null;
  let disposed = false;
  let unbindStatus = (): void => {};
  let unbindAssetProgress = (): void => {};

  const cleanup = (): void => {
    if (disposed) {
      return;
    }
    disposed = true;
    unbindStatus();
    unbindAssetProgress();
    game?.dispose();
    startButton.removeEventListener('click', handleStart);
    for (const [card, handler] of cardHandlers) {
      card.removeEventListener('click', handler);
    }
  };

  const updateSelection = (selectedCard: HTMLButtonElement): void => {
    const id = selectedCard.dataset['worldId'];
    if (!WORLD_REGISTRY.some((world) => world.id === id)) {
      return;
    }
    selectedWorldId = id as WorldId;
    for (const card of worldCards) {
      const isSelected = card === selectedCard;
      card.classList.toggle('is-selected', isSelected);
      card.setAttribute('aria-pressed', String(isSelected));
    }
  };

  const cardHandlers = worldCards.map((card) => {
    const handler = (): void => updateSelection(card);
    card.addEventListener('click', handler);
    return [card, handler] as const;
  });

  const handleStart = async (): Promise<void> => {
    startButton.disabled = true;
    for (const card of worldCards) {
      card.disabled = true;
    }
    loading.hidden = false;
    loadingProgress.value = 0;
    loadingLabel.textContent = 'Preparing selected world...';

    try {
      const worldConfig = await worldLoader.load(selectedWorldId, (progress) => {
        loadingProgress.value = progress;
        loadingLabel.textContent = `Preparing ${WORLD_REGISTRY.find((world) =>
          world.id === selectedWorldId)?.name ?? 'world'}... ${progress}%`;
      });
      if (disposed) {
        return;
      }

      game = new Game(container, DEFAULT_GAME_CONFIG, worldConfig);
      unbindAssetProgress = game.onAssetProgress((progress) => {
        const percent = Math.round(progress.ratio * 100);
        loadingProgress.value = percent;
        loadingLabel.textContent = `Loading character assets... ${percent}%`;
      });
      await game.initialize();
      if (disposed) {
        return;
      }

      unbindStatus = bindRunnerStatusControls(game);
      selector.hidden = true;
      document.getElementById('character-preview')?.removeAttribute('hidden');
      game.start();
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'An unexpected error occurred while loading the selected world.';
      console.error('[Bootstrap] World startup failed:', error);
      showWebGLError(message);
      game?.dispose();
      game = null;
      startButton.disabled = false;
      for (const card of worldCards) {
        card.disabled = false;
      }
    }
  };

  startButton.addEventListener('click', handleStart);
  window.addEventListener('beforeunload', cleanup);
  if (import.meta.hot) {
    import.meta.hot.dispose(cleanup);
  }
}

void bootstrap();
