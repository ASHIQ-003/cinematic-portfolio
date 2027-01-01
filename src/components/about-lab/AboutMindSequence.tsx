"use client";

import { useEffect, useRef, useState } from "react";
import {
  enforceGlobalAnimationBudget,
  estimateImageDecodedBytes,
  registerAnimationSlot,
} from "@/lib/frameBudget";
import { recordCacheHit, recordCacheMiss, recordRenderedFrame } from "@/lib/perfMetrics";

interface AboutMindSequenceProps {
  /** 0.0 -> 1.0 deterministic scroll progress across the native 24 FPS Cycles frames */
  progress: number;
  /** Only start progressive WebP fetching when true (never blocks initial Hero load) */
  active?: boolean;
  frameCount?: number;
  /** Optional base folder inside /public (e.g. "/about-seq-mobile") */
  basePath?: string;
  /** Maximum decoded RGBA frames kept in memory (12 * ~8.29 MB ≈ 99.5 MB at 1080p) */
  maxCache?: number;
  /** Unified global byte budget shared across About Me + all 6 transition bridges */
  maxDecodedBytes?: number;
  /** Cap 2D backing canvas DPR (1.0 on mobile saves 4x fill-rate on 3x DPR phones) */
  maxCanvasDpr?: number;
  /** Frame-draw pacing cap (0 = uncapped native, 30 = steady 30 FPS mobile pacing) */
  targetFps?: number;
  onStats?: (cached: number, total: number, frameIdx: number) => void;
}

const pad4 = (n: number) => String(n).padStart(4, "0");

