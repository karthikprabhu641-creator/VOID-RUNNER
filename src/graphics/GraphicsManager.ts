import type { EnvironmentManager } from '../environment/EnvironmentManager';
import type { Lighting } from '../world/Lighting';
import type { Renderer } from '../core/Renderer';
import type { GraphicsQuality } from './QualitySettings';
import { QUALITY_PROFILES } from './QualitySettings';
import type { GraphicsConfig } from './GraphicsConfig';
import { PostProcessing } from './PostProcessing';
import type { World } from '../world/World';

export class GraphicsManager {
  private quality: GraphicsQuality = 'ultra';

  constructor(
    private readonly renderer: Renderer,
    private readonly lighting: Lighting,
    private readonly environment: EnvironmentManager,
    private readonly postProcessing: PostProcessing,
    private readonly config: GraphicsConfig,
    private readonly world: World,
  ) {}

  public setQuality(quality: GraphicsQuality): void {
    const profile = QUALITY_PROFILES[quality];
    this.quality = quality;
    this.renderer.setQuality(profile.maxPixelRatio, profile.shadowsEnabled);
    this.lighting.setQuality(
      Math.min(profile.shadowMapSize, this.renderer.getMaxTextureSize()),
      profile.shadowsEnabled,
    );
    this.environment.setParticleCount(profile.particleCount);
    this.world.setVegetationDensity(profile.vegetationDensity);
    this.postProcessing.setPixelRatio(this.renderer.getWebGLRenderer().getPixelRatio());
    this.postProcessing.setEnabled(
      this.config.postProcessingEnabled && (quality === 'high' || quality === 'ultra'),
    );
  }

  public getQuality(): GraphicsQuality {
    return this.quality;
  }

  public setPostProcessingEnabled(enabled: boolean): void {
    this.postProcessing.setEnabled(enabled && (this.quality === 'high' || this.quality === 'ultra'));
  }
}
