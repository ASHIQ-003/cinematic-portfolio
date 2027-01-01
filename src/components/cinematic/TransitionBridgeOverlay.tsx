"use client";

import { useEffect, useRef, useState } from "react";
import {
  enforceGlobalAnimationBudget,
  estimateImageDecodedBytes,
  registerAnimationSlot,
} from "@/lib/frameBudget";
import { recordCacheHit, recordCacheMiss, recordRenderedFrame } from "@/lib/perfMetrics";

interface TransitionBridgeOverlayProps {
  /** Versioned base folder inside /public, e.g. "/bridges/parityx-loantrack-v3" */
  basePath: string;
  /** Number of rendered WebP frames (frame_0000.webp .. frame_{N-1}.webp) */
  frameCount?: number;
  /** Normalized 0..1 progress across the transition window */
  progress: number;
  /** Whether the bridge is currently visible */
  visible: boolean;
  /** Start lazily preloading nearby frames before entry */
  preload: boolean;
  /** Max decoded bitmaps retained in RAM per bridge */
  maxCache?: number;
  /** Shared byte-based decoded RGBA cap across About Me + ALL bridges combined */
  maxDecodedBytes?: number;
  /** Max concurrent image fetches allowed on this bridge */
  maxConcurrentRequests?: number;
  /** Adaptive lookahead offsets around the active frame */
  prefetchOffsets?: number[];
  /** Cap 2D backing canvas DPR (1.0 on mobile saves 4x fill-rate on 3x DPR phones) */
  maxCanvasDpr?: number;
  /** Frame-draw pacing cap (0 = uncapped native, 30 = steady 30 FPS mobile pacing) */
  targetFps?: number;
}

const DEFAULT_PREFETCH = [1, -1, 2, -2, 3, -3, 4];
const pad4 = (n: number) => String(n).padStart(4, "0");

