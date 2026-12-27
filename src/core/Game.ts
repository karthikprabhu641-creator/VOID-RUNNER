import type * as THREE from 'three';
import { AssetManager, type ProgressListener } from '../assets/AssetManager';
import { CameraManager } from '../camera/CameraManager';
import { DEFAULT_GAME_CONFIG, type GameConfig } from '../config/GameConfig';
import { Player } from '../player/Player';
import { Lighting } from '../world/Lighting';
import { World } from '../world/World';
import { GameLoop } from './GameLoop';
import { Renderer } from './Renderer';
import { SceneManager } from './SceneManager';
import { ObstacleManager } from '../obstacles/ObstacleManager';
import { PhysicsWorld } from '../physics/PhysicsWorld';
import { EnvironmentManager } from '../environment/EnvironmentManager';
import { GraphicsManager } from '../graphics/GraphicsManager';
import type { GraphicsQuality } from '../graphics/QualitySettings';
import { PostProcessing } from '../graphics/PostProcessing';
import { WorldManager } from '../worlds/WorldManager';
import { getWorldConfig } from '../worlds/WorldRegistry';
import type { WorldConfig, WorldId } from '../worlds/WorldConfig';
import type { WorldLoadProgressListener } from '../worlds/WorldLoader';
import { RunSessionManager, type RunResult, type RunSessionSnapshot } from '../systems/gameModes/RunSessionManager';
import type { RunSelection } from '../systems/gameModes/RunSelection';
import { RunPersistence } from '../systems/persistence/RunPersistence';
import { PlayerAction } from '../player/PlayerInput';
import { PlayerProfileManager } from '../systems/progression/PlayerProfileManager';
import { RewardManager } from '../systems/progression/rewards/RewardManager';
import { AchievementManager } from '../systems/progression/achievements/AchievementManager';
import { DailyChallengeManager } from '../systems/progression/dailyChallenges/DailyChallengeManager';
import { getMission } from '../systems/missions/MissionRegistry';
import { CHALLENGE_REGISTRY } from '../systems/challenges/ChallengeConfig';
import { CustomizationManager } from '../systems/customization/CustomizationManager';
import { ACCESSORY_REGISTRY } from '../systems/customization/accessories/AccessoryRegistry';
import { AudioManager } from '../systems/audio/AudioManager';

/**
 * Top-level game coordinator connecting rendering, scene management,
 * lighting, world geometry, player character, camera rig, asset loading, and the central loop.
 */
export class Game {
  private readonly container: HTMLElement;
  private readonly renderer: Renderer;
  private readonly sceneManager: SceneManager;
  private readonly cameraManager: CameraManager;
  private readonly lighting: Lighting;
  private readonly world: World;
  private readonly assetManager: AssetManager;
  private readonly player: Player;
  private readonly gameLoop: GameLoop;
  private readonly obstacleManager: ObstacleManager;
  private readonly physicsWorld: PhysicsWorld;
  private readonly environment: EnvironmentManager;
  private readonly graphicsManager: GraphicsManager;
  private readonly postProcessing: PostProcessing;
  private readonly worldManager: WorldManager;
  private readonly runSession = new RunSessionManager();
  private readonly runPersistence = new RunPersistence();
  private readonly progressionManager: PlayerProfileManager;
  private readonly rewardManager: RewardManager;
  private readonly achievementManager: AchievementManager;
  private readonly dailyChallengeManager: DailyChallengeManager;
  private readonly customizationManager: CustomizationManager;
  private readonly audioManager: AudioManager;
  private readonly configuredInitialSpeed: number;
  private readonly runUpdateListeners = new Set<(snapshot: RunSessionSnapshot) => void>();
  private readonly runEndListeners = new Set<(result: RunResult) => void>();
  private runSelection: RunSelection = { modeId: 'classic' };
  private runUpdateAccumulator = 0;
  private runEnded = false;
  private initialized = false;
  private paused = false;
  private disposed = false;

