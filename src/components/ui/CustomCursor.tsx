"use client";

import { useEffect, useRef } from "react";

/**
 * Lightweight GPU-only (transform: translate3d) magnetic cursor ring for desktop fine pointers.
 */
export function CustomCursor() {
  const ringRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const isFine = window.matchMedia("(pointer: fine)").matches;
    if (!isFine) return;

    const ring = ringRef.current;
    if (!ring) return;

    let tx = -100;
    let ty = -100;
    let cx = -100;
    let cy = -100;
    let scale = 1;
    let targetScale = 1;
    let visible = false;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      tx = e.clientX;
      ty = e.clientY;
      if (!visible) {
        visible = true;
        cx = tx;
        cy = ty;
        ring.style.opacity = "1";
      }
      const target = e.target as HTMLElement | null;
      const interactive = target?.closest("a, button, canvas");
      targetScale = interactive ? 1.85 : 1;
    };

    const onLeave = () => {
      visible = false;
      ring.style.opacity = "0";
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!visible || document.hidden) return;
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      scale += (targetScale - scale) * 0.16;
      ring.style.transform = `translate3d(${cx - 14}px, ${cy - 14}px, 0) scale(${scale})`;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={ringRef}
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[80] hidden h-7 w-7 rounded-full border border-white/35 opacity-0 mix-blend-difference transition-opacity duration-300 md:block"
    />
  );
}
