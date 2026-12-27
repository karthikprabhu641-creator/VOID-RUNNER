export interface EnvironmentConfig {
  readonly skyEnabled: boolean;
  readonly fogEnabled: boolean;
  readonly windStrength: number;
  readonly particleCount: number;
}

export const DEFAULT_ENVIRONMENT_CONFIG: EnvironmentConfig = {
  skyEnabled: true,
  fogEnabled: true,
  windStrength: 0.012,
  particleCount: 80,
};
