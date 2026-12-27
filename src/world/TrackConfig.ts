export interface TrackConfig {
  readonly laneCount: number;
  readonly laneWidth: number;
  readonly roadWidth: number;
  readonly roadLength: number;
  readonly segmentLength: number;
  readonly segmentsBehind: number;
  readonly segmentsAhead: number;
  /** Positive Z start behind camera so the track fills the entire frustum. */
  readonly roadStartZ: number;
  readonly curbWidth: number;
  readonly curbHeight: number;
  readonly groundWidth: number;
  readonly groundLength: number;
  readonly environmentDensity: number;
}
