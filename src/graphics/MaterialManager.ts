import * as THREE from 'three';
import type { TrackConfig } from '../world/TrackConfig';

const TEXTURE_SIZE = 256;

interface TextureSet {
  readonly color: THREE.DataTexture;
  readonly normal: THREE.DataTexture;
  readonly roughness: THREE.DataTexture;
}

export class MaterialManager {
  private readonly textures: THREE.DataTexture[] = [];
  private readonly sharedMaterials: THREE.Material[] = [];
  public readonly trunkGeometry = new THREE.CylinderGeometry(0.18, 0.28, 1, 7);
  public readonly pineGeometry = new THREE.ConeGeometry(1, 1.8, 7);
  public readonly canopyGeometry = new THREE.SphereGeometry(1, 12, 8);
  public readonly bushGeometry = new THREE.SphereGeometry(0.85, 10, 7);
  public readonly rockGeometry = new THREE.DodecahedronGeometry(0.65, 0);
  public readonly grassGeometry = new THREE.ConeGeometry(0.12, 0.65, 3);
  public readonly trunkMaterial: THREE.MeshStandardMaterial;
  public readonly pineMaterial: THREE.MeshStandardMaterial;
  public readonly canopyMaterial: THREE.MeshStandardMaterial;
  public readonly bushMaterial: THREE.MeshStandardMaterial;
  public readonly rockMaterial: THREE.MeshStandardMaterial;
  public readonly grassMaterial: THREE.MeshStandardMaterial;
  private asphaltTextures?: TextureSet;
  private groundTextures?: TextureSet;
  private disposed = false;

  constructor(private readonly config: TrackConfig) {
    this.trunkMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x604630,
      roughness: 0.96,
    }));
    this.pineMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x294b35,
      roughness: 0.88,
      flatShading: true,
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
      flatShading: true,
    }));
    this.grassMaterial = this.addMaterial(new THREE.MeshStandardMaterial({
      color: 0x526b3f,
      roughness: 1,
      side: THREE.DoubleSide,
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
          sampleNoise(detailNoise, 16, u, v) * 0.3 +
          sampleNoise(grainNoise, 64, u, v) * 0.15;
        heightData[index] = Math.round(noise * 255);
        const offset = index * 4;
        if (kind === 'asphalt') {
          const grain = Math.round(58 + noise * 32);
          const patch = (noise - 0.5) * 4;
          colorData[offset] = Math.max(0, grain + patch);
          colorData[offset + 1] = Math.max(0, grain + patch + 2);
          colorData[offset + 2] = Math.max(0, grain + patch + 5);
        } else {
          const variation = Math.round(18 + noise * 28);
          colorData[offset] = 34 + variation;
          colorData[offset + 1] = 58 + variation;
          colorData[offset + 2] = 27 + Math.round(variation * 0.6);
        }
        colorData[offset + 3] = 255;
      }
    }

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
    }
    color.repeat.set(
      kind === 'asphalt' ? this.config.roadWidth / 4 : this.config.groundWidth / 10,
      this.config.segmentLength / (kind === 'asphalt' ? 8 : 10),
    );
    normal.repeat.copy(color.repeat);
    roughness.repeat.copy(color.repeat);
    return { color, normal, roughness };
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
    return new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.color,
      normalMap: textures.normal,
      normalScale: new THREE.Vector2(0.22, 0.22),
      roughnessMap: textures.roughness,
      roughness: 0.92,
      metalness: 0.02,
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
    ]) {
      geometry.dispose();
    }
    this.sharedMaterials.length = 0;
    this.textures.length = 0;
  }
}
