"use client";

import { useEffect, useRef, useState } from "react";
import {
  getTotalDecodedAnimationBytes,
  getTotalDecodedAnimationFrames,
} from "@/lib/frameBudget";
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
 * Opt-in live diagnostic HUD activated exclusively via `?perf=1` query parameter.
 * Zero render or timer cost for normal visitors.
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
    fps: 0,
    avgMs: 0,
    worstMs: 0,
    mb: 0,
    frames: 0,
  });
  const latestRef = useRef({ chapterLabel, progress, gpuTier, netTier, assetTier, targetFps });
  latestRef.current = { chapterLabel, progress, gpuTier, netTier, assetTier, targetFps };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    if (params.get("perf") !== "1") return;
    setEnabled(true);

    let raf = 0;
    let lastTs = performance.now();
    let windowStart = lastTs;
    let frameCount = 0;
    let sumMs = 0;
    let worstMs = 0;

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      const dt = now - lastTs;
      lastTs = now;
      if (dt > 0 && dt < 500) {
        frameCount++;
        sumMs += dt;
        if (dt > worstMs) worstMs = dt;
      }
      if (now - windowStart >= 500) {
        const elapsed = (now - windowStart) / 1000;
        const fps = elapsed > 0 ? frameCount / elapsed : 0;
        const avgMs = frameCount > 0 ? sumMs / frameCount : 0;
        const mb = getTotalDecodedAnimationBytes() / (1024 * 1024);
        const frames = getTotalDecodedAnimationFrames();
        setStats({ fps, avgMs, worstMs, mb, frames });
        windowStart = now;
        frameCount = 0;
        sumMs = 0;
        worstMs = 0;
      }
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  if (!enabled) return null;

  const fpsColor =
    stats.fps >= 50 ? "text-emerald-400" : stats.fps >= 27 ? "text-amber-400" : "text-red-400";

  return (
    <div
      aria-live="off"
      className="pointer-events-none fixed right-2 top-16 z-[120] rounded-lg border border-white/20 bg-black/85 px-2.5 py-2 font-mono text-[10px] leading-[1.45] text-zinc-200 backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">FPS</span>
        <span className={`font-semibold ${fpsColor}`}>
          {stats.fps.toFixed(0)} <span className="text-zinc-500">/ cap {targetFps || "∞"}</span>
        </span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">FRAME</span>
        <span>
          {stats.avgMs.toFixed(1)}ms avg · {stats.worstMs.toFixed(0)}ms max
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
      <div className="flex items-center justify-between gap-3">
        <span className="text-zinc-400">DECODED</span>
        <span>
          {stats.mb.toFixed(1)} MB ({stats.frames}f)
        </span>
      </div>
    </div>
  );
}
