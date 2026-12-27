import type { GraphicsQuality } from './QualitySettings';

export interface GraphicsConfig {
  readonly quality: GraphicsQuality;
  readonly postProcessingEnabled: boolean;
}

export const DEFAULT_GRAPHICS_CONFIG: GraphicsConfig = {
  quality: 'ultra',
  postProcessingEnabled: true,
};
