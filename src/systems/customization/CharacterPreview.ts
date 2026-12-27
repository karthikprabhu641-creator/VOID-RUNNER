import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinnedObject } from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { CharacterSkinDefinition } from './CharacterAppearance';
import type { AccessoryDefinition } from './accessories/AccessoryRegistry';
import { CharacterCustomizer } from './CharacterCustomizer';

export class CharacterPreview {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly root = new THREE.Group();
  private readonly customizer = new CharacterCustomizer();
  private readonly clock = new THREE.Clock();
  private readonly loader = new GLTFLoader();
  private modelPromise: Promise<GLTF> | null = null;
  private character: THREE.Object3D | null = null;
  private mixer: THREE.AnimationMixer | null = null;
  private idleAction: THREE.AnimationAction | null = null;
  private runAction: THREE.AnimationAction | null = null;
  private currentSkin: CharacterSkinDefinition | null = null;
  private accessories: readonly AccessoryDefinition[] = [];
  private animationFrame = 0;
  private phase = 0;
  private running = false;
  private rotationTarget = 0;
  private disposed = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.scene.background = new THREE.Color(0x090f1d);
    this.camera.position.set(0, 1.25, 3.5);
    this.camera.lookAt(0, 1, 0);
    this.scene.add(new THREE.HemisphereLight(0xdbeafe, 0x111827, 2.2));
    const key = new THREE.DirectionalLight(0xffe7b3, 3);
    key.position.set(2, 4, 3);
    key.castShadow = true;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 2);
    rim.position.set(-3, 2, -2);
    this.scene.add(rim);
    this.scene.add(this.root);
    this.resize();
    this.animate();
  }

  public setSkin(skin: CharacterSkinDefinition): void {
    this.currentSkin = skin;
    if (this.character) {
      this.customizer.applySkin(this.character, skin);
      return;
    }
    this.modelPromise ??= this.loader.loadAsync('/assets/models/characters/Soldier.glb');
    void this.modelPromise.then((gltf) => {
      if (this.disposed || this.character) return;
      const model = cloneSkinnedObject(gltf.scene);
      model.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        child.castShadow = true;
        child.receiveShadow = true;
        if (Array.isArray(child.material)) {
          child.material = child.material.map((material) => material.clone());
        } else {
          child.material = child.material.clone();
        }
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of materials) {
          if (!(material instanceof THREE.MeshStandardMaterial)) continue;
          material.envMapIntensity = 1.15;
          for (const texture of [material.map, material.normalMap, material.roughnessMap]) {
            if (texture) texture.anisotropy = 8;
          }
        }
      });
      model.updateMatrixWorld(true);
      const bounds = new THREE.Box3().setFromObject(model);
      const height = Math.max(bounds.max.y - bounds.min.y, 0.1);
      model.scale.setScalar(1.9 / height);
      model.position.y = -bounds.min.y * (1.9 / height);
      this.character = model;
      this.root.add(model);
      this.mixer = new THREE.AnimationMixer(model);
      const idle = gltf.animations.find((clip) => /idle|stand|breath/i.test(clip.name));
      const run = gltf.animations.find((clip) => /run|sprint/i.test(clip.name));
      if (idle) {
        this.idleAction = this.mixer.clipAction(idle);
        this.idleAction.play();
      }
      if (run) this.runAction = this.mixer.clipAction(run);
      if (this.currentSkin) this.customizer.applySkin(model, this.currentSkin);
      this.customizer.applyAccessories(this.root, this.accessories);
    }).catch((error: unknown) => {
      console.warn('[CharacterPreview] Could not load the licensed character model:', error);
      if (this.disposed || this.character || !this.currentSkin) return;
      const fallback = this.createCharacter(this.currentSkin.appearance);
      this.character = fallback;
      this.root.add(fallback);
      this.customizer.applySkin(fallback, this.currentSkin);
      this.customizer.applyAccessories(this.root, this.accessories);
    });
  }

  public setAccessories(accessories: readonly AccessoryDefinition[]): void {
    this.accessories = accessories;
    if (this.character) this.customizer.applyAccessories(this.root, accessories);
  }

  public setRunning(running: boolean): void {
    this.running = running;
    if (running && this.runAction) {
      this.idleAction?.fadeOut(0.2);
      this.runAction.reset().fadeIn(0.2).play();
    } else if (!running && this.idleAction) {
      this.runAction?.fadeOut(0.2);
      this.idleAction.reset().fadeIn(0.2).play();
    }
  }

  public rotate(delta: number): void {
    this.rotationTarget += delta;
  }

  public zoom(delta: number): void {
    this.camera.position.z = Math.max(2.2, Math.min(5.5, this.camera.position.z + delta));
  }

  public resize(): void {
    const rect = this.canvas.getBoundingClientRect();
    const width = Math.max(rect.width, 1);
    const height = Math.max(rect.height, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private createCharacter(appearance: CharacterSkinDefinition['appearance']): THREE.Group {
    const group = new THREE.Group();
    const standard = (color: number, roughness = 0.6, metalness = 0.1) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const skin = standard(appearance.skin, 0.65, 0.04);
    const jacket = standard(appearance.jacket, appearance.roughness, appearance.metalness);
    const pants = standard(appearance.pants, 0.75, 0.05);
    const shoes = standard(appearance.shoes, 0.5, 0.1);
    const accent = standard(appearance.accent, 0.35, 0.25);
    if (appearance.emissive !== undefined) {
      jacket.emissive.setHex(appearance.emissive);
      jacket.emissiveIntensity = 0.24;
    }
    const part = (name: string, geometry: THREE.BufferGeometry, material: THREE.Material, y: number, x = 0, z = 0): THREE.Mesh => {
      const mesh = new THREE.Mesh(geometry, material);
      mesh.name = name;
      mesh.position.set(x, y, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
      return mesh;
    };
    part('LeftShoe', new THREE.BoxGeometry(0.16, 0.11, 0.32), shoes, 0.06, -0.13, -0.05);
    part('RightShoe', new THREE.BoxGeometry(0.16, 0.11, 0.32), shoes, 0.06, 0.13, -0.05);
    part('LeftLeg', new THREE.CapsuleGeometry(0.09, 0.62, 6, 12), pants, 0.52, -0.13);
    part('RightLeg', new THREE.CapsuleGeometry(0.09, 0.62, 6, 12), pants, 0.52, 0.13);
    part('Torso', new THREE.CapsuleGeometry(0.22, 0.44, 8, 14), jacket, 1.22);
    part('ChestStripe', new THREE.BoxGeometry(0.34, 0.08, 0.04), accent, 1.28, 0, -0.21);
    part('LeftArm', new THREE.CapsuleGeometry(0.07, 0.46, 6, 10), jacket, 1.18, -0.32);
    part('RightArm', new THREE.CapsuleGeometry(0.07, 0.46, 6, 10), jacket, 1.18, 0.32);
    part('Neck', new THREE.CylinderGeometry(0.065, 0.07, 0.1, 12), skin, 1.58);
    part('Head', new THREE.SphereGeometry(0.16, 18, 18), skin, 1.75);
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 32),
      new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7, metalness: 0.2 }),
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.01;
    floor.receiveShadow = true;
    group.add(floor);
    return group;
  }

  private clearRoot(): void {
    this.customizer.clearAccessories(this.root);
    for (const child of [...this.root.children]) {
      this.root.remove(child);
      this.disposeObject(child);
    }
    this.character = null;
    this.mixer?.stopAllAction();
    this.mixer = null;
    this.idleAction = null;
    this.runAction = null;
  }

  private disposeObject(root: THREE.Object3D): void {
    root.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        if (Array.isArray(child.material)) {
          for (const material of child.material) material.dispose();
        } else {
          child.material.dispose();
        }
      }
    });
  }

  private animate = (): void => {
    if (this.disposed) return;
    this.phase += this.running ? 0.12 : 0.025;
    this.mixer?.update(this.clock.getDelta());
    this.root.rotation.y += (this.rotationTarget - this.root.rotation.y) * 0.08;
    if (!this.mixer && this.character) {
      this.character.position.y += (this.running ? Math.abs(Math.sin(this.phase * 2)) * 0.025 : Math.sin(this.phase) * 0.005);
    }
    this.renderer.render(this.scene, this.camera);
    this.animationFrame = requestAnimationFrame(this.animate);
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.animationFrame);
    this.clearRoot();
    this.customizer.dispose();
    this.renderer.dispose();
  }
}
