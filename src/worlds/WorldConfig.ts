export type WorldId = 'jungle' | 'cyber' | 'desert' | 'frozen';
export type EnvironmentTheme = WorldId;
export type ParticleStyle = 'leaves' | 'neon' | 'sand' | 'snow';

export interface ObstaclePalette {
  readonly ground: number;
  readonly overhead: number;
  readonly blocker: number;
  readonly moving: number;
  readonly hazard: number;
  readonly emissive: number;
}

export interface WorldLightingPreset {
  readonly skyColor: number;
  readonly groundColor: number;
  readonly hemisphereIntensity: number;
  readonly ambientColor: number;
  readonly ambientIntensity: number;
  readonly sunColor: number;
  readonly sunIntensity: number;
  readonly sunPosition: { readonly x: number; readonly y: number; readonly z: number };
}

export interface WorldConfig {
  readonly id: WorldId;
  readonly name: string;
  readonly description: string;
  readonly previewClass: string;
  readonly roadColor: number;
  readonly terrainColor: number;
  readonly backgroundColor: number;
  readonly fogColor: number;
  readonly fogNear: number;
  readonly fogFar: number;
  readonly vegetationTheme: EnvironmentTheme;
  readonly vegetationDensity: number;
  readonly particleStyle: ParticleStyle;
  readonly particleColor: number;
  readonly particleDensity: number;
  readonly lighting: WorldLightingPreset;
  readonly obstacles: ObstaclePalette;
  readonly sky: {
    readonly turbidity: number;
    readonly rayleigh: number;
    readonly mieCoefficient: number;
    readonly mieDirectionalG: number;
  };
}
