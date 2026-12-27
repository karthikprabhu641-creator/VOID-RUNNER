import './styles/main.css';
import { Game } from './core/Game';
import type { PlayerState } from './player/PlayerConfig';
import type { LaneIndex } from './player/PlayerMovement';
import { DEFAULT_GAME_CONFIG } from './config/GameConfig';
import { WorldLoader } from './worlds/WorldLoader';
import { WORLD_REGISTRY } from './worlds/WorldRegistry';
import type { WorldId } from './worlds/WorldConfig';
import { GAME_MODES, type GameModeId } from './systems/gameModes/GameModeConfig';
import type { RunSelection } from './systems/gameModes/RunSelection';
import { MISSION_REGISTRY } from './systems/missions/MissionRegistry';
import { CHALLENGE_REGISTRY } from './systems/challenges/ChallengeConfig';
import { RunPersistence } from './systems/persistence/RunPersistence';
import type { RunSessionSnapshot } from './systems/gameModes/RunSessionManager';
import type { RunResult } from './systems/gameModes/RunSessionManager';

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

function requireElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`Missing required #${id} element.`);
  }
  return element as T;
}

function bindRunnerStatusControls(game: Game, onMenu: () => void): () => void {
  const stateLabel = requireElement('player-state-label');
  const laneLabel = requireElement('player-lane-label');
  const worldLabel = requireElement('player-world-label');
  const modeLabel = requireElement('run-mode-label');
  const toggleButton = requireElement<HTMLButtonElement>('btn-toggle-run');
  const hud = requireElement('run-hud');
  const results = requireElement('run-results');
  const player = game.getPlayer();
  const resultRecord = requireElement('results-record');

  const syncUI = (state: PlayerState = player.getState()): void => {
    stateLabel.textContent = state;
    laneLabel.textContent = formatLaneLabel(player.getLaneIndex());
    worldLabel.textContent = game.getCurrentWorld().name;
    modeLabel.textContent = GAME_MODES.find(
      (mode) => mode.id === game.getRunSelection().modeId,
    )?.name.toUpperCase() ?? 'RUN';
    const paused = game.isPaused();
    toggleButton.textContent = paused ? 'Resume' : 'Pause';
    toggleButton.classList.toggle('is-active', !paused);
  };

  const syncRunHUD = (snapshot: RunSessionSnapshot): void => {
    const { stats, objective, remainingTime } = snapshot;
    requireElement('hud-distance').textContent = `${Math.floor(stats.distance)} m`;
    requireElement('hud-time').textContent = remainingTime === undefined
      ? `${stats.survivalTime.toFixed(1)} s`
      : `${remainingTime.toFixed(1)} s left`;
    requireElement('hud-avoided').textContent = String(stats.obstaclesAvoided);
    requireElement('hud-actions').textContent = `${stats.jumps} / ${stats.slides}`;
    const objectiveValue = objective
      ? objective.unit === 's'
        ? Math.min(objective.current, objective.target).toFixed(1)
        : String(Math.floor(Math.min(objective.current, objective.target)))
      : '';
    requireElement('hud-objective').textContent = objective
      ? `${objective.label}: ${objectiveValue} / ${objective.target} ${objective.unit}`
      : 'Free run';
    const progress = requireElement('hud-progress');
    progress.style.width = objective
      ? `${Math.min(100, objective.current / objective.target * 100)}%`
      : '0%';
  };

  const handleRunEnd = (result: RunResult): void => {
    hud.hidden = true;
    results.hidden = false;
    requireElement('results-title').textContent =
      result.outcome === 'completed' ? 'Objective complete' : 'Run over';
    requireElement('results-reason').textContent = result.reason;
    requireElement('results-distance').textContent = `${Math.floor(result.stats.distance)} m`;
    requireElement('results-time').textContent = `${result.stats.survivalTime.toFixed(1)} s`;
    requireElement('results-avoided').textContent = String(result.stats.obstaclesAvoided);
    requireElement('results-actions').textContent = `${result.stats.jumps} / ${result.stats.slides}`;
    const best = game.getPersistentRunData().bestRuns[result.stats.gameModeId];
    const missionId = game.getRunSelection().missionId;
    const challengeId = game.getRunSelection().challengeId;
    const missionComplete = missionId !== undefined &&
      game.getPersistentRunData().completedMissionIds.includes(missionId);
    const challengeBest = challengeId
      ? game.getPersistentRunData().challengeBest[challengeId]
      : undefined;
    resultRecord.textContent = [
      best
        ? `Best distance: ${Math.floor(best.distance)} m; best survival: ${best.survivalTime.toFixed(1)} s.`
        : '',
      missionComplete ? 'Mission saved as completed on this device.' : '',
      challengeBest !== undefined
        ? `Challenge best: ${challengeBest} ${result.objective?.unit ?? ''}.`
        : '',
    ].filter(Boolean).join(' ');
  };

  const handleToggleClick = (): void => {
    game.setPaused(!game.isPaused());
    toggleButton.blur();
    syncUI();
  };
  const retryButton = requireElement<HTMLButtonElement>('btn-retry-run');
  const menuButton = requireElement<HTMLButtonElement>('btn-return-menu');
  const handleRetry = (): void => {
    results.hidden = true;
    hud.hidden = false;
    game.restartRun();
    syncUI();
  };
  toggleButton.addEventListener('click', handleToggleClick);
  retryButton.addEventListener('click', handleRetry);
  menuButton.addEventListener('click', onMenu);
  const unsubscribeState = player.onStateChange(syncUI);
  const unsubscribeLane = player.onLaneChange(() => syncUI());
  const unsubscribeRunUpdate = game.onRunUpdate(syncRunHUD);
  const unsubscribeRunEnd = game.onRunEnd(handleRunEnd);
  syncUI();
  syncRunHUD(game.getRunSnapshot());
  hud.hidden = false;

  return () => {
    unsubscribeState();
    unsubscribeLane();
    unsubscribeRunUpdate();
    unsubscribeRunEnd();
    toggleButton.removeEventListener('click', handleToggleClick);
    retryButton.removeEventListener('click', handleRetry);
    menuButton.removeEventListener('click', onMenu);
  };
}

