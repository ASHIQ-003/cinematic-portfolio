type EvictCallback = () => boolean;

export type AnimationResourceKind = "about" | "bridge";

interface AnimationSlot {
  id: string;
  kind: AnimationResourceKind;
  getBytes: () => number;
  getCount: () => number;
  isVisible: () => boolean;
  evictOne: EvictCallback;
}

const slots = new Map<string, AnimationSlot>();

export function estimateImageDecodedBytes(img: HTMLImageElement, fallbackW = 960, fallbackH = 540): number {
  const w = img.naturalWidth || fallbackW;
  const h = img.naturalHeight || fallbackH;
  return w * h * 4;
}

export function registerAnimationSlot(slot: AnimationSlot): () => void {
  slots.set(slot.id, slot);
  return () => {
    slots.delete(slot.id);
  };
}

export function getTotalDecodedAnimationBytes(): number {
  let total = 0;
  for (const s of slots.values()) {
    total += s.getBytes();
  }
  return total;
}

export function getTotalDecodedAnimationFrames(): number {
  let total = 0;
  for (const s of slots.values()) {
    total += s.getCount();
  }
  return total;
}

/**
 * Unified byte-based decoded memory manager across About Me AND all 6 transition bridges.
 * Eviction order:
 *   1. Hidden / preload-only slots (never interrupts visible playback)
 *   2. Other non-active visible slots (rare)
 *   3. Active slot's non-protected LRU frame
 */
export function enforceGlobalAnimationBudget(maxDecodedBytes: number, activeId: string): void {
  let guard = 128;
  while (getTotalDecodedAnimationBytes() > maxDecodedBytes && guard-- > 0) {
    let evicted = false;

    for (const [id, slot] of slots.entries()) {
      if (id !== activeId && !slot.isVisible() && slot.getCount() > 0) {
        if (slot.evictOne()) {
          evicted = true;
          break;
        }
      }
    }
    if (evicted) continue;

    for (const [id, slot] of slots.entries()) {
      if (id !== activeId && slot.getCount() > 0) {
        if (slot.evictOne()) {
          evicted = true;
          break;
        }
      }
    }
    if (evicted) continue;

    const activeSlot = slots.get(activeId);
    if (activeSlot && activeSlot.evictOne()) {
      continue;
    }
    break;
  }
}
