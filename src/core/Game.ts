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
  private initialized = false;
  private paused = false;
  private disposed = false;

  constructor(container: HTMLElement, config: GameConfig = DEFAULT_GAME_CONFIG) {
    this.container = container;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new Renderer(container, config.renderer);
    this.sceneManager = new SceneManager(config.scene);
    this.cameraManager = new CameraManager(config.camera, width, height);
    this.cameraManager.setGroundY(config.movement.groundY);

    this.lighting = new Lighting(config.lighting, this.renderer.getShadowMapSize());
    this.world = new World(config.track);
    this.assetManager = new AssetManager();
    this.player = new Player(this.assetManager, config.player, config.movement);

    this.sceneManager.add(this.lighting.getObject3D());
    this.sceneManager.add(this.world.getObject3D());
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
    this.world.update(deltaTime);
    this.player.update(deltaTime);

    const playerPos = this.player.getPosition();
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
    this.renderer.render(this.sceneManager.getScene(), this.cameraManager.getCamera());
  };

  private readonly handleResize = (): void => {
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);

    this.renderer.resize(width, height);
    this.cameraManager.resize(width, height);
  };

  public onAssetProgress(listener: ProgressListener): () => void {
    return this.assetManager.onProgress(listener);
  }

  public start(): void {
    if (this.disposed) {
      throw new Error('Cannot start a disposed Game instance.');
    }
    this.paused = false;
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

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    window.removeEventListener('resize', this.handleResize);
    this.gameLoop.dispose();
    this.player.dispose();
    this.world.dispose();
    this.lighting.dispose();
    this.assetManager.dispose();
    this.sceneManager.dispose();
    this.renderer.dispose();
  }
}
