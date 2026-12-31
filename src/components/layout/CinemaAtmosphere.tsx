"use client";

import { useEffect, useRef } from "react";

interface Mote {
  x: number;
  y: number;
  z: number;
  r: number;
  vx: number;
  vy: number;
  ember: boolean;
  alpha: number;
}

/**
 * Persistent atmospheric depth layer (silver dust motes + rare vermilion embers)
 * that streaks subtly with scroll velocity — giving the entire page the feeling
 * of moving through a continuous directed film world.
 */
export function CinemaAtmosphere() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const count = w < 640 ? 36 : 75;
    const motes: Mote[] = Array.from({ length: count }, (_, i) => {
      const z = 0.25 + Math.random() * 0.75;
      return {
        x: Math.random() * w,
        y: Math.random() * h,
        z,
        r: (0.7 + Math.random() * 1.4) * z,
        vx: (Math.random() - 0.5) * 14 * z,
        vy: (-8 - Math.random() * 16) * z,
        ember: i % 9 === 0,
        alpha: 0.14 + Math.random() * 0.34,
      };
    });

    let lastScrollY = window.scrollY;
    let scrollVel = 0;
    const onScroll = () => {
      const cur = window.scrollY;
      scrollVel = Math.max(-90, Math.min(90, cur - lastScrollY));
      lastScrollY = cur;
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    let rafId = 0;
    let last = performance.now();

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (document.hidden) return;

      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;

      // Decay scroll velocity smoothly
      scrollVel *= 0.9;

      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx * dt;
        m.y += (m.vy - scrollVel * 1.8 * m.z) * dt;

        if (m.y < -12) m.y = h + 12;
        if (m.y > h + 12) m.y = -12;
        if (m.x < -12) m.x = w + 12;
        if (m.x > w + 12) m.x = -12;

        const streak = Math.min(18, Math.abs(scrollVel) * 0.25 * m.z);
        ctx.strokeStyle = m.ember
          ? `rgba(255, 59, 29, ${m.alpha * 1.2})`
          : `rgba(226, 232, 240, ${m.alpha})`;
        ctx.fillStyle = ctx.strokeStyle;

        if (streak > 1.5) {
          ctx.lineWidth = m.r * 1.1;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y);
          ctx.lineTo(m.x, m.y + (scrollVel > 0 ? streak : -streak));
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[1] opacity-80"
    />
  );
}
