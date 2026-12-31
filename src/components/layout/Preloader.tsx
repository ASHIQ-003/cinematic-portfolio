"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

interface PreloaderProps {
  onComplete: () => void;
}

const ASHIQ_CHARS = ["A", "S", "H", "I", "Q"];
const PORTFOLIO_CHARS = ["P", "O", "R", "T", "F", "O", "L", "I", "O"];

/**
 * Pure GPU-composited kinetic spine morph:
 * DOT -> ! -> glides into the "I" of ASHIQ -> "I" glides into the "I" of PORTFOLIO.
 */
export function Preloader({ onComplete }: PreloaderProps) {
  const [hidden, setHidden] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const stemRef = useRef<HTMLDivElement | null>(null);
  const travelingIRef = useRef<HTMLSpanElement | null>(null);

  const ashiqRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const portRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const ashiqEls = ashiqRefs.current.filter(Boolean) as HTMLSpanElement[];
      const portEls = portRefs.current.filter(Boolean) as HTMLSpanElement[];
      const ashiqI = ashiqRefs.current[3];
      const portI = portRefs.current[7];
      const traveler = travelingIRef.current;

      if (!ashiqI || !portI || !traveler) return;

      // Measure exact horizontal centers relative to viewport center for sub-pixel alignment
      const cx = window.innerWidth / 2;
      const ashiqRect = ashiqI.getBoundingClientRect();
      const portRect = portI.getBoundingClientRect();
      const ashiqIX = ashiqRect.left + ashiqRect.width / 2 - cx;
      const portIX = portRect.left + portRect.width / 2 - cx;

      const ashiqOthers = ashiqEls.filter((_, idx) => idx !== 3);
      const portOthers = portEls.filter((_, idx) => idx !== 7);

      const tl = gsap.timeline({
        onComplete: () => {
          onComplete();
          setHidden(true);
        },
      });

      // 1. Spotlight + dot drop at center
      tl.fromTo(
        glowRef.current,
        { opacity: 0, scale: 0.78 },
        { opacity: 1, scale: 1, duration: 0.34, ease: "power2.out" }
      )
        .fromTo(
          dotRef.current,
          { scale: 0, opacity: 0, y: -14 },
          { scale: 1, opacity: 1, y: 0, duration: 0.26, ease: "back.out(2)" },
          "-=0.18"
        )
        // 2. Dot stretches into tilted !
        .fromTo(
          stemRef.current,
          { scaleY: 0, opacity: 0, rotate: -9, transformOrigin: "bottom center" },
          { scaleY: 1, opacity: 1, rotate: -9, duration: 0.28, ease: "expo.out" }
        )
        // 3. ! straightens upright and glides to the exact "I" position of ASHIQ
        .to(dotRef.current, {
          scale: 0,
          opacity: 0,
          duration: 0.22,
          ease: "power2.in",
        })
        .to(
          stemRef.current,
          {
            rotate: 0,
            x: ashiqIX,
            scaleY: 1.05,
            duration: 0.36,
            ease: "expo.inOut",
          },
          "<"
        )
        // Swap stem cleanly into the crisp metallic traveling "I"
        .set(traveler, { x: ashiqIX, opacity: 1 })
        .set(stemRef.current, { opacity: 0 })
        // 4. "A S H" and "Q" emerge smoothly around the "I"
        .fromTo(
          ashiqOthers,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.42,
            stagger: 0.03,
            ease: "expo.out",
          },
          "-=0.05"
        )
        // Hold ASHIQ briefly
        .to({}, { duration: 0.28 })
        // 5. "A S H" and "Q" exit while the "I" stays and glides into the "I" of PORTFOLIO!
        .to(ashiqOthers, {
          yPercent: -105,
          opacity: 0,
          duration: 0.34,
          stagger: 0.02,
          ease: "expo.in",
        })
        .to(
          traveler,
          {
            x: portIX,
            duration: 0.46,
            ease: "expo.inOut",
          },
          "-=0.14"
        )
        // 6. "P O R T F O L" and "O" reveal around the landed "I"
        .fromTo(
          portOthers,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.44,
            stagger: 0.022,
            ease: "expo.out",
          },
          "-=0.22"
        )
        // Hold PORTFOLIO briefly, then fade Preloader out so Hero portrait sweeps in
        .to({}, { duration: 0.2 })
        .to(rootRef.current, {
          opacity: 0,
          duration: 0.34,
          ease: "power2.out",
        });
    }, rootRef);

    return () => ctx.revert();
  }, [onComplete]);

  if (hidden) return null;

  return (
    <div
      ref={rootRef}
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-black"
    >
      <div
        ref={glowRef}
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full opacity-0 md:h-[520px] md:w-[520px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.03) 42%, rgba(0,0,0,0) 70%)",
        }}
      />

      <div className="relative flex items-center justify-center">
        {/* Exclamation stem */}
        <div
          ref={stemRef}
          className="absolute bottom-[calc(50%+6px)] h-12 w-[12px] rounded-[2px] bg-white opacity-0 will-change-transform md:h-16 md:w-[15px]"
        />

        {/* Kinetic dot */}
        <div
          ref={dotRef}
          className="absolute h-3.5 w-3.5 rounded-full bg-white opacity-0 will-change-transform md:h-4 md:w-4"
        />

        {/* Persistent traveling "I" spine shared between ASHIQ and PORTFOLIO */}
        <span
          ref={travelerRefWrapper(travelingIRef)}
          className="text-metallic pointer-events-none absolute font-display text-[clamp(3.1rem,11.5vw,9.8rem)] leading-none font-extrabold tracking-[-0.045em] uppercase opacity-0 will-change-transform"
        >
          I
        </span>

        {/* ASHIQ character row ("I" hidden — rendered by persistent traveler) */}
        <div className="flex overflow-hidden py-1">
          {ASHIQ_CHARS.map((ch, i) => (
            <span
              key={`a-${i}`}
              ref={(el) => {
                ashiqRefs.current[i] = el;
              }}
              className="text-metallic inline-block font-display text-[clamp(3.1rem,11.5vw,9.8rem)] leading-none font-extrabold tracking-[-0.045em] uppercase opacity-0 will-change-transform"
            >
              {ch}
            </span>
          ))}
        </div>

        {/* PORTFOLIO character row ("I" hidden — rendered by persistent traveler) */}
        <div className="pointer-events-none absolute flex overflow-hidden py-1">
          {PORTFOLIO_CHARS.map((ch, i) => (
            <span
              key={`p-${i}`}
              ref={(el) => {
                portRefs.current[i] = el;
              }}
              className="text-metallic inline-block font-display text-[clamp(3.1rem,11.5vw,9.8rem)] leading-none font-extrabold tracking-[-0.045em] uppercase opacity-0 will-change-transform"
            >
              {ch}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function travelerRefWrapper(
  ref: React.MutableRefObject<HTMLSpanElement | null>
) {
  return (el: HTMLSpanElement | null) => {
    ref.current = el;
  };
}
