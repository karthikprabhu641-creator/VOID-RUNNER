import * as THREE from 'three';
import type { AnimationName, PlayerConfig } from './PlayerConfig';

const ONE_SHOT_ANIMATIONS = new Set<AnimationName>(['jump', 'slide', 'land']);

/**
 * Manages character skeletal animation playback, smooth crossfade blending,
 * clip-alias matching, and graceful fallback when optional clips are absent.
 */
export class PlayerAnimator {
  private readonly config: PlayerConfig;
  private mixer: THREE.AnimationMixer | null = null;
  private root: THREE.Object3D | null = null;

  private readonly actions = new Map<AnimationName, THREE.AnimationAction>();
  private currentAnimation: AnimationName | null = null;
  private currentAction: THREE.AnimationAction | null = null;

  // Lightweight procedural fallback animation state when no GLB clips exist.
  private fallbackRoot: THREE.Object3D | null = null;
  private fallbackMode: AnimationName = 'idle';
  private fallbackPhase = 0;

  constructor(config: PlayerConfig) {
    this.config = config;
  }

  public initialize(
    root: THREE.Object3D,
    clips: readonly THREE.AnimationClip[],
    isFallback: boolean,
  ): void {
    this.dispose();

    this.root = root;

    if (isFallback || clips.length === 0) {
      this.fallbackRoot = root;
      if (!isFallback && clips.length === 0) {
        console.warn('[PlayerAnimator] Loaded character has no embedded animation clips.');
      }
      return;
    }

    this.mixer = new THREE.AnimationMixer(root);
    this.registerClips(clips);
  }

  private registerClips(clips: readonly THREE.AnimationClip[]): void {
    if (!this.mixer) {
      return;
    }

    const clipLookup = new Map<string, THREE.AnimationClip>();
    for (const clip of clips) {
      clipLookup.set(clip.name.toLowerCase(), clip);
    }

    const animationNames = Object.keys(this.config.clipAliases) as AnimationName[];
    const missingClips: AnimationName[] = [];

    for (const animName of animationNames) {
      const aliases = this.config.clipAliases[animName];
      const matchedClip = this.findMatchingClip(aliases, clipLookup);
      if (!matchedClip) {
        missingClips.push(animName);
        continue;
      }

      const action = this.mixer.clipAction(matchedClip);
      action.setEffectiveTimeScale(this.config.animationSpeeds[animName]);

      if (ONE_SHOT_ANIMATIONS.has(animName)) {
        action.setLoop(THREE.LoopOnce, 1);
        action.clampWhenFinished = true;
      } else {
        action.setLoop(THREE.LoopRepeat, Infinity);
        action.clampWhenFinished = false;
      }

      this.actions.set(animName, action);
    }

    if (missingClips.length > 0) {
      console.info(
        `[PlayerAnimator] Optional animation clips not present on model (using safe fallback): ${missingClips.join(', ')}`,
      );
    }
  }

  private findMatchingClip(
    aliases: readonly string[],
    clipLookup: Map<string, THREE.AnimationClip>,
  ): THREE.AnimationClip | undefined {
    for (const alias of aliases) {
      const exact = clipLookup.get(alias.toLowerCase());
      if (exact) {
        return exact;
      }
    }
    return undefined;
  }

  public play(name: AnimationName, transitionDuration = this.config.transitionDuration): boolean {
    if (this.fallbackRoot && !this.mixer) {
      this.fallbackMode = name;
      return true;
    }

    const nextAction = this.actions.get(name);
    if (!nextAction) {
      return false;
    }

    if (this.currentAnimation === name && this.currentAction === nextAction) {
      return true;
    }

    nextAction.enabled = true;
    nextAction.setEffectiveWeight(1);
    nextAction.setEffectiveTimeScale(this.config.animationSpeeds[name]);

    if (this.currentAction && this.currentAction !== nextAction && transitionDuration > 0) {
      nextAction.reset();
      nextAction.play();
      this.currentAction.crossFadeTo(nextAction, transitionDuration, true);
    } else {
      this.currentAction?.stop();
      nextAction.reset().play();
    }

    this.currentAnimation = name;
    this.currentAction = nextAction;
    return true;
  }

  /**
   * Adjusts playback speed of the active action (e.g. slowing run stride while airborne).
   */
  public setActiveTimeScaleMultiplier(multiplier: number): void {
    if (!this.currentAction || !this.currentAnimation) {
      return;
    }
    const baseSpeed = this.config.animationSpeeds[this.currentAnimation];
    this.currentAction.setEffectiveTimeScale(baseSpeed * multiplier);
  }

  public hasAnimation(name: AnimationName): boolean {
    return this.actions.has(name);
  }

  public getAvailableAnimations(): AnimationName[] {
    return Array.from(this.actions.keys());
  }

  public getCurrentAnimation(): AnimationName | null {
    return this.currentAnimation;
  }

  public update(deltaTime: number): void {
    if (this.mixer) {
      this.mixer.update(deltaTime);
      return;
    }

    if (this.fallbackRoot) {
      this.updateFallbackPose(deltaTime);
    }
  }

  private updateFallbackPose(deltaTime: number): void {
    if (!this.fallbackRoot) {
      return;
    }

    const speed = this.fallbackMode === 'run' ? 9.5 : 2.2;
    this.fallbackPhase += deltaTime * speed;

    const bobAmplitude = this.fallbackMode === 'run' ? 0.06 : 0.015;
    this.fallbackRoot.position.y = Math.abs(Math.sin(this.fallbackPhase)) * bobAmplitude;
  }

  public dispose(): void {
    if (this.mixer) {
      this.mixer.stopAllAction();
      if (this.root) {
        this.mixer.uncacheRoot(this.root);
      }
      this.mixer = null;
    }

    this.actions.clear();
    this.currentAnimation = null;
    this.currentAction = null;
    this.root = null;
    this.fallbackRoot = null;
    this.fallbackPhase = 0;
  }
}
