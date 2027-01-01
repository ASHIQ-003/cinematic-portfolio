/**
 * Zero-allocation shared runtime metrics store for `?perf=1` diagnostics.
 * Tracks ACTUAL rendered frames (distinct from browser vsync RAF), work duration
 * percentiles, and animation frame cache hit/miss counts.
 */

const WORK_RING_SIZE = 60;
const workRing = new Float32Array(WORK_RING_SIZE);
let workCursor = 0;
let workCount = 0;
let renderedFramesInWindow = 0;
let windowStartMs = 0;
let lastRenderFps = 0;
let cacheHits = 0;
let cacheMisses = 0;

export function recordRenderedFrame(workMs: number, nowMs: number): void {
  if (windowStartMs === 0) windowStartMs = nowMs;
  renderedFramesInWindow++;
  if (workMs >= 0 && workMs < 500) {
    workRing[workCursor] = workMs;
    workCursor = (workCursor + 1) % WORK_RING_SIZE;
    if (workCount < WORK_RING_SIZE) workCount++;
  }
  const elapsed = nowMs - windowStartMs;
  if (elapsed >= 500) {
    lastRenderFps = (renderedFramesInWindow * 1000) / elapsed;
    renderedFramesInWindow = 0;
    windowStartMs = nowMs;
  }
}

export function recordCacheHit(): void {
  cacheHits++;
}

export function recordCacheMiss(): void {
  cacheMisses++;
}

export interface PerfMetricsSnapshot {
  renderFps: number;
  p50WorkMs: number;
  p95WorkMs: number;
  cacheHits: number;
  cacheMisses: number;
}

export function getPerfMetricsSnapshot(): PerfMetricsSnapshot {
  let p50 = 0;
  let p95 = 0;
  if (workCount > 0) {
    const sorted = Array.from(workRing.subarray(0, workCount)).sort((a, b) => a - b);
    p50 = sorted[Math.floor(sorted.length * 0.5)] ?? 0;
    p95 = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))] ?? 0;
  }
  return {
    renderFps: lastRenderFps,
    p50WorkMs: p50,
    p95WorkMs: p95,
    cacheHits,
    cacheMisses,
  };
}