  constructor(
    container: HTMLElement,
    config: GameConfig = DEFAULT_GAME_CONFIG,
    initialWorld: WorldConfig = getWorldConfig('jungle'),
    progressionManager: PlayerProfileManager = new PlayerProfileManager(),
    audioManager: AudioManager = new AudioManager(),
  ) {
    this.container = container;
    this.progressionManager = progressionManager;
    this.rewardManager = new RewardManager(progressionManager);
    this.achievementManager = new AchievementManager(progressionManager);
    this.dailyChallengeManager = new DailyChallengeManager(progressionManager);
    this.customizationManager = new CustomizationManager(progressionManager);
    this.audioManager = audioManager;
    this.configuredInitialSpeed = config.movement.forwardSpeed;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new Renderer(container, config.renderer);
    this.sceneManager = new SceneManager(config.scene);
    this.cameraManager = new CameraManager(config.camera, width, height);
    this.cameraManager.setGroundY(config.movement.groundY);

    this.lighting = new Lighting(config.lighting, this.renderer.getShadowMapSize());
    this.environment = new EnvironmentManager(
      this.sceneManager.getScene(),
      config.environment,
      config.scene,
      config.lighting,
    );
    this.world = new World(config.track, initialWorld);
    this.assetManager = new AssetManager();
    this.player = new Player(this.assetManager, config.player, config.movement);
    this.obstacleManager = new ObstacleManager(
      config.track.laneWidth,
      config.obstacles,
    );
    this.physicsWorld = new PhysicsWorld(config.collision);
    this.postProcessing = new PostProcessing(
      this.renderer.getWebGLRenderer(),
      config.graphics.postProcessingEnabled,
    );
    this.graphicsManager = new GraphicsManager(
      this.renderer,
      this.lighting,
      this.environment,
      this.postProcessing,
      config.graphics,
      this.world,
    );
    this.graphicsManager.setQuality(config.graphics.quality);
    this.worldManager = new WorldManager(
      initialWorld,
      this.world,
      this.lighting,
      this.environment,
      this.obstacleManager,
      this.sceneManager,
    );
    this.player.onAction((action) => {
      if (action === PlayerAction.JUMP) {
        this.runSession.recordJump();
        this.audioManager.play({ type: 'jump' });
      } else if (action === PlayerAction.SLIDE) {
        this.runSession.recordSlide();
        this.audioManager.play({ type: 'slide' });
      } else {
        this.runSession.recordLaneChange();
        this.audioManager.play({ type: 'lane' });
      }
    });
    this.obstacleManager.onObstaclePassed((obstacle) => {
      this.runSession.recordObstaclePassed();
      this.audioManager.play({ type: 'obstacle-pass', obstacleType: obstacle.getType() });
    });

    this.sceneManager.add(this.lighting.getObject3D());
    this.sceneManager.add(this.world.getObject3D());
    this.sceneManager.add(this.obstacleManager.getObject3D());
    this.sceneManager.add(this.player.getObject3D());

    // Initialize procedural PBR environment reflections using the underlying WebGLRenderer.
    // SceneManager keeps ownership of the generated PMREM target and disposes it cleanly.
    this.sceneManager.initEnvironment(this.getInternalRenderer());

    this.gameLoop = new GameLoop(
      this.handleUpdate,
      this.handleRender,
      config.loop.maxDeltaTime,
    );

    window.addEventListener('resize', this.handleResize);
    this.handleResize();
  }

  private getInternalRenderer(): THREE.WebGLRenderer {
    return this.renderer.getWebGLRenderer();
  }

  public async initialize(): Promise<void> {
    if (this.disposed || this.initialized) {
      return;
    }

    await this.player.initialize();
    if (this.disposed) {
      return;
    }

    const equippedIds = new Set(this.customizationManager.getEquippedAccessoryIds());
    const accessories = ACCESSORY_REGISTRY.filter((item) => equippedIds.has(item.id));
    this.player.applyCustomization(this.customizationManager.getEquippedSkin(), accessories);

    const playerPos = this.player.getPosition();
    this.cameraManager.setTargetPosition(
      playerPos.x,
      playerPos.y,
      playerPos.z,
      this.player.getState(),
    );
    this.cameraManager.snapToTarget();
    this.initialized = true;
  }

