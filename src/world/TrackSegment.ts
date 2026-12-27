import * as THREE from 'three';
import type { TrackConfig } from './TrackConfig';
import type { MaterialManager } from '../graphics/MaterialManager';
import { VegetationManager } from '../environment/VegetationManager';
import type { WorldConfig } from '../worlds/WorldConfig';

export class TrackSegment {
  private readonly group = new THREE.Group();
  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly startLine: THREE.Mesh;
  private roadMesh!: THREE.Mesh;
  private laneMaterial!: THREE.MeshStandardMaterial;
  private edgeMaterial!: THREE.MeshStandardMaterial;
  private curbMaterial!: THREE.MeshStandardMaterial;
  private pylonMaterial!: THREE.MeshStandardMaterial;
  private readonly vegetation: VegetationManager;
  private segmentIndex = 0;

  constructor(
    private readonly config: TrackConfig,
    segmentIndex: number,
    private readonly segmentLength: number,
    materials: MaterialManager,
  ) {
    this.group.name = 'TrackSegment';
    this.startLine = this.buildStartLine();
    this.buildGround(materials);
    this.buildRoad(materials);
    this.buildLaneMarkers();
    this.buildCurbs();
    this.buildLandmarks();
    this.vegetation = new VegetationManager(config, materials, segmentLength);
    this.group.add(this.vegetation.getObject3D());
    this.setIndex(segmentIndex);
  }

  private trackDisposable<T extends { dispose: () => void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  private getCenterZ(): number {
    return this.config.roadStartZ - this.segmentLength / 2 - this.segmentIndex * this.segmentLength;
  }

  private buildGround(materials: MaterialManager): void {
    const geometry = this.trackDisposable(new THREE.PlaneGeometry(
      this.config.groundWidth,
      this.segmentLength,
    ));
    const material = this.trackDisposable(materials.createGroundMaterial());
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'SegmentGround';
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = -0.02;
    mesh.receiveShadow = true;
    this.group.add(mesh);
  }

  private buildRoad(materials: MaterialManager): void {
    const geometry = this.trackDisposable(new THREE.BoxGeometry(
      this.config.roadWidth,
      0.1,
      this.segmentLength,
    ));
    const material = this.trackDisposable(materials.createRoadMaterial());
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'SegmentRoad';
    mesh.position.y = -0.05;
    mesh.receiveShadow = true;
    this.roadMesh = mesh;
    this.group.add(mesh);
  }

  private buildLaneMarkers(): void {
    const dashLength = 3;
    const dashGap = 3;
    const dashWidth = 0.14;
    const stride = dashLength + dashGap;
    const count = Math.floor(this.segmentLength / stride);
    const geometry = this.trackDisposable(new THREE.PlaneGeometry(dashWidth, dashLength));
    const material = this.trackDisposable(new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.55,
      metalness: 0.05,
    }));
    this.laneMaterial = material;

    const instances = new THREE.InstancedMesh(
      geometry,
      material,
      count * 2,
    );
    instances.name = 'SegmentLaneDividers';
    instances.receiveShadow = true;

