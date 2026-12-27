import * as THREE from 'three';
import type { TrackConfig } from '../world/TrackConfig';
import type { WorldConfig } from '../worlds/WorldConfig';
import { getWorldConfig } from '../worlds/WorldRegistry';

const TEXTURE_SIZE = 1024;

interface TextureSet {
  readonly color: THREE.DataTexture;
  readonly normal: THREE.DataTexture;
  readonly roughness: THREE.DataTexture;
  readonly noise: Uint8Array;
}

export class MaterialManager {
  private readonly textures: THREE.DataTexture[] = [];
  private readonly sharedMaterials: THREE.Material[] = [];
  public readonly trunkGeometry = new THREE.CylinderGeometry(0.18, 0.28, 1, 12);
  public readonly pineGeometry = new THREE.ConeGeometry(1, 1.8, 12);
  public readonly canopyGeometry = new THREE.SphereGeometry(1, 20, 14);
  public readonly bushGeometry = new THREE.SphereGeometry(0.85, 16, 12);
  public readonly rockGeometry = new THREE.DodecahedronGeometry(0.65, 1);
  public readonly grassGeometry = new THREE.ConeGeometry(0.12, 0.65, 3);
  public readonly buildingGeometry = new THREE.BoxGeometry(1, 1, 1);
  public readonly neonGeometry = new THREE.BoxGeometry(1, 1, 1);
  public readonly cactusGeometry = new THREE.CylinderGeometry(0.18, 0.25, 1, 7);
  public readonly mountainGeometry = new THREE.ConeGeometry(1, 1, 6);
  public readonly trunkMaterial: THREE.MeshStandardMaterial;
  public readonly pineMaterial: THREE.MeshStandardMaterial;
  public readonly canopyMaterial: THREE.MeshStandardMaterial;
  public readonly bushMaterial: THREE.MeshStandardMaterial;
  public readonly rockMaterial: THREE.MeshStandardMaterial;
  public readonly grassMaterial: THREE.MeshStandardMaterial;
  public readonly buildingMaterial: THREE.MeshStandardMaterial;
  public readonly neonMaterial: THREE.MeshStandardMaterial;
  public readonly cactusMaterial: THREE.MeshStandardMaterial;
  public readonly mountainMaterial: THREE.MeshStandardMaterial;
  private asphaltTextures?: TextureSet;
  private groundTextures?: TextureSet;
  private disposed = false;

  private worldConfig: WorldConfig;

