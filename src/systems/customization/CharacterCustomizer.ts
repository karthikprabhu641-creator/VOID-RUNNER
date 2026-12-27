import * as THREE from 'three';
import type { CharacterSkinDefinition } from './CharacterAppearance';
import type { AccessoryDefinition } from './accessories/AccessoryRegistry';

export class CharacterCustomizer {
  private readonly accessoryGroups = new Map<string, THREE.Group>();

  public applySkin(root: THREE.Object3D, skin: CharacterSkinDefinition): void {
    root.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const name = child.name.toLowerCase();
      const materials = Array.isArray(child.material) ? child.material : [child.material];
      for (const material of materials) {
        if (!(material instanceof THREE.MeshStandardMaterial)) continue;
        if (/shoe|foot/.test(name)) material.color.setHex(skin.appearance.shoes);
        else if (/leg|pant/.test(name)) material.color.setHex(skin.appearance.pants);
        else if (/head|neck|skin/.test(name)) material.color.setHex(skin.appearance.skin);
        else if (/stripe|accent|chest/.test(name)) material.color.setHex(skin.appearance.accent);
        else material.color.setHex(skin.appearance.jacket);
        material.metalness = skin.appearance.metalness;
        material.roughness = skin.appearance.roughness;
        if (skin.appearance.emissive !== undefined) {
          material.emissive.setHex(skin.appearance.emissive);
          material.emissiveIntensity = 0.28;
        } else {
          material.emissive.setHex(0x000000);
          material.emissiveIntensity = 0;
        }
        material.needsUpdate = true;
      }
    });
  }

  public clearAccessories(root: THREE.Object3D): void {
    for (const group of this.accessoryGroups.values()) {
      if (group.parent) {
        group.parent.remove(group);
      } else {
        root.remove(group);
      }
      this.disposeObject(group);
    }
    this.accessoryGroups.clear();
  }

  public applyAccessories(root: THREE.Object3D, accessories: readonly AccessoryDefinition[]): void {
    this.clearAccessories(root);
    for (const accessory of accessories) {
      const group = this.createAccessory(accessory);
      this.attachToSlot(root, group, accessory);
      root.add(group);
      this.accessoryGroups.set(accessory.id, group);
    }
  }

  private attachToSlot(root: THREE.Object3D, group: THREE.Group, accessory: AccessoryDefinition): void {
    const names = accessory.slot === 'head' ? ['head', 'neck'] :
      accessory.slot === 'glasses' ? ['head', 'neck'] :
      accessory.slot === 'back' ? ['spine', 'chest'] :
      accessory.slot === 'clothing' ? ['spine', 'chest', 'torso'] :
      accessory.slot === 'gloves' ? ['hand', 'arm'] :
      ['foot', 'shoe', 'leg'];
    let bone: THREE.Object3D | undefined;
    root.traverse((child) => {
      if (bone) return;
      const lower = child.name.toLowerCase();
      if (names.some((name) => lower.includes(name))) bone = child;
    });
    if (bone) {
      bone.add(group);
    } else {
      const fallback = this.getFallbackPosition(accessory.slot);
      group.position.set(fallback[0], fallback[1], fallback[2]);
    }
  }

  private getFallbackPosition(slot: AccessoryDefinition['slot']): readonly [number, number, number] {
    switch (slot) {
      case 'head': return [0, 1.72, -0.02];
      case 'glasses': return [0, 1.72, -0.14];
      case 'back': return [0, 1.22, 0.18];
      case 'clothing': return [0, 1.22, -0.21];
      case 'gloves': return [0.31, 1.12, -0.02];
      case 'feet': return [0, 0.06, -0.04];
    }
  }

  private createAccessory(accessory: AccessoryDefinition): THREE.Group {
    const group = new THREE.Group();
    group.name = `Cosmetic_${accessory.id}`;
    const material = new THREE.MeshStandardMaterial({
      color: accessory.color,
      emissive: accessory.rarity === 'Legendary' || accessory.rarity === 'Epic' ? accessory.accent : 0x000000,
      emissiveIntensity: accessory.rarity === 'Legendary' ? 0.35 : 0.12,
      metalness: 0.35,
      roughness: 0.42,
    });
    const accent = new THREE.MeshStandardMaterial({
      color: accessory.accent,
      emissive: accessory.accent,
      emissiveIntensity: 0.18,
      metalness: 0.45,
      roughness: 0.32,
    });
    let geometry: THREE.BufferGeometry;
    if (accessory.slot === 'head') geometry = new THREE.SphereGeometry(0.16, 16, 10);
    else if (accessory.slot === 'glasses') geometry = new THREE.BoxGeometry(0.22, 0.055, 0.035);
    else if (accessory.slot === 'back') geometry = new THREE.BoxGeometry(0.28, 0.38, 0.15);
    else if (accessory.slot === 'feet') geometry = new THREE.BoxGeometry(0.16, 0.12, 0.28);
    else geometry = new THREE.BoxGeometry(0.22, 0.12, 0.08);
    const mesh = new THREE.Mesh(geometry, accessory.slot === 'glasses' ? accent : material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    if (accessory.slot === 'head') {
      const brim = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.025, 0.09), accent);
      brim.position.set(0, -0.03, -0.13);
      group.add(brim);
    }
    if (accessory.slot === 'back') {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.16), accent);
      panel.position.z = 0.12;
      group.add(panel);
    }
    return group;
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

  public dispose(): void {
    this.accessoryGroups.clear();
  }
}
