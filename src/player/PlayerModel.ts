import * as THREE from 'three';
import { clone as cloneSkinnedObject } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { AssetManager } from '../assets/AssetManager';
import type { PlayerConfig } from './PlayerConfig';
import type { CharacterSkinDefinition } from '../systems/customization/CharacterAppearance';
import type { AccessoryDefinition } from '../systems/customization/accessories/AccessoryRegistry';
import { CharacterCustomizer } from '../systems/customization/CharacterCustomizer';

/**
 * Loads, clones, scales, grounds, and manages the 3D character mesh hierarchy.
 * Supports GLB/GLTF models with SkeletonUtils cloning for reusable instances,
 * and builds a proportional procedural humanoid fallback if model loading fails.
 */
export class PlayerModel {
  private readonly root = new THREE.Group();
  private readonly config: PlayerConfig;
  private readonly assetManager: AssetManager;

  private modelScene: THREE.Object3D | null = null;
  private animations: THREE.AnimationClip[] = [];
  private usingFallback = false;
  private readonly fallbackDisposables: Array<{ dispose: () => void }> = [];
  private readonly clonedMaterials: THREE.Material[] = [];
  private readonly characterCustomizer = new CharacterCustomizer();

  constructor(assetManager: AssetManager, config: PlayerConfig) {
    this.assetManager = assetManager;
    this.config = config;
    this.root.name = 'PlayerModelRoot';
  }

  public async load(): Promise<void> {
    this.clearCurrentModel();

    try {
      const gltf = await this.assetManager.loadModel(this.config.modelPath);
      const instance = cloneSkinnedObject(gltf.scene);

      this.configureLoadedModel(instance);
      this.modelScene = instance;
      this.animations = gltf.animations;
      this.usingFallback = false;
      this.root.add(instance);
    } catch (error) {
      console.warn(
        `[PlayerModel] Failed to load "${this.config.modelPath}". Falling back to procedural character.`,
        error,
      );
      const fallback = this.createProceduralFallback();
      this.modelScene = fallback;
      this.animations = [];
      this.usingFallback = true;
      this.root.add(fallback);
    }
  }

  private configureLoadedModel(model: THREE.Object3D): void {
    model.scale.setScalar(this.config.scale);
    model.rotation.y = this.config.rotationY;

    model.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (Array.isArray(child.material)) {
          child.material = child.material.map((material) => material.clone());
        } else {
          child.material = child.material.clone();
        }
        const cloned = Array.isArray(child.material) ? child.material : [child.material];
        this.clonedMaterials.push(...cloned);
        child.castShadow = true;
        child.receiveShadow = true;
        child.material instanceof Array
          ? child.material.forEach((material) => this.configurePbrMaterial(material))
          : this.configurePbrMaterial(child.material);
        // Prevent frustum-culling flicker on skinned meshes during animations.
        if (child instanceof THREE.SkinnedMesh) {
          child.frustumCulled = false;
        }
      }
    });

    // Align the lowest point of the character precisely onto groundY.
    model.updateMatrixWorld(true);
    const bounds = new THREE.Box3().setFromObject(model);
    if (!bounds.isEmpty()) {
      const yCorrection = this.config.groundY - bounds.min.y;
      model.position.y += yCorrection;
    }
  }

  private configurePbrMaterial(material: THREE.Material): void {
    if (!(material instanceof THREE.MeshStandardMaterial)) {
      return;
    }
    material.roughness = Math.min(material.roughness, 0.82);
    material.envMapIntensity = 1.15;
    for (const texture of [
      material.map,
      material.normalMap,
      material.roughnessMap,
      material.metalnessMap,
      material.aoMap,
    ]) {
      if (texture) {
        texture.anisotropy = 8;
        texture.minFilter = THREE.LinearMipmapLinearFilter;
        texture.magFilter = THREE.LinearFilter;
      }
    }
  }

  private createProceduralFallback(): THREE.Group {
    const group = new THREE.Group();
    group.name = 'ProceduralFallbackCharacter';

    const skinMat = this.trackFallback(
      new THREE.MeshStandardMaterial({ color: 0xd9a78b, roughness: 0.65, metalness: 0.04 }),
    );
    const jacketMat = this.trackFallback(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.15 }),
    );
    const accentMat = this.trackFallback(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.35,
        metalness: 0.25,
      }),
    );
    const pantsMat = this.trackFallback(
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78, metalness: 0.05 }),
    );
    const shoeMat = this.trackFallback(
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5, metalness: 0.1 }),
    );

    const addPart = (
      name: string,
      geometry: THREE.BufferGeometry,
      material: THREE.Material,
      x: number,
      y: number,
      z: number,
    ): THREE.Mesh => {
      this.trackFallback(geometry);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };

    // Shoes, legs, torso, arms, neck, and head arranged around feet at y = 0, facing -Z.
    addPart('LeftShoe', new THREE.BoxGeometry(0.14, 0.1, 0.28), shoeMat, -0.11, 0.05, -0.04);
    addPart('RightShoe', new THREE.BoxGeometry(0.14, 0.1, 0.28), shoeMat, 0.11, 0.05, -0.04);
    addPart('LeftLeg', new THREE.CapsuleGeometry(0.085, 0.62, 6, 12), pantsMat, -0.11, 0.5, 0);
    addPart('RightLeg', new THREE.CapsuleGeometry(0.085, 0.62, 6, 12), pantsMat, 0.11, 0.5, 0);
    addPart('Torso', new THREE.CapsuleGeometry(0.2, 0.42, 8, 14), jacketMat, 0, 1.18, 0);
    addPart('ChestStripe', new THREE.BoxGeometry(0.32, 0.08, 0.04), accentMat, 0, 1.26, -0.19);
    addPart('LeftArm', new THREE.CapsuleGeometry(0.065, 0.46, 6, 10), jacketMat, -0.29, 1.15, 0);
    addPart('RightArm', new THREE.CapsuleGeometry(0.065, 0.46, 6, 10), jacketMat, 0.29, 1.15, 0);
    addPart('Neck', new THREE.CylinderGeometry(0.06, 0.07, 0.1, 10), skinMat, 0, 1.54, 0);
    addPart('Head', new THREE.SphereGeometry(0.135, 16, 16), skinMat, 0, 1.7, 0);

    group.scale.setScalar(this.config.scale);
    group.rotation.y = this.config.rotationY;
    return group;
  }

  private trackFallback<T extends { dispose: () => void }>(resource: T): T {
    this.fallbackDisposables.push(resource);
    return resource;
  }

  private clearCurrentModel(): void {
    this.characterCustomizer.clearAccessories(this.root);
    if (this.modelScene) {
      this.root.remove(this.modelScene);
      this.modelScene = null;
    }
    for (const resource of this.fallbackDisposables) {
      resource.dispose();
    }
    this.fallbackDisposables.length = 0;
    for (const material of this.clonedMaterials) {
      material.dispose();
    }
    this.clonedMaterials.length = 0;
    this.animations = [];
    this.usingFallback = false;
  }

  public getRoot(): THREE.Group {
    return this.root;
  }

  public getAnimations(): readonly THREE.AnimationClip[] {
    return this.animations;
  }

  public isFallback(): boolean {
    return this.usingFallback;
  }

  public applyCustomization(
    skin: CharacterSkinDefinition,
    accessories: readonly AccessoryDefinition[],
  ): void {
    this.characterCustomizer.applySkin(this.root, skin);
    this.characterCustomizer.applyAccessories(this.root, accessories);
  }

  public dispose(): void {
    this.characterCustomizer.dispose();
    this.clearCurrentModel();
    this.root.clear();
  }
}
