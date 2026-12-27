export interface MovementConfig {
  /** Number of lanes on the track (3: left, center, right). */
  readonly laneCount: number;
  /** Distance in world units between adjacent lane centers. */
  readonly laneWidth: number;
  /** Automatic forward running speed along -Z (units per second). */
  readonly forwardSpeed: number;
  /** Exponential interpolation rate when changing lanes. */
  readonly laneChangeSpeed: number;
  /** Initial upward velocity when jumping (units per second). */
  readonly jumpVelocity: number;
  /** Downward gravitational acceleration (units per second^2). */
  readonly gravity: number;
  /** Duration of a slide action in seconds. */
  readonly slideDuration: number;
  /** Brief landing recovery duration in seconds before resuming run cycle. */
  readonly landingDuration: number;
  /** Vertical elevation of the running road surface. */
  readonly groundY: number;
  /** Maximum subtle body roll angle (radians) when banking between lanes. */
  readonly laneLeanAngle: number;
  /** Upright collider height (units) ready for future obstacle collision. */
  readonly standingHeight: number;
  /** Lowered collider height (units) while sliding. */
  readonly slidingHeight: number;
}

export const DEFAULT_MOVEMENT_CONFIG: MovementConfig = {
  laneCount: 3,
  laneWidth: 3.0,
  forwardSpeed: 10.0,
  laneChangeSpeed: 12.0,
  jumpVelocity: 9.2,
  gravity: 24.0,
  slideDuration: 0.75,
  landingDuration: 0.14,
  groundY: 0,
  laneLeanAngle: 0.16,
  standingHeight: 1.92,
  slidingHeight: 0.92,
};
