import * as THREE from 'three';
import type { RendererConfig } from '../config/GameConfig';

/**
 * Wraps WebGLRenderer initialization, PBR tone-mapping/color-space setup,
 * shadow mapping, responsive DPI scaling, and context-loss handling.
 */
export class Renderer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly container: HTMLElement;
  private readonly config: RendererConfig;
  private maxPixelRatio: number;
  private isContextLost = false;

  constructor(container: HTMLElement, config: RendererConfig) {
    this.container = container;
    this.config = config;
    this.maxPixelRatio = config.maxPixelRatio;

    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: config.antialias,
        powerPreference: config.powerPreference,
        alpha: false,
      });
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to create WebGLRenderer: ${reason}`);
    }

    this.configureRenderer();
    this.mountCanvas();
    this.bindContextEvents();
  }

  private configureRenderer(): void {
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = this.config.toneMappingExposure;

    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setClearColor(0x090f18, 1);

    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.resize(width, height);
  }

  private mountCanvas(): void {
    this.container.appendChild(this.renderer.domElement);
  }

  private readonly handleContextLost = (event: Event): void => {
    event.preventDefault();
    this.isContextLost = true;
    console.warn('[Renderer] WebGL context lost. Waiting for restoration.');
  };

  private readonly handleContextRestored = (): void => {
    this.isContextLost = false;
    console.info('[Renderer] WebGL context restored.');
  };

  private bindContextEvents(): void {
    const canvas = this.renderer.domElement;
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);
  }

  public resize(width: number, height: number): void {
    const safeWidth = Math.max(width, 1);
    const safeHeight = Math.max(height, 1);
    const pixelRatio = Math.min(window.devicePixelRatio || 1, this.maxPixelRatio);

    this.renderer.setPixelRatio(pixelRatio);
    this.renderer.setSize(safeWidth, safeHeight, false);
  }

  public setQuality(maxPixelRatio: number, shadowsEnabled: boolean): void {
    this.maxPixelRatio = Math.max(1, maxPixelRatio);
    this.renderer.shadowMap.enabled = shadowsEnabled;
    this.resize(this.container.clientWidth, this.container.clientHeight);
  }

  public render(scene: THREE.Scene, camera: THREE.Camera): void {
    if (this.isContextLost) {
      return;
    }
    this.renderer.render(scene, camera);
  }

  public getDomElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public getWebGLRenderer(): THREE.WebGLRenderer {
    return this.renderer;
  }

  public getShadowMapSize(): number {
    return Math.min(this.config.shadowMapSize, this.renderer.capabilities.maxTextureSize);
  }

  public getMaxTextureSize(): number {
    return this.renderer.capabilities.maxTextureSize;
  }

  public dispose(): void {
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.renderer.dispose();
    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
