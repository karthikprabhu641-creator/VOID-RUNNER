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
import { PlayerProfileManager } from './systems/progression/PlayerProfileManager';
import { getLevelProgress } from './systems/progression/xp/XPCalculator';
import { ACHIEVEMENT_REGISTRY } from './systems/progression/achievements/AchievementRegistry';
import { DailyChallengeManager } from './systems/progression/dailyChallenges/DailyChallengeManager';
import type { ProgressionEvent } from './systems/progression/ProgressionEvents';
import { CustomizationManager } from './systems/customization/CustomizationManager';
import { CharacterPreview } from './systems/customization/CharacterPreview';
import { RARITY_COLORS } from './systems/customization/CharacterConfig';
import { ACCESSORY_REGISTRY } from './systems/customization/accessories/AccessoryRegistry';
import { CosmeticShop } from './systems/customization/shop/CosmeticShop';
import { AudioManager } from './systems/audio/AudioManager';
import { SettingsManager } from './ui/settings/SettingsManager';
import { ScreenManager } from './ui/core/ScreenManager';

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
    if (game.isPaused()) {
      const snapshot = game.getRunSnapshot();
      requireElement('pause-distance').textContent = `${Math.floor(snapshot.stats.distance)} m`;
      requireElement('pause-time').textContent = `${snapshot.stats.survivalTime.toFixed(1)} s`;
      requireElement('pause-avoided').textContent = String(snapshot.stats.obstaclesAvoided);
      requireElement('pause-menu').hidden = false;
    } else {
      requireElement('pause-menu').hidden = true;
    }
  };
  const retryButton = requireElement<HTMLButtonElement>('btn-retry-run');
  const menuButton = requireElement<HTMLButtonElement>('btn-return-menu');
  const resumeButton = requireElement<HTMLButtonElement>('btn-resume-run');
  const restartPauseButton = requireElement<HTMLButtonElement>('btn-restart-run');
  const pauseSettingsButton = requireElement<HTMLButtonElement>('btn-pause-settings');
  const pauseMenuButton = requireElement<HTMLButtonElement>('btn-pause-menu');
  const handleRetry = (): void => {
    results.hidden = true;
    hud.hidden = false;
    game.restartRun();
    syncUI();
  };
  const handleResume = (): void => {
    requireElement('pause-menu').hidden = true;
    game.setPaused(false);
    syncUI();
  };
  const handleRestartPaused = (): void => {
    requireElement('pause-menu').hidden = true;
    game.restartRun();
    syncUI();
  };
  const handlePauseMenu = (): void => {
    requireElement('pause-menu').hidden = true;
    onMenu();
  };
  const handlePauseSettings = (): void => {
    requireElement('game-settings').hidden = false;
  };
  const handleEscape = (event: KeyboardEvent): void => {
    if (event.code !== 'Escape') return;
    event.preventDefault();
    handleToggleClick();
  };
  toggleButton.addEventListener('click', handleToggleClick);
  retryButton.addEventListener('click', handleRetry);
  menuButton.addEventListener('click', onMenu);
  resumeButton.addEventListener('click', handleResume);
  restartPauseButton.addEventListener('click', handleRestartPaused);
  pauseSettingsButton.addEventListener('click', handlePauseSettings);
  pauseMenuButton.addEventListener('click', handlePauseMenu);
  window.addEventListener('keydown', handleEscape);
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
    resumeButton.removeEventListener('click', handleResume);
    restartPauseButton.removeEventListener('click', handleRestartPaused);
    pauseSettingsButton.removeEventListener('click', handlePauseSettings);
    pauseMenuButton.removeEventListener('click', handlePauseMenu);
    window.removeEventListener('keydown', handleEscape);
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
  const progressionManager = new PlayerProfileManager();
  const dailyChallengeManager = new DailyChallengeManager(progressionManager);
  const audioManager = new AudioManager();
  const screenManager = new ScreenManager();
  let settingsManager = new SettingsManager();
  const customizationManager = new CustomizationManager(progressionManager);
  const cosmeticShop = new CosmeticShop(progressionManager, customizationManager);
  let characterPreview: CharacterPreview | null = null;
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

  const updateMainMenuProfile = (): void => {
    const profile = progressionManager.getProfile();
    requireElement('menu-level').textContent = String(profile.level);
    requireElement('menu-coins').textContent = String(profile.coinBalance);
    requireElement('menu-achievements').textContent =
      `${profile.totalAchievementsUnlocked} / ${ACHIEVEMENT_REGISTRY.length}`;
  };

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

  requireElement<HTMLButtonElement>('menu-play').addEventListener('click', () => {
    screenManager.show('world-select');
  });
  requireElement<HTMLButtonElement>('menu-worlds').addEventListener('click', () => {
    screenManager.show('world-select');
  });
  requireElement<HTMLButtonElement>('menu-modes').addEventListener('click', () => {
    screenManager.show('world-select');
  });
  requireElement<HTMLButtonElement>('menu-missions').addEventListener('click', () => {
    selectedModeId = 'mission';
    updateModeUI();
    screenManager.show('world-select');
  });
  requireElement<HTMLButtonElement>('menu-character').addEventListener('click', openCustomization);
  requireElement<HTMLButtonElement>('menu-progression').addEventListener('click', openProgress);
  requireElement<HTMLButtonElement>('menu-achievements').addEventListener('click', () => {
    openProgress();
    const achievementsTab = document.querySelector<HTMLButtonElement>('[data-tab="achievements"]');
    achievementsTab?.click();
  });
  requireElement<HTMLButtonElement>('menu-settings').addEventListener('click', openGameSettings);
  requireElement<HTMLButtonElement>('menu-quit').addEventListener('click', () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      window.alert('Browser tabs cannot be closed automatically. Please close this tab to quit.');
    }
  });

  const showNotification = (event: ProgressionEvent): void => {
    const container = requireElement('reward-notifications');
    const item = document.createElement('div');
    item.className = 'reward-notification';
    if (event.type === 'level') {
      item.classList.add('level-up');
      item.innerHTML = `<strong>LEVEL UP</strong><span>Reached level ${event.level}</span>`;
    } else if (event.type === 'achievement') {
      item.innerHTML = `<strong>ACHIEVEMENT UNLOCKED</strong><span>${event.name}</span>`;
    } else if (event.type === 'daily') {
      item.innerHTML = '<strong>DAILY CHALLENGE</strong><span>Challenge complete</span>';
    } else if (event.type === 'xp') {
      item.innerHTML = `<strong>+${event.xp} XP</strong><span>${event.source}</span>`;
    } else {
      item.innerHTML = `<strong>+${event.coins} COINS</strong><span>${event.source}</span>`;
    }
    container.append(item);
    while (container.children.length > 4) {
      container.firstElementChild?.remove();
    }
    window.setTimeout(() => item.remove(), event.type === 'level' ? 5000 : 3200);
  };

  const renderProgressionDashboard = (): void => {
    dailyChallengeManager.ensureToday();
    const profile = progressionManager.getProfile();
    const level = getLevelProgress(profile);
    requireElement('progress-level').textContent = String(profile.level);
    requireElement('progress-xp-bar').style.width = `${level.progressRatio * 100}%`;
    requireElement('progress-xp-label').textContent = `${profile.currentXP} / ${level.xpRequired} XP`;
    requireElement('progress-coins').textContent = String(profile.coinBalance);
    requireElement('progress-total-xp').textContent = String(profile.totalXP);
    requireElement('progress-missions').textContent = String(profile.statistics.totalMissionsCompleted);
    requireElement('progress-achievements').textContent =
      `${profile.totalAchievementsUnlocked} / ${ACHIEVEMENT_REGISTRY.length}`;

    const dailyContainer = requireElement('progress-daily');
    dailyContainer.replaceChildren();
    for (const challenge of dailyChallengeManager.getChallenges()) {
      const card = document.createElement('article');
      card.className = 'progress-card';
      const progressRatio = Math.max(0, Math.min(100, challenge.progress / challenge.target * 100));
      card.innerHTML =
        `<div><strong>${challenge.title}</strong><span>${challenge.complete ? 'Complete' : `${challenge.progress} / ${challenge.target}`}</span></div>` +
        `<p>${challenge.description}</p>` +
        `<div class="progress-card-bar"><span style="width:${progressRatio}%"></span></div>` +
        `<small>+${challenge.xpReward} XP • +${challenge.coinReward} coins</small>`;
      dailyContainer.append(card);
    }

    const achievementsContainer = requireElement('progress-achievements-section');
    achievementsContainer.replaceChildren();
    for (const achievement of ACHIEVEMENT_REGISTRY) {
      const stored = profile.achievements[achievement.id];
      const card = document.createElement('article');
      card.className = `progress-card achievement-card${stored?.unlocked ? ' unlocked' : ''}`;
      card.innerHTML =
        `<div class="achievement-icon">${achievement.icon}</div>` +
        `<div><strong>${achievement.name}</strong><span>${stored?.unlocked ? 'Unlocked' : 'Locked'}</span></div>` +
        `<p>${achievement.description}</p>` +
        `<small>${achievement.category} • +${achievement.xpReward} XP • +${achievement.coinReward} coins</small>`;
      achievementsContainer.append(card);
    }

    const stats = profile.statistics;
    const favouriteWorld = (['jungle', 'cyber', 'desert', 'frozen'] as const).reduce((best, id) =>
      stats.worldRuns[id] > stats.worldRuns[best] ? id : best, 'jungle');
    const worldNames: Record<string, string> = {
      jungle: 'Jungle Run',
      cyber: 'Cyber City',
      desert: 'Desert Escape',
      frozen: 'Frozen Mountains',
    };
    requireElement('progress-statistics').innerHTML =
      `<div class="stats-grid">` +
      `<div><span>Total distance</span><strong>${Math.floor(stats.totalDistance)} m</strong></div>` +
      `<div><span>Total running time</span><strong>${stats.totalSurvivalTime.toFixed(1)} s</strong></div>` +
      `<div><span>Total runs</span><strong>${stats.totalRuns}</strong></div>` +
      `<div><span>Obstacles avoided</span><strong>${stats.totalObstaclesAvoided}</strong></div>` +
      `<div><span>Jumps</span><strong>${stats.totalJumps}</strong></div>` +
      `<div><span>Slides</span><strong>${stats.totalSlides}</strong></div>` +
      `<div><span>Missions</span><strong>${stats.totalMissionsCompleted}</strong></div>` +
      `<div><span>Best distance</span><strong>${Math.floor(stats.bestDistance)} m</strong></div>` +
      `<div><span>Best survival</span><strong>${stats.bestSurvivalTime.toFixed(1)} s</strong></div>` +
      `<div><span>Favourite world</span><strong>${worldNames[favouriteWorld]}</strong></div>` +
      `</div>`;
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

  function openProgress(): void {
    renderProgressionDashboard();
    requireElement('progression-dashboard').hidden = false;
  }
  const closeProgress = (): void => {
    requireElement('progression-dashboard').hidden = true;
  };
  let customizationTab = 'characters';

  const updatePreview = (): void => {
    if (!characterPreview) return;
    const skin = customizationManager.getEquippedSkin();
    const equippedIds = new Set(customizationManager.getEquippedAccessoryIds());
    characterPreview.setSkin(skin);
    characterPreview.setAccessories(ACCESSORY_REGISTRY.filter((item) => equippedIds.has(item.id)));
    requireElement('preview-character-name').textContent = skin.name;
    requireElement('preview-character-rarity').textContent = skin.rarity;
    const rarityElement = requireElement('preview-character-rarity');
    rarityElement.style.color = RARITY_COLORS[skin.rarity];
  };

  const renderCustomization = (): void => {
    requireElement('customization-coins').textContent =
      String(progressionManager.getProfile().coinBalance);
    const profile = progressionManager.getProfile();
    const search = (requireElement<HTMLInputElement>('cosmetic-search').value ?? '').trim().toLowerCase();
    const category = requireElement<HTMLSelectElement>('cosmetic-category').value;
    const rarity = requireElement<HTMLSelectElement>('cosmetic-rarity').value;
    const sort = requireElement<HTMLSelectElement>('cosmetic-sort').value;
    const items = cosmeticShop.getItems(customizationManager).filter((item) => {
      if (customizationTab === 'characters' && item.kind !== 'skin') return false;
      if (customizationTab === 'outfits' && item.kind !== 'skin') return false;
      if (customizationTab === 'accessories' && item.kind !== 'accessory') return false;
      if (customizationTab === 'owned') {
        const owned = item.kind === 'skin'
          ? profile.ownedSkinIds.includes(item.id)
          : profile.ownedAccessoryIds.includes(item.id);
        if (!owned) return false;
      }
      if (category !== 'All' && item.category !== category) return false;
      if (rarity !== 'All' && item.rarity !== rarity) return false;
      if (search && !`${item.name} ${item.description}`.toLowerCase().includes(search)) return false;
      return true;
    });
    items.sort((a, b) => {
      if (sort === 'price-low') return a.price - b.price;
      if (sort === 'price-high') return b.price - a.price;
      if (sort === 'name') return a.name.localeCompare(b.name);
      return 0;
    });

    const grid = requireElement('cosmetic-grid');
    grid.replaceChildren();
    for (const item of items) {
      const owned = item.kind === 'skin'
        ? profile.ownedSkinIds.includes(item.id)
        : profile.ownedAccessoryIds.includes(item.id);
      const equipped = item.kind === 'skin'
        ? profile.equippedSkinId === item.id
        : profile.equippedAccessoryIds.includes(item.id);
      const card = document.createElement('article');
      card.className = `cosmetic-card${owned ? ' owned' : ''}${equipped ? ' equipped' : ''}`;
      card.style.setProperty('--rarity-color', RARITY_COLORS[item.rarity as keyof typeof RARITY_COLORS]);
      card.innerHTML =
        `<div class="cosmetic-thumb"><span>${item.icon}</span></div>` +
        `<div class="cosmetic-card-title"><strong>${item.name}</strong><span>${item.rarity}</span></div>` +
        `<p>${item.description}</p>` +
        `<div class="cosmetic-card-footer"><strong>${item.price === 0 ? 'Default' : `${item.price} coins`}</strong>` +
        `<button type="button" class="preview-btn cosmetic-action"></button></div>`;
      const action = card.querySelector<HTMLButtonElement>('.cosmetic-action');
      if (action) {
        action.textContent = equipped ? 'Equipped' : owned ? 'Equip' : 'Purchase';
        action.disabled = equipped;
        action.addEventListener('click', () => {
          if (owned) {
            if (item.kind === 'skin') customizationManager.equipSkin(item.id);
            else if (equipped) customizationManager.accessories.unequip(item.id);
            else customizationManager.accessories.equip(item.id);
          } else {
            const confirmed = window.confirm(`Purchase ${item.name} for ${item.price} coins?`);
            if (!confirmed) return;
            const result = cosmeticShop.purchases.purchase(item);
            if (!result.ok) {
              window.alert(result.reason ?? 'Purchase failed.');
            }
          }
          renderCustomization();
          updatePreview();
          if (game) {
            const equippedIds = new Set(customizationManager.getEquippedAccessoryIds());
            game.getPlayer().applyCustomization(
              customizationManager.getEquippedSkin(),
              ACCESSORY_REGISTRY.filter((accessory) => equippedIds.has(accessory.id)),
            );
          }
          requireElement('customization-coins').textContent =
            String(progressionManager.getProfile().coinBalance);
        });
      }
      grid.append(card);
    }
  };

  function openCustomization(): void {
    requireElement('customization-dashboard').hidden = false;
    if (!characterPreview) {
      characterPreview = new CharacterPreview(
        requireElement<HTMLCanvasElement>('character-preview-canvas'),
      );
    }
    window.setTimeout(() => {
      characterPreview?.resize();
      updatePreview();
    }, 0);
    renderCustomization();
  }
  const closeCustomization = (): void => {
    requireElement('customization-dashboard').hidden = true;
  };
  requireElement<HTMLButtonElement>('btn-open-customization').addEventListener('click', openCustomization);
  requireElement<HTMLButtonElement>('btn-close-customization').addEventListener('click', closeCustomization);
  for (const tab of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-cosmetic-tab]'))) {
    tab.addEventListener('click', () => {
      customizationTab = tab.dataset['cosmeticTab'] ?? 'characters';
      for (const item of document.querySelectorAll<HTMLButtonElement>('[data-cosmetic-tab]')) {
        item.classList.toggle('is-selected', item === tab);
      }
      renderCustomization();
    });
  }
  requireElement<HTMLInputElement>('cosmetic-search').addEventListener('input', renderCustomization);
  requireElement<HTMLSelectElement>('cosmetic-category').addEventListener('change', renderCustomization);
  requireElement<HTMLSelectElement>('cosmetic-rarity').addEventListener('change', renderCustomization);
  requireElement<HTMLSelectElement>('cosmetic-sort').addEventListener('change', renderCustomization);
  requireElement<HTMLButtonElement>('preview-rotate-left').addEventListener('click', () => characterPreview?.rotate(-0.65));
  requireElement<HTMLButtonElement>('preview-rotate-right').addEventListener('click', () => characterPreview?.rotate(0.65));
  requireElement<HTMLButtonElement>('preview-zoom-out').addEventListener('click', () => characterPreview?.zoom(0.35));
  requireElement<HTMLButtonElement>('preview-zoom-in').addEventListener('click', () => characterPreview?.zoom(-0.35));
  requireElement<HTMLButtonElement>('preview-animate').addEventListener('click', (event) => {
    const button = event.currentTarget as HTMLButtonElement;
    const running = button.dataset['running'] !== 'true';
    button.dataset['running'] = String(running);
    button.textContent = running ? 'Running' : 'Idle';
    characterPreview?.setRunning(running);
  });

  const syncAudioSettingsUI = (): void => {
    const settings = audioManager.getSettings();
    requireElement<HTMLInputElement>('audio-master').value = String(settings.masterVolume);
    requireElement<HTMLInputElement>('audio-music').value = String(settings.musicVolume);
    requireElement<HTMLInputElement>('audio-sfx').value = String(settings.sfxVolume);
    requireElement<HTMLInputElement>('audio-environment').value = String(settings.environmentVolume);
    requireElement<HTMLInputElement>('audio-ui').value = String(settings.uiVolume);
    requireElement<HTMLInputElement>('mute-master').checked = settings.masterMuted;
    requireElement<HTMLInputElement>('mute-music').checked = settings.musicMuted;
    requireElement<HTMLInputElement>('mute-sfx').checked = settings.sfxMuted;
  };
  const openAudio = (): void => {
    syncAudioSettingsUI();
    requireElement('audio-settings').hidden = false;
    void audioManager.ensureUserGesture();
  };
  const closeAudio = (): void => {
    requireElement('audio-settings').hidden = true;
  };
  const syncGameSettingsUI = (): void => {
    const settings = settingsManager.getSettings();
    requireElement<HTMLSelectElement>('setting-quality').value = settings.graphicsQuality;
    requireElement<HTMLInputElement>('setting-resolution').value = String(settings.resolutionScale);
    requireElement<HTMLInputElement>('setting-post').checked = settings.postProcessing;
    requireElement<HTMLInputElement>('setting-shake').checked = settings.screenShake;
    requireElement<HTMLInputElement>('setting-reduced-motion').checked = settings.reducedMotion;
    requireElement<HTMLInputElement>('setting-high-contrast').checked = settings.highContrast;
    requireElement<HTMLInputElement>('setting-ui-scale').value = String(settings.uiScale);
  };
  function openGameSettings(): void {
    syncGameSettingsUI();
    requireElement('game-settings').hidden = false;
  }
  requireElement<HTMLButtonElement>('btn-close-settings').addEventListener('click', () => {
    requireElement('game-settings').hidden = true;
  });
  requireElement<HTMLSelectElement>('setting-quality').addEventListener('change', (event) => {
    settingsManager.update({
      graphicsQuality: (event.currentTarget as HTMLSelectElement).value as 'low' | 'medium' | 'high' | 'ultra',
    });
  });
  requireElement<HTMLInputElement>('setting-resolution').addEventListener('input', (event) => {
    settingsManager.update({ resolutionScale: Number((event.currentTarget as HTMLInputElement).value) });
  });
  requireElement<HTMLInputElement>('setting-post').addEventListener('change', (event) => {
    settingsManager.update({ postProcessing: (event.currentTarget as HTMLInputElement).checked });
  });
  requireElement<HTMLInputElement>('setting-shake').addEventListener('change', (event) => {
    settingsManager.update({ screenShake: (event.currentTarget as HTMLInputElement).checked });
  });
  requireElement<HTMLInputElement>('setting-reduced-motion').addEventListener('change', (event) => {
    settingsManager.update({ reducedMotion: (event.currentTarget as HTMLInputElement).checked });
  });
  requireElement<HTMLInputElement>('setting-high-contrast').addEventListener('change', (event) => {
    settingsManager.update({ highContrast: (event.currentTarget as HTMLInputElement).checked });
  });
  requireElement<HTMLInputElement>('setting-ui-scale').addEventListener('input', (event) => {
    settingsManager.update({ uiScale: Number((event.currentTarget as HTMLInputElement).value) });
  });
  requireElement<HTMLButtonElement>('btn-reset-settings').addEventListener('click', () => {
    settingsManager.reset();
    syncGameSettingsUI();
  });
  requireElement<HTMLButtonElement>('btn-reset-controls').addEventListener('click', () => {
    settingsManager.reset();
    syncGameSettingsUI();
  });
  requireElement<HTMLButtonElement>('btn-open-audio').addEventListener('click', openAudio);
  requireElement<HTMLButtonElement>('btn-close-audio').addEventListener('click', closeAudio);
  const bindAudioRange = (id: string, key: 'masterVolume' | 'musicVolume' | 'sfxVolume' | 'environmentVolume' | 'uiVolume'): void => {
    requireElement<HTMLInputElement>(id).addEventListener('input', (event) => {
      const value = Number((event.currentTarget as HTMLInputElement).value);
      if (Number.isFinite(value)) audioManager.updateSettings({ [key]: value });
    });
  };
  bindAudioRange('audio-master', 'masterVolume');
  bindAudioRange('audio-music', 'musicVolume');
  bindAudioRange('audio-sfx', 'sfxVolume');
  bindAudioRange('audio-environment', 'environmentVolume');
  bindAudioRange('audio-ui', 'uiVolume');
  requireElement<HTMLInputElement>('mute-master').addEventListener('change', (event) =>
    audioManager.updateSettings({ masterMuted: (event.currentTarget as HTMLInputElement).checked }));
  requireElement<HTMLInputElement>('mute-music').addEventListener('change', (event) =>
    audioManager.updateSettings({ musicMuted: (event.currentTarget as HTMLInputElement).checked }));
  requireElement<HTMLInputElement>('mute-sfx').addEventListener('change', (event) =>
    audioManager.updateSettings({ sfxMuted: (event.currentTarget as HTMLInputElement).checked }));
  window.addEventListener('pointerdown', () => {
    void audioManager.ensureUserGesture();
  }, { once: true });
  document.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('button')) {
      audioManager.play({ type: 'ui-click' });
    }
  });
  requireElement<HTMLButtonElement>('btn-open-progress').addEventListener('click', openProgress);
  requireElement<HTMLButtonElement>('btn-close-progress').addEventListener('click', closeProgress);
  for (const tab of Array.from(document.querySelectorAll<HTMLButtonElement>('[data-tab]'))) {
    tab.addEventListener('click', () => {
      for (const item of document.querySelectorAll<HTMLButtonElement>('[data-tab]')) {
        item.classList.toggle('is-selected', item === tab);
      }
      requireElement('progress-daily').hidden = tab.dataset['tab'] !== 'daily';
      requireElement('progress-achievements-section').hidden = tab.dataset['tab'] !== 'achievements';
      requireElement('progress-statistics').hidden = tab.dataset['tab'] !== 'statistics';
    });
  }
  progressionManager.onEvent((event) => {
    showNotification(event);
    if (event.type === 'achievement') audioManager.play({ type: 'achievement' });
    if (event.type === 'level') audioManager.play({ type: 'level' });
    if (event.type === 'xp' || event.type === 'coins') audioManager.play({ type: 'reward' });
  });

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
  updateMainMenuProfile();
  screenManager.show('main-menu');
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
    characterPreview?.dispose();
    characterPreview = null;
    audioManager.dispose();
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
    screenManager.show('main-menu');
    updateMainMenuProfile();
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

      game = new Game(container, DEFAULT_GAME_CONFIG, worldConfig, progressionManager, audioManager);
      settingsManager.setGame(game);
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
      screenManager.show('main-menu');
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
