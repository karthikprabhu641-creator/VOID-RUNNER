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
  private runEnded = false;
  private initialized = false;
  private paused = false;
  private disposed = false;

  constructor(
    container: HTMLElement,
    config: GameConfig = DEFAULT_GAME_CONFIG,
    initialWorld: WorldConfig = getWorldConfig('jungle'),
  ) {
    this.container = container;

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
    this.world.update(deltaTime, this.player.isRunningActive());
    this.player.update(deltaTime);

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
        this.runEnded = true;
        this.player.kill();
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
    this.paused = false;
    this.runEnded = false;
    if (this.initialized) {
      this.player.setRunningActive(true);
    }
    this.gameLoop.start();
  }

  public stop(): void {
    this.player.setRunningActive(false);
    this.gameLoop.stop();
  }

  public setPaused(paused: boolean): void {
    if (this.disposed || this.paused === paused) {
      return;
    }
    this.paused = paused;
    this.player.setRunningActive(!paused && this.gameLoop.isRunning());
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
    return this.worldManager.selectWorld(worldId, onProgress);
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