export function TransitionBridgeOverlay({
  basePath,
  frameCount = 60,
  progress,
  visible,
  preload,
  maxCache = 8,
  maxDecodedBytes = 240 * 1024 * 1024,
  maxConcurrentRequests = 4,
  prefetchOffsets = DEFAULT_PREFETCH,
  maxCanvasDpr = 2,
  targetFps = 0,
}: TransitionBridgeOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const progRef = useRef(progress);
  const visibleRef = useRef(visible);
  progRef.current = progress;
  visibleRef.current = visible;
  const [hasFrame, setHasFrame] = useState(false);

  // Immediately reset displayed state whenever the versioned sequence path changes
  useEffect(() => {
    setHasFrame(false);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (canvas && ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  }, [basePath, frameCount]);

  useEffect(() => {
    if (!preload) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    let cancelled = false;
    let raf = 0;
    let lastDrawnIdx = -1;
    let lastTargetIdx = -1;

    const cache = new Map<number, HTMLImageElement>();
    const inFlight = new Set<number>();

    const evictOne = (protect: number): boolean => {
      const lastIdx = frameCount - 1;
      let victim: number | null = null;
      for (const k of cache.keys()) {
        // Protect active frame and both seam boundary frames so rapid forward/reverse flicks never flash empty
        if (k !== protect && k !== 0 && k !== lastIdx) {
          victim = k;
          break;
        }
      }
      if (victim === null) return false;
      const img = cache.get(victim);
      if (img) {
        img.onload = null;
        img.onerror = null;
        img.src = "";
      }
      cache.delete(victim);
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
      id: `bridge:${basePath}`,
      kind: "bridge",
      getBytes,
      getCount: () => cache.size,
      isVisible: () => visibleRef.current,
      evictOne: () => evictOne(Math.round(progRef.current * (frameCount - 1))),
    });

    const evict = (protect: number) => {
      while (cache.size > maxCache) {
        if (!evictOne(protect)) break;
      }
      enforceGlobalAnimationBudget(maxDecodedBytes, `bridge:${basePath}`);
    };

    const load = (idx: number, center: number) => {
      if (cancelled || idx < 0 || idx >= frameCount) return;
      if (cache.has(idx) || inFlight.has(idx)) return;
      inFlight.add(idx);
      const img = new Image();
      img.decoding = "async";
      img.src = `${basePath}/frame_${pad4(idx)}.webp`;
      const done = () => {
        inFlight.delete(idx);
        if (cancelled) {
          img.src = "";
          return;
        }
        cache.set(idx, img);
        evict(center);
        setHasFrame(true);
        if (idx === Math.round(progRef.current * (frameCount - 1)) || lastDrawnIdx === -1) {
          lastDrawnIdx = -1;
        }
      };
      img.onload = () => {
        if (typeof img.decode === "function") img.decode().then(done, done);
        else done();
      };
      img.onerror = () => inFlight.delete(idx);
    };

    let lastPrefetchDir: 1 | -1 = 1;

    const prefetch = (center: number, prevCenter: number) => {
      const lastIdx = frameCount - 1;
      if (prevCenter !== -1 && center !== prevCenter) {
        lastPrefetchDir = center > prevCenter ? 1 : -1;
      }
      // Always warm active frame + both boundary frames first so rapid forward/reverse flicks never stall
      load(center, center);
      load(0, center);
      load(lastIdx, center);
      for (const off of prefetchOffsets) {
        if (inFlight.size >= maxConcurrentRequests) break;
        if (cache.size + inFlight.size >= maxCache + 4) break;
        load(center + off * lastPrefetchDir, center);
      }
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

    prefetch(Math.max(0, Math.min(frameCount - 1, Math.round(progRef.current * (frameCount - 1)))), -1);

    const minFrameMs = targetFps > 0 ? 1000 / targetFps : 0;
    let lastTickMs = 0;

    const tick = (nowMs: number) => {
      if (cancelled) return;
      raf = requestAnimationFrame(tick);
      if (minFrameMs > 0 && nowMs - lastTickMs < minFrameMs - 1) return;
      lastTickMs = nowMs;
      const target = Math.max(0, Math.min(frameCount - 1, Math.round(progRef.current * (frameCount - 1))));
      if (target !== lastTargetIdx) {
        const prevTarget = lastTargetIdx;
        lastTargetIdx = target;
        prefetch(target, prevTarget);
      }
      // Skip expensive drawImage work completely while this bridge is hidden (preload-only)
      if (!visibleRef.current) return;
      let img = cache.get(target);
      let drawn = target;
      if (!img) {
        let best = -1;
        let dist = Infinity;
        for (const k of cache.keys()) {
          const d = Math.abs(k - target);
          if (d < dist) {
            dist = d;
            best = k;
          }
        }
        if (best !== -1) {
          img = cache.get(best);
          drawn = best;
        }
      }
      if (img && drawn !== lastDrawnIdx) {
        if (drawn === target) recordCacheHit();
        else recordCacheMiss();
        const workStart = performance.now();
        const cw = canvas.clientWidth || window.innerWidth;
        const ch = canvas.clientHeight || window.innerHeight;
        const iw = img.naturalWidth || 1920;
        const ih = img.naturalHeight || 1080;
        const scale = Math.max(cw / iw, ch / ih);
        const dw = iw * scale;
        const dh = ih * scale;
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#050507";
        ctx.fillRect(0, 0, cw, ch);
        ctx.drawImage(img, (cw - dw) * 0.5, (ch - dh) * 0.5, dw, dh);
        recordRenderedFrame(performance.now() - workStart, nowMs);
        lastDrawnIdx = drawn;
      }
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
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
  }, [basePath, frameCount, maxCache, maxCanvasDpr, maxConcurrentRequests, maxDecodedBytes, prefetchOffsets, preload, targetFps]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[16] h-full w-full"
      style={{
        opacity: visible && hasFrame ? 1 : 0,
        visibility: visible && hasFrame ? "visible" : "hidden",
      }}
    />
  );
}