  constructor(
    private readonly config: TrackConfig,
    worldConfig: WorldConfig = getWorldConfig('jungle'),
  ) {
    this.worldConfig = worldConfig;
    this.trunkMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x604630,
      roughness: 0.96,
    }));
    this.pineMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x294b35,
      roughness: 0.88,
      flatShading: false,
    }));
    this.canopyMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x456b42,
      roughness: 0.9,
    }));
    this.bushMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x466b43,
      roughness: 0.92,
    }));
    this.rockMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x716e65,
      roughness: 0.94,
      flatShading: false,
    }));
    this.grassMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x526b3f,
      roughness: 1,
      side: THREE.DoubleSide,
    }));
    this.buildingMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x243347,
      roughness: 0.38,
      metalness: 0.62,
    }));
    this.neonMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x00c9ff,
      emissive: 0x007ba3,
      emissiveIntensity: 1.25,
      roughness: 0.35,
      metalness: 0.25,
    }));
    this.cactusMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x557344,
      roughness: 0.95,
    }));
    this.mountainMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x9b8060,
      roughness: 1,
      flatShading: true,
    }));
  }

  private addMaterial<T extends THREE.Material>(material: T): T {
    this.sharedMaterials.push(material);
    return material;
  }

  private createTexture(kind: 'asphalt' | 'ground'): TextureSet {
    const colorData = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);
    const heightData = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE);
    let seed = kind === 'asphalt' ? 48271 : 69621;
    const random = (): number => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 0x100000000;
    };
    const createNoiseGrid = (size: number): Float32Array => {
      const grid = new Float32Array(size * size);
      for (let i = 0; i < grid.length; i++) {
        grid[i] = random();
      }
      return grid;
    };
    const broadNoise = createNoiseGrid(4);
    const detailNoise = createNoiseGrid(16);
    const grainNoise = createNoiseGrid(64);
    const microNoise = createNoiseGrid(256);
    const sampleNoise = (grid: Float32Array, size: number, u: number, v: number): number => {
      const x = u * size;
      const y = v * size;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const fx = x - x0;
      const fy = y - y0;
      const smoothX = fx * fx * (3 - 2 * fx);
      const smoothY = fy * fy * (3 - 2 * fy);
      const x1 = (x0 + 1) % size;
      const y1 = (y0 + 1) % size;
      const a = THREE.MathUtils.lerp(grid[(y0 % size) * size + (x0 % size)], grid[(y0 % size) * size + x1], smoothX);
      const b = THREE.MathUtils.lerp(grid[y1 * size + (x0 % size)], grid[y1 * size + x1], smoothX);
      return THREE.MathUtils.lerp(a, b, smoothY);
    };

    for (let y = 0; y < TEXTURE_SIZE; y++) {
      for (let x = 0; x < TEXTURE_SIZE; x++) {
        const index = y * TEXTURE_SIZE + x;
        const u = x / TEXTURE_SIZE;
        const v = y / TEXTURE_SIZE;
        const noise = sampleNoise(broadNoise, 4, u, v) * 0.55 +
          sampleNoise(detailNoise, 16, u, v) * 0.25 +
          sampleNoise(grainNoise, 64, u, v) * 0.14 +
          sampleNoise(microNoise, 256, u, v) * 0.06;
        heightData[index] = Math.round(noise * 255);
        const offset = index * 4;
        colorData[offset + 3] = 255;
      }
    }

    const textures = this.makeTextureSet(colorData, heightData, kind);
    this.writeThemeColor(textures, kind);
    return textures;
  }

  private makeTextureSet(
    colorData: Uint8Array,
    heightData: Uint8Array,
    kind: 'asphalt' | 'ground',
  ): TextureSet {
    const normalData = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);
    const roughnessData = new Uint8Array(TEXTURE_SIZE * TEXTURE_SIZE * 4);
    for (let y = 0; y < TEXTURE_SIZE; y++) {
      for (let x = 0; x < TEXTURE_SIZE; x++) {
        const index = y * TEXTURE_SIZE + x;
        const left = heightData[y * TEXTURE_SIZE + ((x + TEXTURE_SIZE - 1) % TEXTURE_SIZE)];
        const right = heightData[y * TEXTURE_SIZE + ((x + 1) % TEXTURE_SIZE)];
        const up = heightData[((y + TEXTURE_SIZE - 1) % TEXTURE_SIZE) * TEXTURE_SIZE + x];
        const down = heightData[((y + 1) % TEXTURE_SIZE) * TEXTURE_SIZE + x];
        const dx = (left - right) / 255;
        const dy = (up - down) / 255;
        const length = Math.sqrt(dx * dx + dy * dy + 1);
        const offset = index * 4;
        normalData[offset] = Math.round((dx / length * 0.6 + 0.5) * 255);
        normalData[offset + 1] = Math.round((dy / length * 0.6 + 0.5) * 255);
        normalData[offset + 2] = Math.round((1 / length * 0.6 + 0.4) * 255);
        normalData[offset + 3] = 255;
        const rough = kind === 'asphalt' ? 200 + (heightData[index] % 56) : 210;
        roughnessData[offset] = rough;
        roughnessData[offset + 1] = rough;
        roughnessData[offset + 2] = rough;
        roughnessData[offset + 3] = 255;
      }
    }

    const color = this.makeDataTexture(colorData, THREE.SRGBColorSpace);
    const normal = this.makeDataTexture(normalData, THREE.NoColorSpace);
    const roughness = this.makeDataTexture(roughnessData, THREE.NoColorSpace);
    for (const texture of [color, normal, roughness]) {
      texture.wrapS = THREE.RepeatWrapping;
      texture.wrapT = THREE.RepeatWrapping;
      texture.generateMipmaps = true;
      texture.minFilter = THREE.LinearMipmapLinearFilter;
      texture.magFilter = THREE.LinearFilter;
      texture.anisotropy = 8;
    }
    color.repeat.set(
      kind === 'asphalt' ? this.config.roadWidth / 4 : this.config.groundWidth / 10,
      this.config.segmentLength / (kind === 'asphalt' ? 8 : 10),
    );
    normal.repeat.copy(color.repeat);
    roughness.repeat.copy(color.repeat);
    return { color, normal, roughness, noise: heightData };
  }

  private writeThemeColor(textures: TextureSet, kind: 'asphalt' | 'ground'): void {
    const baseColor = kind === 'asphalt'
      ? this.worldConfig.roadColor
      : this.worldConfig.terrainColor;
    const channels = [
      (baseColor >> 16) & 0xff,
      (baseColor >> 8) & 0xff,
      baseColor & 0xff,
    ];
    const data = textures.color.image.data as Uint8Array;
    for (let i = 0; i < textures.noise.length; i++) {
      const variation = 0.82 + textures.noise[i] / 255 * 0.3;
      const offset = i * 4;
      data[offset] = Math.min(255, Math.round(channels[0] * variation));
      data[offset + 1] = Math.min(255, Math.round(channels[1] * variation));
      data[offset + 2] = Math.min(255, Math.round(channels[2] * variation));
      data[offset + 3] = 255;
    }
    textures.color.needsUpdate = true;
  }

  public setWorldConfig(worldConfig: WorldConfig): void {
    this.worldConfig = worldConfig;
    if (this.asphaltTextures) {
      this.writeThemeColor(this.asphaltTextures, 'asphalt');
    }
    if (this.groundTextures) {
      this.writeThemeColor(this.groundTextures, 'ground');
    }
    this.pineMaterial.color.setHex(worldConfig.vegetationTheme === 'frozen' ? 0x304659 : 0x294b35);
    this.canopyMaterial.color.setHex(worldConfig.vegetationTheme === 'frozen' ? 0xdcebf2 : 0x456b42);
    this.bushMaterial.color.setHex(
      worldConfig.vegetationTheme === 'desert' ? 0x9b7e4e :
        worldConfig.vegetationTheme === 'frozen' ? 0xc3d5df :
          worldConfig.vegetationTheme === 'cyber' ? 0x284158 : 0x466b43,
    );
    this.grassMaterial.color.setHex(
      worldConfig.vegetationTheme === 'desert' ? 0x9f824f :
        worldConfig.vegetationTheme === 'frozen' ? 0xd3e2e9 :
          worldConfig.vegetationTheme === 'cyber' ? 0x354b61 : 0x526b3f,
    );
    this.rockMaterial.color.setHex(
      worldConfig.vegetationTheme === 'desert' ? 0x997348 :
        worldConfig.vegetationTheme === 'frozen' ? 0xb9cbd5 :
          worldConfig.vegetationTheme === 'cyber' ? 0x59687b : 0x716e65,
    );
    this.trunkMaterial.color.setHex(
      worldConfig.vegetationTheme === 'desert' ? 0x80603d :
        worldConfig.vegetationTheme === 'frozen' ? 0x4b5760 :
          worldConfig.vegetationTheme === 'cyber' ? 0x34465b : 0x604630,
    );
    this.buildingMaterial.color.setHex(
      worldConfig.vegetationTheme === 'cyber' ? 0x1d2b45 : 0x39424b,
    );
    this.neonMaterial.color.setHex(
      worldConfig.vegetationTheme === 'cyber' ? 0x00dfff : 0xffffff,
    );
    this.neonMaterial.emissive.setHex(
      worldConfig.vegetationTheme === 'cyber' ? 0x007fa8 : 0x000000,
    );
    this.cactusMaterial.color.setHex(
      worldConfig.vegetationTheme === 'desert' ? 0x667344 : 0x527242,
    );
    this.mountainMaterial.color.setHex(
      worldConfig.vegetationTheme === 'desert' ? 0xa98655 :
        worldConfig.vegetationTheme === 'frozen' ? 0xc8d8e0 : 0x65745e,
    );
  }

  private makeDataTexture(data: Uint8Array, colorSpace: THREE.ColorSpace): THREE.DataTexture {
    const texture = new THREE.DataTexture(data, TEXTURE_SIZE, TEXTURE_SIZE, THREE.RGBAFormat);
    texture.colorSpace = colorSpace;
    texture.needsUpdate = true;
    this.textures.push(texture);
    return texture;
  }

  public createRoadMaterial(): THREE.MeshStandardMaterial {
    this.asphaltTextures ??= this.createTexture('asphalt');
    const textures = this.asphaltTextures;
    return new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.color,
      normalMap: textures.normal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: textures.roughness,
      roughness: 0.92,
      metalness: 0.02,
      clearcoat: 0.12,
      clearcoatRoughness: 0.82,
      envMapIntensity: 0.8,
    });
  }

  public createGroundMaterial(): THREE.MeshStandardMaterial {
    this.groundTextures ??= this.createTexture('ground');
    const textures = this.groundTextures;
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.color,
      normalMap: textures.normal,
      normalScale: new THREE.Vector2(0.32, 0.32),
      roughnessMap: textures.roughness,
      roughness: 0.98,
      metalness: 0,
    });
  }

  public dispose(): void {
    if (this.disposed) {
      return;
    }
    this.disposed = true;
    for (const material of this.sharedMaterials) {
      material.dispose();
    }
    for (const texture of this.textures) {
      texture.dispose();
    }
    for (const geometry of [
      this.trunkGeometry,
      this.pineGeometry,
      this.canopyGeometry,
      this.bushGeometry,
      this.rockGeometry,
      this.grassGeometry,
      this.buildingGeometry,
      this.neonGeometry,
      this.cactusGeometry,
      this.mountainGeometry,
    ]) {
      geometry.dispose();
    }
    this.sharedMaterials.length = 0;
    this.textures.length = 0;
  }
}
