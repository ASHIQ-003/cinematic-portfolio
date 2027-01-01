export type GpuTier = "high" | "balanced" | "constrained";
export type NetworkTier = "fast" | "moderate" | "slow";
export type MemoryTier = "generous" | "standard" | "tight";
export type AssetTier = "1080p" | "540p";

/** Independent GPU rendering budget — NEVER degraded by slow internet alone. */
export interface GpuBudget {
  tier: GpuTier;
  maxPixelRatio: number;
  particleScale: number;
  shadowQuality: "high" | "low";
}

/** Independent network streaming budget — controls resolution & prefetch only. */
export interface NetworkBudget {
  tier: NetworkTier;
  assetTier: AssetTier;
  prefetchOffsets: number[];
  maxConcurrentRequests: number;
}

/** Independent memory budget — byte-based decoded RGBA accounting across ALL sequences. */
export interface MemoryBudget {
  tier: MemoryTier;
  /** Shared decoded RGBA byte limit across About Me + all 6 transition bridges */
  maxDecodedBytes: number;
  /** Hard per-bridge frame cap (prevents a single seam starving others) */
  maxCachePerBridge: number;
  /** Hard About Me sequence frame cap */
  aboutMaxCache: number;
}

export interface AdaptiveBudgets {
  gpu: GpuBudget;
  network: NetworkBudget;
  memory: MemoryBudget;
}

const MB = 1024 * 1024;

export const GPU_BUDGETS: Record<GpuTier, GpuBudget> = {
  high: {
    tier: "high",
    maxPixelRatio: 1.5,
    particleScale: 1.0,
    shadowQuality: "high",
  },
  balanced: {
    tier: "balanced",
    maxPixelRatio: 1.25,
    particleScale: 0.72,
    shadowQuality: "low",
  },
  constrained: {
    tier: "constrained",
    maxPixelRatio: 1.0,
    particleScale: 0.45,
    shadowQuality: "low",
  },
};

export const NETWORK_BUDGETS: Record<NetworkTier, NetworkBudget> = {
  fast: {
    tier: "fast",
    assetTier: "1080p",
    prefetchOffsets: [1, 2, 3, -1, 4, -2, -3],
    maxConcurrentRequests: 4,
  },
  moderate: {
    tier: "moderate",
    assetTier: "540p",
    prefetchOffsets: [1, 2, -1, -2],
    maxConcurrentRequests: 3,
  },
  slow: {
    tier: "slow",
    assetTier: "540p",
    prefetchOffsets: [1, -1],
    maxConcurrentRequests: 2,
  },
};

export const MEMORY_BUDGETS: Record<MemoryTier, MemoryBudget> = {
  generous: {
    tier: "generous",
    // ~240 MB total decoded RGBA across About Me + active/preloaded bridges (~29 1080p frames)
    maxDecodedBytes: 240 * MB,
    maxCachePerBridge: 8,
    aboutMaxCache: 12,
  },
  standard: {
    tier: "standard",
    // ~64 MB total decoded RGBA (~31 540p frames) — huge headroom on 4-GB mid-range phones
    maxDecodedBytes: 64 * MB,
    maxCachePerBridge: 6,
    aboutMaxCache: 8,
  },
  tight: {
    tier: "tight",
    // ~32 MB total decoded RGBA (~15 540p frames) — safe for low-RAM devices
    maxDecodedBytes: 32 * MB,
    maxCachePerBridge: 4,
    aboutMaxCache: 6,
  },
};

export function detectInitialBudgets(): AdaptiveBudgets {
  if (typeof window === "undefined") {
    return {
      gpu: GPU_BUDGETS.high,
      network: NETWORK_BUDGETS.fast,
      memory: MEMORY_BUDGETS.generous,
    };
  }

  const vw = window.innerWidth;
  const isSmallViewport = vw < 768;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string; downlink?: number };
  };
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 8;
  const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : null; // undefined on iOS Safari
  const conn = nav.connection;
  const saveData = Boolean(conn?.saveData);
  const eff = conn?.effectiveType;
  const downlink = typeof conn?.downlink === "number" ? conn.downlink : null;

  // 1) Independent GPU budget (ignores network speed completely!)
  let gpuTier: GpuTier = "high";
  if ((mem !== null && mem <= 2) || cores <= 2) {
    gpuTier = "constrained";
  } else if (isSmallViewport || cores <= 4 || (mem !== null && mem <= 4)) {
    gpuTier = "balanced";
  }

  // 2) Independent Network budget (ignores GPU power!)
  let netTier: NetworkTier = "fast";
  if (saveData || eff === "slow-2g" || eff === "2g" || eff === "3g" || (downlink !== null && downlink < 1.8)) {
    netTier = "slow";
  } else if (isSmallViewport || (downlink !== null && downlink < 5.0)) {
    netTier = "moderate";
  }

  // 3) Independent Memory budget (safe iOS Safari fallback when deviceMemory is missing)
  let memTier: MemoryTier = "generous";
  if ((mem !== null && mem <= 3) || saveData) {
    memTier = "tight";
  } else if (isSmallViewport || (mem !== null && mem <= 4) || cores <= 4) {
    memTier = "standard";
  }

  // Asset resolution selection honors both network and memory without dual-downloading
  const assetTier: AssetTier =
    netTier === "fast" && memTier === "generous" && !isSmallViewport ? "1080p" : "540p";

  return {
    gpu: GPU_BUDGETS[gpuTier],
    network: { ...NETWORK_BUDGETS[netTier], assetTier },
    memory: MEMORY_BUDGETS[memTier],
  };
}
