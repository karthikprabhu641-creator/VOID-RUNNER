import type * as THREE from 'three';
import { AssetManager } from '../assets/AssetManager';
import { CameraManager } from '../camera/CameraManager';
import { DEFAULT_GAME_CONFIG, type GameConfig } from '../config/GameConfig';
import { Lighting } from '../world/Lighting';
import { World } from '../world/World';
import { GameLoop } from './GameLoop';
import { Renderer } from './Renderer';
import { SceneManager } from './SceneManager';

/**
 * Top-level game coordinator connecting rendering, scene management,
 * lighting, world geometry, camera rig, asset loading, and the central loop.
 */
export class Game {
  private readonly container: HTMLElement;
  private readonly renderer: Renderer;
  private readonly sceneManager: SceneManager;
  private readonly cameraManager: CameraManager;
  private readonly lighting: Lighting;
  private readonly world: World;
  private readonly assetManager: AssetManager;
  private readonly gameLoop: GameLoop;
  private disposed = false;

  constructor(container: HTMLElement, config: GameConfig = DEFAULT_GAME_CONFIG) {
    this.container = container;

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new Renderer(container, config.renderer);
    this.sceneManager = new SceneManager(config.scene);
    this.cameraManager = new CameraManager(config.camera, width, height);

    this.lighting = new Lighting(config.lighting, this.renderer.getShadowMapSize());
    this.world = new World(config.track);
    this.assetManager = new AssetManager();

    this.sceneManager.add(this.lighting.getObject3D());
    this.sceneManager.add(this.world.getObject3D());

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

  private readonly handleUpdate = (deltaTime: number, _elapsedTime: number): void => {
    this.world.update(deltaTime);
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

  public start(): void {
    if (this.disposed) {
      throw new Error('Cannot start a disposed Game instance.');
    }
    this.gameLoop.start();
  }

  public stop(): void {
    this.gameLoop.stop();
  }

  public getAssetManager(): AssetManager {
    return this.assetManager;
  }

  public getCameraManager(): CameraManager {
    return this.cameraManager;
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;

    window.removeEventListener('resize', this.handleResize);
    this.gameLoop.dispose();
    this.world.dispose();
    this.lighting.dispose();
    this.assetManager.dispose();
    this.sceneManager.dispose();
    this.renderer.dispose();
  }
}
