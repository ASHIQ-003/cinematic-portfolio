"use client";

import { useEffect, useState } from "react";
import {
  getTotalDecodedAnimationBytes,
  getTotalDecodedAnimationFrames,
} from "@/lib/frameBudget";
import { getPerfMetricsSnapshot } from "@/lib/perfMetrics";
import type { GpuTier, NetworkTier } from "@/lib/performanceProfile";

interface PerfDebugHudProps {
  chapterLabel: string;
  progress: number;
  gpuTier: GpuTier;
  netTier: NetworkTier;
  assetTier: "1080p" | "540p";
  targetFps: number;
}

/**
 * Opt-in live diagnostic HUD activated exclusively via `?perf=1`.
 * Distinguishes browser vsync RAF FPS from ACTUAL rendered WebGL/Canvas FPS,
 * reports work-time P50/P95 percentiles, cache hit/miss counts, and decoded MB.
 */
export function PerfDebugHud({
  chapterLabel,
  progress,
  gpuTier,
  netTier,
  assetTier,
  targetFps,
}: PerfDebugHudProps) {
  const [enabled, setEnabled] = useState(false);
  const [stats, setStats] = useState({
    rafFps: 0,
    renderFps: 0,
    p50WorkMs: 0,
    p95WorkMs: 0,
    worstRafMs: 0,
    mb: 0,
    frames: 0,
    cacheHits: 0,
    cacheMisses: 0,
  });

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("perf") !== "1") return;
    setEnabled(true);

    let raf = 0;
    let lastTs = performance.now();
    let windowStart = lastTs;
    let rafCount = 0;
    let worstRafMs = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = now - lastTs;
      lastTs = now;
      if (dt > 0 && dt < 500) {
        rafCount++;
        if (dt > worstRafMs) worstRafMs = dt;
      }
      if (now - windowStart >= 500) {
        const elapsed = (now - windowStart) / 1000;
        const rafFps = elapsed > 0 ? rafCount / elapsed : 0;
        const m = getPerfMetricsSnapshot();
        setStats({
          rafFps,
          renderFps: m.renderFps,
          p50WorkMs: m.p50WorkMs,
          p95WorkMs: m.p95WorkMs,
          worstRafMs,
          mb: getTotalDecodedAnimationBytes() / (1024 * 1024),
          frames: getTotalDecodedAnimationFrames(),
          cacheHits: m.cacheHits,
          cacheMisses: m.cacheMisses,
        });
        windowStart = now;
        rafCount = 0;
        worstRafMs = 0;
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!enabled) return null;

  const renderColor =
    stats.renderFps >= 50 ? "text-emerald-400" : stats.renderFps >= 26 ? "text-amber-400" : "text-red-400";
  const totalLookups = stats.cacheHits + stats.cacheMisses;
  const hitPct = totalLookups > 0 ? Math.round((stats.cacheHits / totalLookups) * 100) : 100;

  return (
    <div
      aria-live="off"
      className="pointer-events-none fixed right-2 top-16 z-[120] rounded-lg border border-white/20 bg-black/88 px-2.5 py-2 font-mono text-[10px] leading-[1.45] text-zinc-200 backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">RAF / REND</span>
        <span>
          {stats.rafFps.toFixed(0)} /{" "}
          <span className={`font-semibold ${renderColor}`}>{stats.renderFps.toFixed(0)}</span>{" "}
          <span className="text-zinc-500">(cap {targetFps || "∞"})</span>
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">WORK P50/95</span>
        <span>
          {stats.p50WorkMs.toFixed(1)} / {stats.p95WorkMs.toFixed(1)} ms
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">MAX RAF</span>
        <span>{stats.worstRafMs.toFixed(0)} ms</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">CACHE</span>
        <span>
          {stats.mb.toFixed(1)} MB ({stats.frames}f) · {hitPct}% hit
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">CH</span>
        <span>
          {chapterLabel} ({(progress * 100).toFixed(0)}%)
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">BUDGET</span>
        <span>
          gpu:{gpuTier} net:{netTier} ({assetTier})
        </span>
      </div>
    </div>
  );
}