  private readonly handleUpdate = (deltaTime: number, _elapsedTime: number): void => {
    const wasRunning = this.player.isRunningActive();
    if (wasRunning && !this.runEnded) {
      const mode = this.runSession.getModeConfig();
      const speed = this.runSession.getSpeed(
        this.runSession.getElapsedTime(),
        this.configuredInitialSpeed,
        mode.speedIncreasePerSecond,
      );
      this.player.setForwardSpeed(speed);
    }
    this.world.update(deltaTime, this.player.isRunningActive());
    const groundedBeforeUpdate = this.player.isGrounded();
    this.player.update(deltaTime);
    if (groundedBeforeUpdate === false && this.player.isGrounded()) {
      this.audioManager.play({
        type: 'landing',
        worldId: this.worldManager.getCurrentWorld().id,
      });
    }
    this.audioManager.update(
      deltaTime,
      this.player.isRunningActive(),
      this.player.getForwardSpeed(),
    );

    const playerPos = this.player.getPosition();
    this.environment.update(
      deltaTime,
      playerPos,
      this.player.isRunningActive(),
    );
    if (!this.runEnded) {
      this.obstacleManager.update(deltaTime, playerPos.z);
      const collided = this.physicsWorld.collisions.update(
        deltaTime,
        playerPos,
        this.player.getColliderHeight(),
        this.player.isSliding(),
        this.obstacleManager.getObstacles(),
      );
      if (collided) {
        this.runSession.recordCollision();
        this.player.kill();
        this.audioManager.play({ type: 'collision' });
        this.finishRun(this.runSession.fail('The runner collided with an obstacle.'));
      }
    }
    if (wasRunning && !this.runEnded) {
      this.runSession.advance(deltaTime, this.player.getForwardSpeed());
      const result = this.runSession.update();
      if (result) {
        this.finishRun(result);
      }
      this.runUpdateAccumulator += deltaTime;
      if (this.runUpdateAccumulator >= 0.2) {
        this.runUpdateAccumulator %= 0.2;
        this.emitRunUpdate();
      }
    }
    this.world.followPlayerZ(playerPos.z);
    this.lighting.followPlayerZ(playerPos.z);

    this.cameraManager.setTargetPosition(
      playerPos.x,
      playerPos.y,
      playerPos.z,
      this.player.getState(),
    );
    this.cameraManager.update(deltaTime);
  };

  private finishRun(result: RunResult | undefined): void {
    if (!result || this.runEnded) {
      return;
    }
    this.runEnded = true;
    if (this.player.isRunningActive()) {
      this.player.setRunningActive(false);
    }
    const missionId = this.runSession.getMissionId();
    this.runPersistence.recordRun(
      result.stats,
      missionId,
      this.runSession.getChallengeId(),
      result.outcome === 'completed',
      result.objective?.current,
    );
    this.rewardManager.rewardRun(result);
    if (result.outcome === 'completed') {
      if (missionId) {
        const mission = getMission(missionId);
        this.rewardManager.rewardMission(mission);
      }
      const challengeId = this.runSession.getChallengeId();
      if (challengeId) {
        const challenge = CHALLENGE_REGISTRY.find((item) => item.id === challengeId);
        if (challenge) {
          this.rewardManager.rewardChallenge(challenge);
        }
      }
    }
    this.dailyChallengeManager.update(result);
    this.achievementManager.check(result);
    this.progressionManager.save();
    if (result.outcome === 'completed') {
      this.audioManager.missionComplete();
    } else {
      this.audioManager.gameOver();
    }
    this.emitRunUpdate();
    for (const listener of this.runEndListeners) {
      listener(result);
    }
  }

  private emitRunUpdate(): void {
    const snapshot = this.runSession.getSnapshot();
    for (const listener of this.runUpdateListeners) {
      listener(snapshot);
    }
  }

  private readonly handleRender = (): void => {
    this.postProcessing.render(this.sceneManager.getScene(), this.cameraManager.getCamera());
  };

  private readonly handleResize = (): void => {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);