export function AboutMindSequence({
  progress,
  active = true,
  frameCount = 720,
  basePath = "/about-seq",
  maxCache = 12,
  maxDecodedBytes = 240 * 1024 * 1024,
  maxCanvasDpr = 2,
  targetFps = 0,
  onStats,
}: AboutMindSequenceProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progRef = useRef<number>(progress);
  const onStatsRef = useRef(onStats);
  progRef.current = progress;
  onStatsRef.current = onStats;

  const [hasFirstFrame, setHasFirstFrame] = useState(false);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let cancelled = false;
    let rafId = 0;
    let lastDrawnIdx = -1;
    let lastTargetIdx = -1;
    let lastReportedKey = "";

    // Map preserves insertion order; delete + re-insert on access for exact LRU eviction.
    const cache = new Map<number, HTMLImageElement>();
    const inFlight = new Set<number>();

    const touchCache = (idx: number): HTMLImageElement | null => {
      const img = cache.get(idx);
      if (!img) return null;
      cache.delete(idx);
      cache.set(idx, img);
      return img;
    };

    const evictOne = (protectIdx: number): boolean => {
      let victimKey: number | null = null;
      for (const k of cache.keys()) {
        if (k !== protectIdx) {
          victimKey = k;
          break;
        }
      }
      if (victimKey === null) return false;
      const victim = cache.get(victimKey);
      if (victim) {
        victim.onload = null;
        victim.onerror = null;
        victim.src = "";
      }
      cache.delete(victimKey);
      return true;
    };

    const getBytes = (): number => {
      let total = 0;
      for (const img of cache.values()) {
        total += estimateImageDecodedBytes(img);
      }
      return total;
    };

    const unregisterSlot = registerAnimationSlot({
      id: `about:${basePath}`,
      kind: "about",
      getBytes,
      getCount: () => cache.size,
      isVisible: () => active,
      evictOne: () => evictOne(Math.round(progRef.current * (frameCount - 1))),
    });

    const evictIfNeeded = (protectIdx: number) => {
      while (cache.size > maxCache) {
        if (!evictOne(protectIdx)) break;
      }
      enforceGlobalAnimationBudget(maxDecodedBytes, `about:${basePath}`);
    };

    const loadFrame = (idx: number, currentIdx: number) => {
      if (cancelled || idx < 0 || idx >= frameCount) return;
      if (cache.has(idx) || inFlight.has(idx)) return;

      inFlight.add(idx);
      const img = new Image();
      img.decoding = "async";
      img.src = `${basePath}/frame_${pad4(idx)}.webp`;

      const finish = () => {
        inFlight.delete(idx);
        if (cancelled) {
          img.src = "";
          return;
        }
        cache.set(idx, img);
        evictIfNeeded(currentIdx);
        setHasFirstFrame(true);
        const latestTarget = Math.max(
          0,
          Math.min(frameCount - 1, Math.round(progRef.current * (frameCount - 1)))
        );
        if (idx === latestTarget || lastDrawnIdx === -1) {
          lastDrawnIdx = -1;
        }
      };

      img.onload = () => {
        if (typeof img.decode === "function") {
          img.decode().then(finish, finish);
        } else {
          finish();
        }
      };
      img.onerror = () => {
        inFlight.delete(idx);
      };
    };

    let lastPrefetchDir: 1 | -1 = 1;

    const prefetchWindow = (centerIdx: number, prevIdx: number) => {
      if (prevIdx !== -1 && centerIdx !== prevIdx) {
        lastPrefetchDir = centerIdx > prevIdx ? 1 : -1;
      }
      loadFrame(centerIdx, centerIdx);
      if (reducedMotion) return;
      const offsets = [1, 2, -1, 3, 4, -2, 5, 6, -3];
      for (const off of offsets) {
        const candidate = centerIdx + off * lastPrefetchDir;
        if (candidate >= 0 && candidate < frameCount) {
          if (cache.size + inFlight.size >= maxCache + 4) break;
          loadFrame(candidate, centerIdx);
        }
      }
    };

    const findBestCached = (idx: number): { idx: number; img: HTMLImageElement } | null => {
      const exact = touchCache(idx);
      if (exact) return { idx, img: exact };
      let bestKey = -1;
      let bestDist = Infinity;
      for (const k of cache.keys()) {
        const d = Math.abs(k - idx);
        if (d < bestDist) {
          bestDist = d;
          bestKey = k;
        }
      }
      if (bestKey === -1) return null;
      const img = cache.get(bestKey);
      return img ? { idx: bestKey, img } : null;
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, maxCanvasDpr);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastDrawnIdx = -1;
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const drawCover = (img: HTMLImageElement, cw: number, ch: number) => {
      const iw = img.naturalWidth || 1920;
      const ih = img.naturalHeight || 1080;
      const scale = Math.max(cw / iw, ch / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.globalAlpha = 1;
      ctx.drawImage(img, (cw - dw) * 0.5, (ch - dh) * 0.5, dw, dh);
    };

    const initialIdx = Math.max(
      0,
      Math.min(frameCount - 1, Math.round(progRef.current * (frameCount - 1)))
    );
    prefetchWindow(initialIdx, -1);

    const minFrameMs = targetFps > 0 ? 1000 / targetFps : 0;
    let lastTickMs = 0;

    const tick = (nowMs = performance.now()) => {
      if (cancelled) return;
      rafId = requestAnimationFrame(tick);
      if (minFrameMs > 0 && nowMs - lastTickMs < minFrameMs - 1) return;
      lastTickMs = nowMs;

      const targetIdx = Math.max(
        0,
        Math.min(frameCount - 1, Math.round(progRef.current * (frameCount - 1)))
      );

      if (targetIdx !== lastTargetIdx) {
        const prevIdx = lastTargetIdx;
        lastTargetIdx = targetIdx;
        prefetchWindow(targetIdx, prevIdx);
      }

      const best = findBestCached(targetIdx);
      if (!best) return;

      if (best.idx !== lastDrawnIdx) {
        if (best.idx === targetIdx) recordCacheHit();
        else recordCacheMiss();
        const workStart = performance.now();
        const cw = canvas.clientWidth || window.innerWidth;
        const ch = canvas.clientHeight || window.innerHeight;
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#040406";
        ctx.fillRect(0, 0, cw, ch);
        drawCover(best.img, cw, ch);
        recordRenderedFrame(performance.now() - workStart, nowMs);
        lastDrawnIdx = best.idx;
      }

      const reportKey = `${cache.size}:${best.idx}`;
      if (reportKey !== lastReportedKey) {
        lastReportedKey = reportKey;
        onStatsRef.current?.(cache.size, frameCount, best.idx);
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      unregisterSlot();
      for (const img of cache.values()) {
        img.onload = null;
        img.onerror = null;
        img.src = "";
      }
      cache.clear();
      inFlight.clear();
    };
  }, [active, basePath, frameCount, maxCache, maxCanvasDpr, maxDecodedBytes, targetFps]);

  return (
    <div className="relative h-full w-full bg-[#040406]">
      <canvas ref={canvasRef} className="block h-full w-full" />
      {active && !hasFirstFrame && (
        <div className="absolute inset-0 bg-[#040406]" />
      )}
    </div>
  );
}
