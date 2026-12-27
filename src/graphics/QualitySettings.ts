export type GraphicsQuality = 'low' | 'medium' | 'high' | 'ultra';

export interface QualityProfile {
  readonly maxPixelRatio: number;
  readonly shadowMapSize: number;
  readonly shadowsEnabled: boolean;
  readonly particleCount: number;
  readonly vegetationDensity: number;
}

export const QUALITY_PROFILES: Readonly<Record<GraphicsQuality, QualityProfile>> = {
  low: {
    maxPixelRatio: 1,
    shadowMapSize: 512,
    shadowsEnabled: true,
    particleCount: 18,
    vegetationDensity: 0.4,
  },
  medium: {
    maxPixelRatio: 1.5,
    shadowMapSize: 1024,
    shadowsEnabled: true,
    particleCount: 48,
    vegetationDensity: 0.7,
  },
  high: {
    maxPixelRatio: 2,
    shadowMapSize: 2048,
    shadowsEnabled: true,
    particleCount: 80,
    vegetationDensity: 1,
  },
  ultra: {
    maxPixelRatio: 2.25,
    shadowMapSize: 2560,
    shadowsEnabled: true,
    particleCount: 100,
    vegetationDensity: 1,
  },
};
