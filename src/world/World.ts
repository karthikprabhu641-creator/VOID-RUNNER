import * as THREE from 'three';
import type { TrackConfig } from '../config/GameConfig';

/**
 * Repeating stride in meters across dash markers (6m), pylons (18m), and outer blocks (24m).
 * lcm(6, 18, 24) = 72 ensures seamless placeholder track continuity during forward movement.
 */
const TRACK_REPEAT_STRIDE = 72;

/**
 * Builds the placeholder 3D test environment:
 * ground plane, 3-lane running track with crisp lane markers and curbs,
 * and surrounding geometric landmarks for depth perception and shadow grounding.
 */
export class World {
  private readonly group = new THREE.Group();
  private readonly scrollingTrackGroup = new THREE.Group();
  private readonly config: TrackConfig;
  private readonly lanePositions: readonly number[];
  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(config: TrackConfig) {
    this.config = config;
    this.group.name = 'InitialWorld';
    this.scrollingTrackGroup.name = 'ScrollingTrackPlaceholder';
    this.group.add(this.scrollingTrackGroup);

    this.lanePositions = [-config.laneWidth, 0, config.laneWidth];

    this.buildGround();
    this.buildRoad();
    this.buildLaneMarkers();
    this.buildCurbs();
    this.buildStartLine();
    this.buildDepthLandmarks();
  }

  private trackDisposable<T extends { dispose: () => void }>(resource: T): T {
    this.disposables.push(resource);
    return resource;
  }

  private getRoadCenterZ(): number {
    return this.config.roadStartZ - this.config.roadLength / 2;
  }

