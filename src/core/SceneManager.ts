import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { SceneConfig } from '../config/GameConfig';

/**
 * Manages the Three.js Scene, atmospheric fog, sky backdrop,
 * procedural PBR environment map, and deterministic scene resource disposal.
 */
export class SceneManager {
  private readonly scene: THREE.Scene;
  private environmentRenderTarget: THREE.WebGLRenderTarget | null = null;

  constructor(config: SceneConfig) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(config.backgroundColor);
    this.scene.fog = new THREE.Fog(config.fogColor, config.fogNear, config.fogFar);
  }

  /**
   * Generates a lightweight procedural environment map so PBR materials
   * receive realistic ambient reflections without external HDRI files.
   */
  public initEnvironment(webglRenderer: THREE.WebGLRenderer): void {
    if (this.environmentRenderTarget) {
      return;
    }

    const pmremGenerator = new THREE.PMREMGenerator(webglRenderer);
    pmremGenerator.compileEquirectangularShader();

    const roomEnvironment = new RoomEnvironment();
    this.environmentRenderTarget = pmremGenerator.fromScene(roomEnvironment, 0.04);
    this.scene.environment = this.environmentRenderTarget.texture;
    this.scene.environmentIntensity = 0.35;

    roomEnvironment.dispose();
    pmremGenerator.dispose();
  }

  public add(object: THREE.Object3D): void {
    this.scene.add(object);
  }

  public remove(object: THREE.Object3D): void {
    this.scene.remove(object);
  }

  public getScene(): THREE.Scene {
    return this.scene;
  }

  public setWorldAtmosphere(
    backgroundColor: number,
    fogColor: number,
    fogNear: number,
    fogFar: number,
  ): void {
    this.scene.background = new THREE.Color(backgroundColor);
    this.scene.fog = new THREE.Fog(fogColor, fogNear, fogFar);
  }

  public dispose(): void {
    this.scene.traverse((child) => {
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

    if (this.environmentRenderTarget) {
      this.environmentRenderTarget.dispose();
      this.environmentRenderTarget = null;
      this.scene.environment = null;
    }

    this.scene.clear();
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
