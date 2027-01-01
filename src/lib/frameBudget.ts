type EvictCallback = () => boolean;

interface BridgeSlot {
  id: string;
  getSize: () => number;
  isVisible: () => boolean;
  evictOne: EvictCallback;
}

const slots = new Map<string, BridgeSlot>();

export function registerBridgeSlot(slot: BridgeSlot): () => void {
  slots.set(slot.id, slot);
  return () => {
    slots.delete(slot.id);
  };
}

export function getTotalDecodedBridgeFrames(): number {
  let total = 0;
  for (const s of slots.values()) {
    total += s.getSize();
  }
  return total;
}

/**
 * Enforces a strict shared decoded-bitmap budget across ALL mounted TransitionBridgeOverlay
 * instances. Always evicts from non-visible bridges first so the active seam never flickers.
 */
export function enforceGlobalBridgeBudget(globalBudget: number, activeId: string): void {
  let guard = 64;
  while (getTotalDecodedBridgeFrames() > globalBudget && guard-- > 0) {
    let evicted = false;
    // Pass 1: Evict from hidden (preload-only) bridges first
    for (const [id, slot] of slots.entries()) {
      if (id !== activeId && !slot.isVisible() && slot.getSize() > 0) {
        if (slot.evictOne()) {
          evicted = true;
          break;
        }
      }
    }
    if (evicted) continue;
    // Pass 2: Evict from any other bridge with frames beyond boundary pair
    for (const [id, slot] of slots.entries()) {
      if (id !== activeId && slot.getSize() > 0) {
        if (slot.evictOne()) {
          evicted = true;
          break;
        }
      }
    }
    if (evicted) continue;
    // Pass 3: Finally trim active bridge if still over budget
    const activeSlot = slots.get(activeId);
    if (activeSlot && activeSlot.evictOne()) {
      continue;
    }
    break;
  }
}
