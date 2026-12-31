"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

interface ChapterMarkerProps {
  act: string;
  label: string;
}

/**
 * Theatrical anime/film chapter transition divider with a vermilion light-streak sweep.
 */
export function ChapterMarker({ act, label }: ChapterMarkerProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const streakRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        streakRef.current,
        { scaleX: 0, opacity: 0.2, transformOrigin: "left center" },
        {
          scaleX: 1,
          opacity: 1,
          duration: 0.9,
          ease: "expo.out",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top 88%",
            once: true,
          },
        }
      );

      gsap.fromTo(
        textRef.current,
        { y: 10, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.6,
          delay: 0.15,
          ease: "power3.out",
          scrollTrigger: {
            trigger: rootRef.current,
            start: "top 88%",
            once: true,
          },
        }
      );
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={rootRef} className="site-container relative z-10 py-3">
      <div className="relative h-px w-full overflow-hidden bg-white/[0.08]">
        <div
          ref={streakRef}
          className="h-full w-40 bg-gradient-to-r from-[#ff3b1d] via-[#ff7b66] to-transparent"
        />
      </div>
      <div
        ref={textRef}
        className="mt-2.5 flex items-center justify-between font-mono text-[9px] tracking-[0.2em] text-zinc-500 uppercase"
      >
        <span className="text-[#ff3b1d]">{act}</span>
        <span>{label}</span>
      </div>
    </div>
  );
}
