import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export class PostProcessing {
  private composer?: EffectComposer;
  private enabled: boolean;

  constructor(
    private readonly renderer: THREE.WebGLRenderer,
    enabled: boolean,
  ) {
    this.enabled = enabled;
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  public render(scene: THREE.Scene, camera: THREE.Camera): void {
    if (!this.enabled) {
      this.renderer.render(scene, camera);
      return;
    }
    if (!this.composer) {
      this.composer = new EffectComposer(this.renderer);
      this.composer.addPass(new RenderPass(scene, camera));
      this.composer.addPass(new UnrealBloomPass(
        new THREE.Vector2(1, 1),
        0.22,
        0.35,
        0.88,
      ));
      this.composer.setPixelRatio(this.renderer.getPixelRatio());
      this.composer.setSize(
        this.renderer.domElement.clientWidth,
        this.renderer.domElement.clientHeight,
      );
    } else {
      const renderPass = this.composer.passes[0] as RenderPass;
      renderPass.scene = scene;
      renderPass.camera = camera;
    }
    this.composer.render();
  }

  public resize(width: number, height: number): void {
    this.composer?.setSize(Math.max(1, width), Math.max(1, height));
  }

  public setPixelRatio(pixelRatio: number): void {
    this.composer?.setPixelRatio(pixelRatio);
  }

  public dispose(): void {
    this.composer?.dispose();
    this.composer = undefined;
  }
}
