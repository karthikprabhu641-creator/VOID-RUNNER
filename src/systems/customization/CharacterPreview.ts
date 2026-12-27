import * as THREE from 'three';
import type { CharacterSkinDefinition } from './CharacterAppearance';
import type { AccessoryDefinition } from './accessories/AccessoryRegistry';
import { CharacterCustomizer } from './CharacterCustomizer';

export class CharacterPreview {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly root = new THREE.Group();
  private readonly customizer = new CharacterCustomizer();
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
    this.clearRoot();
    const character = this.createCharacter(skin.appearance);
    this.root.add(character);
    this.customizer.applySkin(character, skin);
  }

  public setAccessories(accessories: readonly AccessoryDefinition[]): void {
    this.customizer.applyAccessories(this.root, accessories);
  }

  public setRunning(running: boolean): void {
    this.running = running;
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
  }

  private disposeObject(root: THREE.Object3D): void {
    root.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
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
    this.root.rotation.y += (this.rotationTarget - this.root.rotation.y) * 0.08;
    const body = this.root.children[0];
    if (body) {
      body.position.y = this.running ? Math.abs(Math.sin(this.phase * 2)) * 0.04 : Math.sin(this.phase) * 0.008;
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