  private buildGround(): void {
    const geometry = this.trackDisposable(
      new THREE.PlaneGeometry(this.config.groundWidth, this.config.groundLength),
    );
    const material = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x4b5c4a,
        roughness: 0.95,
        metalness: 0.0,
      }),
    );

    const ground = new THREE.Mesh(geometry, material);
    ground.name = 'GroundPlane';
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.02, this.getRoadCenterZ());
    ground.receiveShadow = true;

    this.scrollingTrackGroup.add(ground);
  }

  private buildRoad(): void {
    const roadThickness = 0.1;
    const geometry = this.trackDisposable(
      new THREE.BoxGeometry(this.config.roadWidth, roadThickness, this.config.roadLength),
    );
    const material = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x262d38,
        roughness: 0.85,
        metalness: 0.08,
      }),
    );

    const road = new THREE.Mesh(geometry, material);
    road.name = 'ThreeLaneRoad';
    road.position.set(0, -roadThickness / 2, this.getRoadCenterZ());
    road.receiveShadow = true;

    this.scrollingTrackGroup.add(road);
  }

  private buildLaneMarkers(): void {
    const dashLength = 3.0;
    const dashGap = 3.0;
    const dashWidth = 0.14;
    const stride = dashLength + dashGap;
    const dashCountPerDivider = Math.floor(this.config.roadLength / stride);

    const dashGeometry = this.trackDisposable(new THREE.PlaneGeometry(dashWidth, dashLength));
    const dashMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        roughness: 0.55,
        metalness: 0.05,
      }),
    );

    const dividerOffsetsX = [-this.config.laneWidth / 2, this.config.laneWidth / 2];
    const totalDashes = dashCountPerDivider * dividerOffsetsX.length;
    const dashInstances = new THREE.InstancedMesh(dashGeometry, dashMaterial, totalDashes);
    dashInstances.name = 'LaneDividers';
    dashInstances.receiveShadow = true;

    const matrix = new THREE.Matrix4();
    const rotation = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3(1, 1, 1);

    let instanceIndex = 0;
    const firstDashZ = this.config.roadStartZ - dashLength / 2 - 1;

    for (const offsetX of dividerOffsetsX) {
      for (let i = 0; i < dashCountPerDivider; i++) {
        position.set(offsetX, 0.01, firstDashZ - i * stride);
        matrix.compose(position, rotation, scale);
        dashInstances.setMatrixAt(instanceIndex++, matrix);
      }
    }

    dashInstances.instanceMatrix.needsUpdate = true;
    this.scrollingTrackGroup.add(dashInstances);

    // Continuous outer lane boundary lines for crisp 3-lane definition
    const edgeLineWidth = 0.16;
    const edgeGeometry = this.trackDisposable(
      new THREE.PlaneGeometry(edgeLineWidth, this.config.roadLength),
    );
    const edgeMaterial = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        roughness: 0.45,
        metalness: 0.1,
      }),
    );

    const edgeOffsetX = (this.config.laneCount * this.config.laneWidth) / 2;
    for (const side of [-1, 1]) {
      const edgeLine = new THREE.Mesh(edgeGeometry, edgeMaterial);
      edgeLine.rotation.x = -Math.PI / 2;
      edgeLine.position.set(side * edgeOffsetX, 0.012, this.getRoadCenterZ());
      edgeLine.receiveShadow = true;
      this.scrollingTrackGroup.add(edgeLine);
    }
  }

  private buildCurbs(): void {
    const geometry = this.trackDisposable(
      new THREE.BoxGeometry(
        this.config.curbWidth,
        this.config.curbHeight,
        this.config.roadLength,
      ),
    );
    const material = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.72,
        metalness: 0.15,
      }),
    );

    const curbOffsetX = this.config.roadWidth / 2 + this.config.curbWidth / 2;
    for (const side of [-1, 1]) {
      const curb = new THREE.Mesh(geometry, material);
      curb.name = side < 0 ? 'LeftCurb' : 'RightCurb';
      curb.position.set(
        side * curbOffsetX,
        this.config.curbHeight / 2 - 0.02,
        this.getRoadCenterZ(),
      );
      curb.castShadow = true;
      curb.receiveShadow = true;
      this.scrollingTrackGroup.add(curb);
    }
  }

  private buildStartLine(): void {
    const geometry = this.trackDisposable(
      new THREE.PlaneGeometry(this.config.laneCount * this.config.laneWidth, 0.45),
    );
    const material = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.5,
        metalness: 0.05,
      }),
    );

    const startLine = new THREE.Mesh(geometry, material);
    startLine.name = 'StartAnchorLine';
    startLine.rotation.x = -Math.PI / 2;
    startLine.position.set(0, 0.015, 0);
    startLine.receiveShadow = true;

    // Keep the origin start line fixed at world z = 0.
    this.group.add(startLine);
  }

  private buildDepthLandmarks(): void {
    // Rhythmic roadside pylons for forward perspective and speed-scale cues
    const pylonSpacing = 18;
    const pylonCountPerSide = Math.floor((this.config.roadLength - 12) / pylonSpacing);
    const pylonHeight = 3.2;

    const pylonGeo = this.trackDisposable(new THREE.BoxGeometry(0.45, pylonHeight, 0.45));
    const pylonMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.55,
        metalness: 0.35,
      }),
    );

    const pylons = new THREE.InstancedMesh(pylonGeo, pylonMat, pylonCountPerSide * 2);
    pylons.name = 'RoadsidePylons';
    pylons.castShadow = true;
    pylons.receiveShadow = true;

    const capGeo = this.trackDisposable(new THREE.BoxGeometry(0.55, 0.25, 0.55));
    const capMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.35,
        roughness: 0.35,
        metalness: 0.2,
      }),
    );

    const pylonCaps = new THREE.InstancedMesh(capGeo, capMat, pylonCountPerSide * 2);
    pylonCaps.name = 'RoadsidePylonCaps';

    const matrix = new THREE.Matrix4();
    const identityQuat = new THREE.Quaternion();
    const position = new THREE.Vector3();
    const scale = new THREE.Vector3(1, 1, 1);

    const pylonX = this.config.roadWidth / 2 + this.config.curbWidth + 1.4;
    let index = 0;

    for (const side of [-1, 1]) {
      for (let i = 0; i < pylonCountPerSide; i++) {
        const z = this.config.roadStartZ - 8 - i * pylonSpacing;

        position.set(side * pylonX, pylonHeight / 2, z);
        matrix.compose(position, identityQuat, scale);
        pylons.setMatrixAt(index, matrix);

        position.set(side * pylonX, pylonHeight + 0.12, z);
        matrix.compose(position, identityQuat, scale);
        pylonCaps.setMatrixAt(index, matrix);

        index++;
      }
    }

    pylons.instanceMatrix.needsUpdate = true;
    pylonCaps.instanceMatrix.needsUpdate = true;
    this.scrollingTrackGroup.add(pylons);
    this.scrollingTrackGroup.add(pylonCaps);

    // Outer environmental blocks periodic every 3 * 24m = 72m for seamless scrolling
    const blockSpacing = 24;
    const blockCountPerSide = Math.floor((this.config.roadLength - 16) / blockSpacing);

    const blockGeo = this.trackDisposable(new THREE.BoxGeometry(1, 1, 1));
    const blockMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: 0x64748b,
        roughness: 0.85,
        metalness: 0.08,
      }),
    );

    const blocks = new THREE.InstancedMesh(blockGeo, blockMat, blockCountPerSide * 2);
    blocks.name = 'DepthBlocks';
    blocks.castShadow = true;
    blocks.receiveShadow = true;

    let blockIndex = 0;
    for (const side of [-1, 1]) {
      for (let i = 0; i < blockCountPerSide; i++) {
        const pattern = i % 3;
        const z = this.config.roadStartZ - 12 - i * blockSpacing;
        const height = 5 + ((pattern * 7 + (side > 0 ? 3 : 0)) % 9);
        const width = 3 + ((pattern * 3) % 4);
        const depth = 3 + ((pattern * 5) % 4);
        const offsetX = side * (13.5 + ((pattern * 4 + (side > 0 ? 2 : 0)) % 8));

        position.set(offsetX, height / 2 - 0.02, z);
        scale.set(width, height, depth);
        matrix.compose(position, identityQuat, scale);
        blocks.setMatrixAt(blockIndex++, matrix);
      }
    }

    blocks.instanceMatrix.needsUpdate = true;
    this.scrollingTrackGroup.add(blocks);
  }

  /**
   * Keeps the placeholder track centered around the player along -Z in exact stride multiples.
   */
  public followPlayerZ(playerZ: number): void {
    const stepZ = -Math.floor(-playerZ / TRACK_REPEAT_STRIDE) * TRACK_REPEAT_STRIDE;
    this.scrollingTrackGroup.position.z = stepZ;
  }

  public update(_deltaTime: number): void {
    // Reserved for future environment animations and track segment updates.
  }

  public getLanePositions(): readonly number[] {
    return this.lanePositions;
  }

  public getObject3D(): THREE.Group {
    return this.group;
  }

  public dispose(): void {
    for (const resource of this.disposables) {
      resource.dispose();
    }
    this.disposables.length = 0;
    this.scrollingTrackGroup.clear();
    this.group.clear();
  }
}