async function bootstrap(): Promise<void> {
  const container = requireElement('canvas-container');
  const selector = requireElement('world-select');
  const startButton = requireElement<HTMLButtonElement>('btn-start-game');
  const loading = requireElement('world-loading');
  const loadingLabel = requireElement('world-loading-label');
  const loadingProgress = requireElement<HTMLProgressElement>('world-loading-progress');
  const modeCardsContainer = requireElement('mode-cards');
  const missionOptions = requireElement('mission-options');
  const missionSelect = requireElement<HTMLSelectElement>('mission-select');
  const missionDescription = requireElement('mission-description');
  const challengeOptions = requireElement('challenge-options');
  const challengeSelect = requireElement<HTMLSelectElement>('challenge-select');
  const challengeDifficulty = requireElement<HTMLSelectElement>('challenge-difficulty');
  const challengeDescription = requireElement('challenge-description');
  const worldCards = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-world-id]'));
  if (worldCards.length === 0) {
    throw new Error('World selection interface is missing its world cards.');
  }

  const worldLoader = new WorldLoader();
  const persistence = new RunPersistence();
  const previousSelection = persistence.getData().lastSelection;
  let selectedWorldId: WorldId = previousSelection.worldId;
  let selectedModeId: GameModeId = previousSelection.modeId;
  let game: Game | null = null;
  let disposed = false;
  let unbindStatus = (): void => {};
  let unbindAssetProgress = (): void => {};
  let countdownTimer: number | null = null;

  const worldName = (id: WorldId): string =>
    WORLD_REGISTRY.find((world) => world.id === id)?.name ?? id;

  const selectCard = (cards: HTMLButtonElement[], selected: HTMLButtonElement): void => {
    for (const card of cards) {
      const isSelected = card === selected;
      card.classList.toggle('is-selected', isSelected);
      card.setAttribute('aria-pressed', String(isSelected));
    }
  };

  const updateChallengeOptions = (): void => {
    const eligible = CHALLENGE_REGISTRY.filter(
      (challenge) => !challenge.worldId || challenge.worldId === selectedWorldId,
    );
    challengeSelect.replaceChildren();
    for (const challenge of eligible) {
      const option = document.createElement('option');
      option.value = challenge.id;
      option.textContent = challenge.name;
      challengeSelect.append(option);
    }
    const preferred = previousSelection.modeId === 'world_challenge'
      ? eligible.find((item) => item.id === previousSelection.challengeId)
      : undefined;
    if (preferred) {
      challengeSelect.value = preferred.id;
    } else if (eligible.length > 0) {
      challengeSelect.value = eligible.find((item) => item.worldId === selectedWorldId)?.id ??
        eligible[0].id;
    }
    const selected = eligible.find((item) => item.id === challengeSelect.value);
    challengeDifficulty.value = preferred?.id === selected?.id &&
      previousSelection.challengeDifficulty
      ? previousSelection.challengeDifficulty
      : selected?.difficulty ?? 'Easy';
    challengeDescription.textContent = selected?.description ?? 'No challenge is available for this world.';
    startButton.disabled = eligible.length === 0;
  };

  const updateMissionOptions = (): void => {
    const missions = MISSION_REGISTRY.filter((mission) => mission.mode === 'mission');
    missionSelect.replaceChildren();
    for (const mission of missions) {
      const option = document.createElement('option');
      option.value = mission.id;
      option.textContent = `${mission.name} — ${mission.difficulty}`;
      missionSelect.append(option);
    }
    if (missions.some((mission) => mission.id === previousSelection.missionId)) {
      missionSelect.value = previousSelection.missionId ?? '';
    }
    missionDescription.textContent =
      missions.find((mission) => mission.id === missionSelect.value)?.description ?? '';
  };

  const updateModeUI = (): void => {
    for (const card of Array.from(modeCardsContainer.querySelectorAll<HTMLButtonElement>('[data-mode-id]'))) {
      const selected = card.dataset['modeId'] === selectedModeId;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', String(selected));
    }
    missionOptions.hidden = selectedModeId !== 'mission';
    challengeOptions.hidden = selectedModeId !== 'world_challenge';
    startButton.textContent = selectedModeId === 'mission'
      ? 'Start Mission'
      : selectedModeId === 'world_challenge'
        ? 'Start Challenge'
        : 'Start Run';
    startButton.disabled = selectedModeId === 'world_challenge' && challengeSelect.options.length === 0;
  };

  const handleWorldSelection = (card: HTMLButtonElement): void => {
    const id = card.dataset['worldId'];
    if (!WORLD_REGISTRY.some((world) => world.id === id)) {
      return;
    }
    selectedWorldId = id as WorldId;
    selectCard(worldCards, card);
    updateChallengeOptions();
  };

  const worldHandlers = worldCards.map((card) => {
    const handler = (): void => handleWorldSelection(card);
    card.addEventListener('click', handler);
    return [card, handler] as const;
  });
  const modeHandlers: Array<readonly [HTMLButtonElement, () => void]> = [];
  for (const mode of GAME_MODES) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'mode-card';
    card.dataset['modeId'] = mode.id;
    card.setAttribute('aria-pressed', 'false');
    const name = document.createElement('strong');
    name.textContent = mode.name;
    const description = document.createElement('span');
    description.textContent = mode.description;
    card.append(name, description);
    const handler = (): void => {
      selectedModeId = mode.id;
      updateModeUI();
    };
    card.addEventListener('click', handler);
    modeCardsContainer.append(card);
    modeHandlers.push([card, handler]);
  }

  updateMissionOptions();
  updateChallengeOptions();
  updateModeUI();
  const savedWorldCard = worldCards.find((card) => card.dataset['worldId'] === selectedWorldId);
  if (savedWorldCard) {
    selectCard(worldCards, savedWorldCard);
  }
  const cleanup = (): void => {
    if (disposed) {
      return;
    }
    disposed = true;
    if (countdownTimer !== null) {
      window.clearTimeout(countdownTimer);
    }
    unbindStatus();
    unbindAssetProgress();
    game?.dispose();
    startButton.removeEventListener('click', handleStart);
    missionSelect.removeEventListener('change', handleMissionChange);
    challengeSelect.removeEventListener('change', handleChallengeChange);
    for (const [card, handler] of worldHandlers) {
      card.removeEventListener('click', handler);
    }
    for (const [card, handler] of modeHandlers) {
      card.removeEventListener('click', handler);
    }
  };

  const handleMissionChange = (): void => {
    missionDescription.textContent =
      MISSION_REGISTRY.find((mission) => mission.id === missionSelect.value)?.description ?? '';
  };
  const handleChallengeChange = (): void => {
    const selected = CHALLENGE_REGISTRY.find((challenge) => challenge.id === challengeSelect.value);
    challengeDescription.textContent = selected?.description ?? '';
    challengeDifficulty.value = selected?.difficulty ?? 'Easy';
  };

  const returnToMenu = (): void => {
    unbindStatus();
    unbindStatus = (): void => {};
    unbindAssetProgress();
    unbindAssetProgress = (): void => {};
    game?.dispose();
    game = null;
    requireElement('run-hud').hidden = true;
    requireElement('run-results').hidden = true;
    requireElement('character-preview').hidden = true;
    requireElement('run-countdown').hidden = true;
    loading.hidden = true;
    selector.hidden = false;
    startButton.disabled = false;
    missionSelect.disabled = false;
    challengeSelect.disabled = false;
    challengeDifficulty.disabled = false;
    for (const card of worldCards) {
      card.disabled = false;
    }
    for (const [card] of modeHandlers) {
      card.disabled = false;
    }
  };

  const buildSelection = (): RunSelection => {
    if (selectedModeId === 'mission') {
      if (!missionSelect.value) {
        throw new Error('Choose a mission before starting.');
      }
      return { modeId: selectedModeId, missionId: missionSelect.value };
    }
    if (selectedModeId === 'world_challenge') {
      if (!challengeSelect.value) {
        throw new Error('Choose a challenge before starting.');
      }
      return {
        modeId: selectedModeId,
        challengeId: challengeSelect.value,
        challengeDifficulty: challengeDifficulty.value as RunSelection['challengeDifficulty'],
      };
    }
    return { modeId: selectedModeId };
  };

  const handleStart = async (): Promise<void> => {
    startButton.disabled = true;
    missionSelect.disabled = true;
    challengeSelect.disabled = true;
    challengeDifficulty.disabled = true;
    for (const [card] of modeHandlers) {
      card.disabled = true;
    }
    for (const card of worldCards) {
      card.disabled = true;
    }
    loading.hidden = false;
    loadingProgress.value = 0;
    loadingLabel.textContent = 'Preparing selected world...';

    try {
      const selection = buildSelection();
      const worldConfig = await worldLoader.load(selectedWorldId, (progress) => {
        loadingProgress.value = progress;
        loadingLabel.textContent = `Preparing ${worldName(selectedWorldId)}... ${progress}%`;
      });
      if (disposed) {
        return;
      }

      game = new Game(container, DEFAULT_GAME_CONFIG, worldConfig);
      game.setRunSelection(selection);
      unbindAssetProgress = game.onAssetProgress((progress) => {
        const percent = Math.round(progress.ratio * 100);
        loadingProgress.value = percent;
        loadingLabel.textContent = `Loading character assets... ${percent}%`;
      });
      await game.initialize();
      if (disposed || !game) {
        return;
      }
      unbindAssetProgress();
      unbindAssetProgress = (): void => {};

      selector.hidden = true;
      loading.hidden = true;
      requireElement('character-preview').hidden = false;
      requireElement('run-countdown').hidden = false;
      requireElement('run-hud').hidden = false;
      unbindStatus = bindRunnerStatusControls(game, returnToMenu);
      const countdown = GAME_MODES.find((mode) => mode.id === selectedModeId)?.countdownSeconds ?? 3;
      const countdownElement = requireElement('run-countdown');
      for (let value = countdown; value > 0; value--) {
        countdownElement.textContent = String(value);
        await new Promise<void>((resolve) => {
          countdownTimer = window.setTimeout(resolve, 1000);
        });
        countdownTimer = null;
        if (disposed || !game) {
          return;
        }
      }
      countdownElement.hidden = true;
      game.start();
    } catch (error) {
      const message = error instanceof Error
        ? error.message
        : 'An unexpected error occurred while loading the selected world.';
      console.error('[Bootstrap] Run startup failed:', error);
      showWebGLError(message);
      unbindStatus();
      unbindStatus = (): void => {};
      unbindAssetProgress();
      unbindAssetProgress = (): void => {};
      game?.dispose();
      game = null;
      selector.hidden = false;
      loading.hidden = true;
      requireElement('run-countdown').hidden = true;
      requireElement('character-preview').hidden = true;
      startButton.disabled = false;
      missionSelect.disabled = false;
      challengeSelect.disabled = false;
      challengeDifficulty.disabled = false;
      for (const card of worldCards) {
        card.disabled = false;
      }
      for (const [card] of modeHandlers) {
        card.disabled = false;
      }
    }
  };

  missionSelect.addEventListener('change', handleMissionChange);
  challengeSelect.addEventListener('change', handleChallengeChange);
  startButton.addEventListener('click', handleStart);
  window.addEventListener('beforeunload', cleanup);
  if (import.meta.hot) {
    import.meta.hot.dispose(cleanup);
  }
}

void bootstrap();