    const matrix = new THREE.Matrix4();
    const quaternion = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(-Math.PI / 2, 0, 0),
    );
    const scale = new THREE.Vector3(1, 1, 1);
    const position = new THREE.Vector3();
    const offsets = [-this.config.laneWidth / 2, this.config.laneWidth / 2];
    let instanceIndex = 0;
    for (const x of offsets) {
      for (let i = 0; i < count; i++) {
        position.set(
          x,
          0.01,
          this.segmentLength / 2 - dashLength / 2 - i * stride,
        );
        matrix.compose(position, quaternion, scale);
        instances.setMatrixAt(instanceIndex++, matrix);
      }
    }
    instances.instanceMatrix.needsUpdate = true;
    this.group.add(instances);

    const edgeGeometry = this.trackDisposable(
      new THREE.PlaneGeometry(0.16, this.segmentLength),
    );
    const edgeMaterial = this.trackDisposable(new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      roughness: 0.45,
      metalness: 0.1,
    }));
    this.edgeMaterial = edgeMaterial;
    const edgeOffset = this.config.roadWidth / 2;
    for (const side of [-1, 1]) {
      const edge = new THREE.Mesh(edgeGeometry, edgeMaterial);
      edge.name = side < 0 ? 'LeftBoundary' : 'RightBoundary';
      edge.rotation.x = -Math.PI / 2;
      edge.position.set(side * edgeOffset, 0.012, 0);
      edge.receiveShadow = true;
      this.group.add(edge);
    }
  }

  private buildCurbs(): void {
    const geometry = this.trackDisposable(new THREE.BoxGeometry(
      this.config.curbWidth,
      this.config.curbHeight,
      this.segmentLength,
    ));
    const material = this.trackDisposable(new THREE.MeshStandardMaterial({
      color: 0x64748b,
      roughness: 0.72,
      metalness: 0.15,
    }));
    this.curbMaterial = material;
    const offsetX = this.config.roadWidth / 2 + this.config.curbWidth / 2;
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(geometry, material);
      curb.name = side < 0 ? 'LeftCurb' : 'RightCurb';
      curb.position.set(
        side * offsetX,
        this.config.curbHeight / 2 - 0.02,
        0,
      );
      curb.castShadow = true;
      curb.receiveShadow = true;
      this.group.add(curb);
    }
  }

  private buildStartLine(): THREE.Mesh {
    const geometry = this.trackDisposable(new THREE.PlaneGeometry(
      this.config.laneCount * this.config.laneWidth,
      0.45,
    ));
    const material = this.trackDisposable(new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.5,
      metalness: 0.05,
    }));
    const line = new THREE.Mesh(geometry, material);
    line.name = 'StartAnchorLine';
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.015, 0);
    line.receiveShadow = true;
    this.group.add(line);
    return line;
  }

  private buildLandmarks(): void {
    const count = Math.max(2, Math.floor(this.segmentLength / 18));
    const pylonGeometry = this.trackDisposable(new THREE.BoxGeometry(0.45, 3.2, 0.45));
    const pylonMaterial = this.trackDisposable(new THREE.MeshStandardMaterial({
      color: 0x334155,
      roughness: 0.55,
      metalness: 0.35,
    }));
    this.pylonMaterial = pylonMaterial;
    const pylons = new THREE.InstancedMesh(pylonGeometry, pylonMaterial, count * 2);
    pylons.name = 'SegmentPylons';
    pylons.castShadow = true;
    pylons.receiveShadow = true;

    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3(1, 1, 1);
    const quaternion = new THREE.Quaternion();
    const pylonX = this.config.roadWidth / 2 + this.config.curbWidth + 1.4;
    let index = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < count; i++) {
        const z = this.segmentLength / 2 - 8 - i * (this.segmentLength / count);
        position.set(side * pylonX, 1.6, z);
        matrix.compose(position, quaternion, scale);
        pylons.setMatrixAt(index++, matrix);
      }
    }
    pylons.instanceMatrix.needsUpdate = true;
    this.group.add(pylons);
  }

  public setIndex(index: number): void {
    this.segmentIndex = index;
    this.group.position.z = this.getCenterZ();
    this.group.name = `TrackSegment_${index}`;
    this.startLine.visible = index === 0;
    this.startLine.position.z = index === 0 ? -this.group.position.z : 0;

    const roadMaterial = this.roadMesh.material as THREE.MeshStandardMaterial;
    roadMaterial.color.setHex(0xffffff);
    this.vegetation.setSegmentIndex(index);
  }

  public update(deltaTime: number, active: boolean): void {
    this.vegetation.update(deltaTime, active);
  }

  public setVegetationDensity(density: number): void {
    this.vegetation.setDensity(density);
  }

  public setWorldConfig(worldConfig: WorldConfig): void {
    this.vegetation.setWorldConfig(worldConfig);
    const roadMaterial = this.roadMesh.material as THREE.MeshStandardMaterial;
    roadMaterial.color.setHex(0xffffff);
    const cyber = worldConfig.id === 'cyber';
    const laneColor = cyber ? 0x54ddff :
      worldConfig.id === 'desert' ? 0xe4cb92 :
        worldConfig.id === 'frozen' ? 0xe9f5ff : 0xe2e4d8;
    this.laneMaterial.color.setHex(laneColor);
    this.laneMaterial.emissive.setHex(cyber ? 0x007ba3 : 0x000000);
    this.laneMaterial.emissiveIntensity = cyber ? 0.6 : 0;
    this.edgeMaterial.color.setHex(cyber ? 0x00dfff : laneColor);
    this.edgeMaterial.emissive.setHex(cyber ? 0x007fa8 : 0x000000);
    this.edgeMaterial.emissiveIntensity = cyber ? 1.2 : 0;
    this.curbMaterial.color.setHex(
      worldConfig.id === 'cyber' ? 0x3b4a5f :
        worldConfig.id === 'desert' ? 0xb39362 :
          worldConfig.id === 'frozen' ? 0xa9bfcc : 0x64756a,
    );
    this.pylonMaterial.color.setHex(cyber ? 0x3b4e66 : 0x334155);
  }

  public getIndex(): number {
    return this.segmentIndex;
  }

  public getObject3D(): THREE.Group {
    return this.group;
  }

  public dispose(): void {
    this.vegetation.dispose();
    for (const resource of this.disposables) {
      resource.dispose();
    }
    this.disposables.length = 0;
    this.group.clear();
  }
}
