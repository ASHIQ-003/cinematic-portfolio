export type PerformanceTier = "desktop" | "mobile" | "low-power";

export interface PerformanceProfile {
  tier: PerformanceTier;
  /** Use 960x540 mobile WebP sequences instead of 1920x1080 desktop masters */
  useMobileAssets: boolean;
  /** WebGL devicePixelRatio cap */
  maxPixelRatio: number;
  /** Max decoded bitmaps retained per active bridge overlay */
  maxCachePerBridge: number;
  /** Shared decoded bitmap cap across ALL mounted transition bridges combined */
  globalBridgeBudget: number;
  /** Max decoded bitmaps retained for the 720-frame About Me sequence */
  aboutMaxCache: number;
  /** Prefetch window around the active frame inside TransitionBridgeOverlay */
  prefetchOffsets: number[];
}

const PROFILES: Record<PerformanceTier, PerformanceProfile> = {
  desktop: {
    tier: "desktop",
    useMobileAssets: false,
    maxPixelRatio: 1.5,
    maxCachePerBridge: 8,
    globalBridgeBudget: 16,
    aboutMaxCache: 12,
    prefetchOffsets: [1, -1, 2, -2, 3, -3, 4],
  },
  mobile: {
    tier: "mobile",
    useMobileAssets: true,
    maxPixelRatio: 1.25,
    maxCachePerBridge: 6,
    globalBridgeBudget: 10,
    aboutMaxCache: 8,
    prefetchOffsets: [1, -1, 2, -2],
  },
  "low-power": {
    tier: "low-power",
    useMobileAssets: true,
    maxPixelRatio: 1.0,
    maxCachePerBridge: 4,
    globalBridgeBudget: 6,
    aboutMaxCache: 6,
    prefetchOffsets: [1, -1],
  },
};

export function getProfileByTier(tier: PerformanceTier): PerformanceProfile {
  return PROFILES[tier];
}

export function detectInitialPerformanceProfile(): PerformanceProfile {
  if (typeof window === "undefined") return PROFILES.desktop;

  const vw = window.innerWidth;
  const isSmallScreen = vw < 768;
  const nav = navigator as Navigator & {
    deviceMemory?: number;
    connection?: { saveData?: boolean; effectiveType?: string };
  };
  const cores = typeof nav.hardwareConcurrency === "number" ? nav.hardwareConcurrency : 8;
  const mem = typeof nav.deviceMemory === "number" ? nav.deviceMemory : 8;
  const saveData = Boolean(nav.connection?.saveData);
  const slowNet =
    nav.connection?.effectiveType === "2g" ||
    nav.connection?.effectiveType === "slow-2g" ||
    nav.connection?.effectiveType === "3g";

  if (saveData || slowNet || mem <= 3 || cores <= 2) {
    return PROFILES["low-power"];
  }
  if (isSmallScreen || mem <= 4 || cores <= 4) {
    return PROFILES.mobile;
  }
  return PROFILES.desktop;
}
