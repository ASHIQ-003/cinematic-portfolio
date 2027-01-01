import type { GpuTier } from "./performanceProfile";

export type TelemetrySnapshot = {
  avgFps: number;
  droppedRatio: number;
  gpuTier: GpuTier;
};

type TierListener = (tier: GpuTier, snapshot: TelemetrySnapshot) => void;

const WINDOW_SIZE = 60;
const DEGRADE_LOW_FPS = 44;
const DEGRADE_CRITICAL_FPS = 28;
const RECOVER_FPS = 54;
const DEGRADE_HOLD_MS = 3000;
const RECOVER_HOLD_MS = 6000;
const COOLDOWN_MS = 4000;

/**
 * Hysteresis-protected real-time rendering quality controller.
 * - Monitors sustained rolling frame times without oscillating.
 * - Automatically pauses telemetry when document.hidden is true.
 * - Never degrades capable desktop GPUs unless sustained frame drops occur.
 */
export class AdaptiveQualityController {
  private tier: GpuTier;
  private maxAllowedTier: GpuTier;
  private samples: number[] = [];
  private cursor = 0;
  private lastTs = 0;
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
    this.lastTs = 0;
  }

  sampleFrame(nowMs: number): void {
    if (typeof document !== "undefined" && document.hidden) {
      this.lastTs = 0;
      this.degradeSince = 0;
      this.recoverSince = 0;
      return;
    }
    if (this.lastTs === 0) {
      this.lastTs = nowMs;
      return;
    }
    const dt = nowMs - this.lastTs;
    this.lastTs = nowMs;
    // Ignore absurd pauses (tab switch, GC spike, breakpoint)
    if (dt < 1 || dt > 250) return;

    if (this.samples.length < WINDOW_SIZE) {
      this.samples.push(dt);
    } else {
      this.samples[this.cursor] = dt;
      this.cursor = (this.cursor + 1) % WINDOW_SIZE;
    }

    if (this.samples.length < 30) return;

    let sum = 0;
    let dropped = 0;
    for (let i = 0; i < this.samples.length; i++) {
      sum += this.samples[i];
      if (this.samples[i] > 25) dropped++;
    }
    const avgMs = sum / this.samples.length;
    const avgFps = 1000 / Math.max(1, avgMs);
    const droppedRatio = dropped / this.samples.length;

    if (nowMs - this.lastChangeTs < COOLDOWN_MS) return;

    // Sustained degradation check
    if (
      (this.tier === "high" && avgFps < DEGRADE_LOW_FPS) ||
      (this.tier === "balanced" && avgFps < DEGRADE_CRITICAL_FPS)
    ) {
      this.recoverSince = 0;
      if (this.degradeSince === 0) this.degradeSince = nowMs;
      if (nowMs - this.degradeSince >= DEGRADE_HOLD_MS) {
        const next: GpuTier = this.tier === "high" ? "balanced" : "constrained";
        this.setTier(next, nowMs, avgFps, droppedRatio);
      }
      return;
    }

    // Sustained recovery check (never climbs above initial hardware ceiling)
    const canRecover =
      (this.tier === "constrained" && (this.maxAllowedTier === "balanced" || this.maxAllowedTier === "high")) ||
      (this.tier === "balanced" && this.maxAllowedTier === "high");
    if (canRecover && avgFps > RECOVER_FPS && droppedRatio < 0.05) {
      this.degradeSince = 0;
      if (this.recoverSince === 0) this.recoverSince = nowMs;
      if (nowMs - this.recoverSince >= RECOVER_HOLD_MS) {
        const next: GpuTier = this.tier === "constrained" ? "balanced" : "high";
        this.setTier(next, nowMs, avgFps, droppedRatio);
      }
      return;
    }

    this.degradeSince = 0;
    this.recoverSince = 0;
  }

  private setTier(next: GpuTier, nowMs: number, avgFps: number, droppedRatio: number): void {
    if (next === this.tier) return;
    this.tier = next;
    this.lastChangeTs = nowMs;
    this.degradeSince = 0;
    this.recoverSince = 0;
    const snap: TelemetrySnapshot = { avgFps, droppedRatio, gpuTier: next };
    for (const l of this.listeners) {
      l(next, snap);
    }
  }
}
