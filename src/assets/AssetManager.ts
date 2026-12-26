import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface AssetProgress {
  readonly url: string;
  readonly loaded: number;
  readonly total: number;
  readonly ratio: number;
}

export type ProgressListener = (progress: AssetProgress) => void;

export interface TextureLoadOptions {
  readonly colorSpace?: THREE.ColorSpace;
  readonly wrapS?: THREE.Wrapping;
  readonly wrapT?: THREE.Wrapping;
  readonly anisotropy?: number;
}

/**
 * Centralized asset loader and cache for GLTF/GLB models and textures.
 * Deduplicates concurrent requests, tracks loading progress, and disposes cached resources.
 */
export class AssetManager {
  private readonly loadingManager: THREE.LoadingManager;
  private readonly gltfLoader: GLTFLoader;
  private readonly textureLoader: THREE.TextureLoader;

  private readonly models = new Map<string, GLTF>();
  private readonly textures = new Map<string, THREE.Texture>();
  private readonly pendingModels = new Map<string, Promise<GLTF>>();
  private readonly pendingTextures = new Map<string, Promise<THREE.Texture>>();
  private readonly progressListeners = new Set<ProgressListener>();

  constructor() {
    this.loadingManager = new THREE.LoadingManager();
    this.loadingManager.onProgress = (url, loaded, total) => {
      const ratio = total > 0 ? loaded / total : 1;
      const snapshot: AssetProgress = { url, loaded, total, ratio };
      for (const listener of this.progressListeners) {
        listener(snapshot);
      }
    };

    this.loadingManager.onError = (url) => {
      console.error(`[AssetManager] Failed to load asset: ${url}`);
    };

    this.gltfLoader = new GLTFLoader(this.loadingManager);
    this.textureLoader = new THREE.TextureLoader(this.loadingManager);
  }

  public onProgress(listener: ProgressListener): () => void {
    this.progressListeners.add(listener);
    return () => {
      this.progressListeners.delete(listener);
    };
  }

  public loadModel(url: string): Promise<GLTF> {
    const cached = this.models.get(url);
    if (cached) {
      return Promise.resolve(cached);
    }

    const inFlight = this.pendingModels.get(url);
    if (inFlight) {
      return inFlight;
    }

    const promise = new Promise<GLTF>((resolve, reject) => {
      this.gltfLoader.load(
        url,
        (gltf) => {
          this.pendingModels.delete(url);
          this.models.set(url, gltf);
          resolve(gltf);
        },
        undefined,
        (error) => {
          this.pendingModels.delete(url);
          const message = error instanceof Error ? error.message : String(error);
          reject(new Error(`AssetManager: failed to load GLTF model "${url}": ${message}`));
        },
      );
    });

    this.pendingModels.set(url, promise);
    return promise;
  }

  public loadTexture(url: string, options: TextureLoadOptions = {}): Promise<THREE.Texture> {
    const cached = this.textures.get(url);
    if (cached) {
      return Promise.resolve(cached);
    }

    const inFlight = this.pendingTextures.get(url);
    if (inFlight) {
      return inFlight;
    }

    const promise = new Promise<THREE.Texture>((resolve, reject) => {
      this.textureLoader.load(
        url,
        (texture) => {
          this.pendingTextures.delete(url);
          texture.colorSpace = options.colorSpace ?? THREE.SRGBColorSpace;
          if (options.wrapS !== undefined) {
            texture.wrapS = options.wrapS;
          }
          if (options.wrapT !== undefined) {
            texture.wrapT = options.wrapT;
          }
          if (options.anisotropy !== undefined) {
            texture.anisotropy = options.anisotropy;
          }
          this.textures.set(url, texture);
          resolve(texture);
        },
        undefined,
        (error) => {
          this.pendingTextures.delete(url);
          const message = error instanceof Error ? error.message : String(error);
          reject(new Error(`AssetManager: failed to load texture "${url}": ${message}`));
        },
      );
    });

    this.pendingTextures.set(url, promise);
    return promise;
  }

  public getModel(url: string): GLTF | undefined {
    return this.models.get(url);
  }

  public getTexture(url: string): THREE.Texture | undefined {
    return this.textures.get(url);
  }

  public hasModel(url: string): boolean {
    return this.models.has(url);
  }

  public hasTexture(url: string): boolean {
    return this.textures.has(url);
  }

  public dispose(): void {
    for (const texture of this.textures.values()) {
      texture.dispose();
    }
    this.textures.clear();

    for (const gltf of this.models.values()) {
      gltf.scene.traverse((child) => {
        if (child instanceof THREE.Mesh) {
          child.geometry.dispose();
          if (Array.isArray(child.material)) {
            for (const material of child.material) {
              this.disposeMaterial(material);
            }
          } else if (child.material) {
            this.disposeMaterial(child.material);
          }
        }
      });
    }
    this.models.clear();

    this.pendingModels.clear();
    this.pendingTextures.clear();
    this.progressListeners.clear();
  }

  private disposeMaterial(material: THREE.Material): void {
    for (const value of Object.values(material)) {
      if (value instanceof THREE.Texture) {
        value.dispose();
      }
    }
    material.dispose();
  }
}