    this.renderer.resize(width, height);
    this.cameraManager.resize(width, height);
    this.postProcessing.resize(width, height);
  };

  public onAssetProgress(listener: ProgressListener): () => void {
    return this.assetManager.onProgress(listener);
  }

  public start(): void {
    if (this.disposed) {
      throw new Error('Cannot start a disposed Game instance.');
    }
    if (this.gameLoop.isRunning()) {
      return;
    }
    this.beginRun();
    this.audioManager.ensureUserGesture();
    this.audioManager.startGameplay(this.worldManager.getCurrentWorld().id);
    this.paused = false;
    this.runEnded = false;
    if (this.initialized) {
      this.player.setRunningActive(true);
    }
    this.gameLoop.start();
  }

  private beginRun(): void {
    this.player.reset();
    this.obstacleManager.reset(this.player.getPosition().z);
    this.runUpdateAccumulator = 0;
    this.runSession.begin(
      this.runSelection,
      this.worldManager.getCurrentWorld().id,
      this.configuredInitialSpeed,
    );
    this.player.setForwardSpeed(this.configuredInitialSpeed);
    this.runPersistence.saveSelection(this.runSelection, this.worldManager.getCurrentWorld().id);
    this.emitRunUpdate();
  }

  public restartRun(): void {
    if (this.disposed) {
      throw new Error('Cannot restart a disposed Game instance.');
    }
    this.gameLoop.stop();
    this.beginRun();
    this.paused = false;
    this.runEnded = false;
    this.player.setRunningActive(this.initialized);
    this.gameLoop.start();
  }

  public setRunSelection(selection: RunSelection): void {
    if (this.gameLoop.isRunning()) {
      throw new Error('Run selection cannot be changed while a game is active.');
    }
    this.runSelection = selection;
  }

  public getRunSelection(): RunSelection {
    return this.runSelection;
  }

  public getRunSnapshot(): RunSessionSnapshot {
    return this.runSession.getSnapshot();
  }

  public getPersistentRunData() {
    return this.runPersistence.getData();
  }

  public getProgressionManager(): PlayerProfileManager {
    return this.progressionManager;
  }

  public getCustomizationManager(): CustomizationManager {
    return this.customizationManager;
  }

  public getAudioManager(): AudioManager {
    return this.audioManager;
  }

  public onRunUpdate(listener: (snapshot: RunSessionSnapshot) => void): () => void {
    this.runUpdateListeners.add(listener);
    return () => this.runUpdateListeners.delete(listener);
  }

  public onRunEnd(listener: (result: RunResult) => void): () => void {
    this.runEndListeners.add(listener);
    return () => this.runEndListeners.delete(listener);
  }

  public stop(): void {
    this.player.setRunningActive(false);
    this.gameLoop.stop();
  }

  public setPaused(paused: boolean): void {
    if (this.disposed || this.runEnded || this.paused === paused) {
      return;
    }
    this.paused = paused;
    this.player.setRunningActive(!paused && this.gameLoop.isRunning());
    if (paused) {
      this.audioManager.pause();
    } else {
      this.audioManager.resume(this.worldManager.getCurrentWorld().id);
    }
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public getAssetManager(): AssetManager {
    return this.assetManager;
  }

  public getCameraManager(): CameraManager {
    return this.cameraManager;
  }

  public getPlayer(): Player {
    return this.player;
  }

  public setGraphicsQuality(quality: GraphicsQuality): void {
    this.graphicsManager.setQuality(quality);
  }

  public getGraphicsQuality(): GraphicsQuality {
    return this.graphicsManager.getQuality();
  }

  public async selectWorld(
    worldId: WorldId,
    onProgress?: WorldLoadProgressListener,
  ): Promise<WorldConfig> {
    const world = await this.worldManager.selectWorld(worldId, onProgress);
    this.audioManager.setWorld(world.id);
    return world;
  }

  public getCurrentWorld(): WorldConfig {
    return this.worldManager.getCurrentWorld();
  }

  public setPostProcessingEnabled(enabled: boolean): void {
    this.graphicsManager.setPostProcessingEnabled(enabled);
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    this.runUpdateListeners.clear();
    this.runEndListeners.clear();
    this.audioManager.dispose();
    window.removeEventListener('resize', this.handleResize);
    this.gameLoop.dispose();
    this.player.dispose();
    this.obstacleManager.dispose();
    this.physicsWorld.dispose();
    this.world.dispose();
    this.lighting.dispose();
    this.environment.dispose();
    this.postProcessing.dispose();
    this.assetManager.dispose();
    this.sceneManager.dispose();
    this.renderer.dispose();
  }
}
