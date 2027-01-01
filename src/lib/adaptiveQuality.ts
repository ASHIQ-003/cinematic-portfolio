import type { GpuTier } from "./performanceProfile";

export type TelemetrySnapshot = {
  avgWorkMs: number;
  avgFps: number;
  droppedRatio: number;
  gpuTier: GpuTier;
};

type TierListener = (tier: GpuTier, snapshot: TelemetrySnapshot) => void;

const WINDOW_SIZE = 60;
// Work-time thresholds (independent of 30/60/120 Hz pacing caps!)
const DEGRADE_WORK_MS = 18; // > 18 ms actual render work -> can't hold 60 FPS comfortably
const CRITICAL_WORK_MS = 28; // > 28 ms actual render work -> approaching < 30 FPS
const RECOVER_WORK_MS = 10; // < 10 ms actual render work -> safe headroom to restore quality
const DEGRADE_HOLD_MS = 3000;
const RECOVER_HOLD_MS = 5000;
const COOLDOWN_MS = 4000;

/**
 * Hysteresis-protected real-time rendering quality controller.
 * Measures ACTUAL render work duration (not paced vsync intervals!), so a 30 FPS
 * capped mobile renderer with fast frames can accurately detect headroom and recover.
 */
export class AdaptiveQualityController {
  private tier: GpuTier;
  private maxAllowedTier: GpuTier;
  private samples: number[] = [];
  private cursor = 0;
  private degradeSince = 0;
  private recoverSince = 0;
  private lastChangeTs = 0;
  private listeners = new Set<TierListener>();

  constructor(initialTier: GpuTier) {
    this.tier = initialTier;
    this.maxAllowedTier = initialTier;
  }

  getTier(): GpuTier {
    return this.tier;
  }

  subscribe(listener: TierListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  resetClock(): void {
    this.degradeSince = 0;
    this.recoverSince = 0;
  }

  /**
   * Record actual CPU/WebGL render duration in ms (and optional un-capped frame interval)
   * so both CPU-bound and GPU-bound stalls are detected without breaking 30 FPS recovery.
   */
  sampleWorkDuration(workMs: number, nowMs: number, frameIntervalMs?: number, isPaced = false): void {
    if (typeof document !== "undefined" && document.hidden) {
      this.resetClock();
      return;
    }
    const effectiveMs =
      !isPaced && typeof frameIntervalMs === "number" && frameIntervalMs > workMs && frameIntervalMs < 250
        ? frameIntervalMs
        : workMs;
    if (effectiveMs < 0 || effectiveMs > 250) return;

    if (this.samples.length < WINDOW_SIZE) {
      this.samples.push(effectiveMs);
    } else {
      this.samples[this.cursor] = effectiveMs;
      this.cursor = (this.cursor + 1) % WINDOW_SIZE;
    }

    if (this.samples.length < 30) return;

    let sum = 0;
    let dropped = 0;
    for (let i = 0; i < this.samples.length; i++) {
      sum += this.samples[i];
      if (this.samples[i] > 20) dropped++;
    }
    const avgWorkMs = sum / this.samples.length;
    const avgFps = 1000 / Math.max(1, avgWorkMs);
    const droppedRatio = dropped / this.samples.length;

    if (nowMs - this.lastChangeTs < COOLDOWN_MS) return;

    if (
      (this.tier === "high" && avgWorkMs > DEGRADE_WORK_MS) ||
      (this.tier === "balanced" && avgWorkMs > CRITICAL_WORK_MS)
    ) {
      this.recoverSince = 0;
      if (this.degradeSince === 0) this.degradeSince = nowMs;
      if (nowMs - this.degradeSince >= DEGRADE_HOLD_MS) {
        const next: GpuTier = this.tier === "high" ? "balanced" : "constrained";
        this.setTier(next, nowMs, avgWorkMs, avgFps, droppedRatio);
      }
      return;
    }

    const canRecover =
      (this.tier === "constrained" && (this.maxAllowedTier === "balanced" || this.maxAllowedTier === "high")) ||
      (this.tier === "balanced" && this.maxAllowedTier === "high");
    if (canRecover && avgWorkMs < RECOVER_WORK_MS && droppedRatio < 0.05) {
      this.degradeSince = 0;
      if (this.recoverSince === 0) this.recoverSince = nowMs;
      if (nowMs - this.recoverSince >= RECOVER_HOLD_MS) {
        const next: GpuTier = this.tier === "constrained" ? "balanced" : "high";
        this.setTier(next, nowMs, avgWorkMs, avgFps, droppedRatio);
      }
      return;
    }

    this.degradeSince = 0;
    this.recoverSince = 0;
  }

  private setTier(next: GpuTier, nowMs: number, avgWorkMs: number, avgFps: number, droppedRatio: number): void {
    if (next === this.tier) return;
    this.tier = next;
    this.lastChangeTs = nowMs;
    this.degradeSince = 0;
    this.recoverSince = 0;
    const snap: TelemetrySnapshot = { avgWorkMs, avgFps, droppedRatio, gpuTier: next };
    for (const l of this.listeners) {
      l(next, snap);
    }
  }
}
