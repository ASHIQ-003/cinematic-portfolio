"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDown, ArrowUpRight } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import { HeroParticles } from "./HeroParticles";
import { ErrorBoundary } from "@/components/ui/ErrorBoundary";
import { useSmoothScroll } from "@/components/layout/SmoothScroll";

gsap.registerPlugin(ScrollTrigger);

const ASHIQ_CHARS = ["A", "S", "H", "I", "Q"];
const PORTFOLIO_CHARS = ["P", "O", "R", "T", "F", "O", "L", "I", "O"];

export function Hero({ onIntroDone }: { onIntroDone: () => void }) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const glowRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const stemRef = useRef<HTMLDivElement | null>(null);
  const travelingIRef = useRef<HTMLSpanElement | null>(null);
  const ashiqRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const portRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const wordmarkStageRef = useRef<HTMLDivElement | null>(null);
  const vermilionOverlayRef = useRef<HTMLDivElement | null>(null);

  const identityColRef = useRef<HTMLDivElement | null>(null);
  const scrollHintRef = useRef<HTMLButtonElement | null>(null);

  const assemblyProgressRef = useRef(0);
  const scrollScatterRef = useRef(0);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    const ctx = gsap.context(() => {
      const ashiqEls = ashiqRefs.current.filter(Boolean) as HTMLSpanElement[];
      const portEls = portRefs.current.filter(Boolean) as HTMLSpanElement[];
      const ashiqI = ashiqRefs.current[3];
      const portI = portRefs.current[7];
      const traveler = travelingIRef.current;

      if (!ashiqI || !portI || !traveler || !wordmarkStageRef.current) return;

      const cx = window.innerWidth / 2;
      const ashiqRect = ashiqI.getBoundingClientRect();
      const portRect = portI.getBoundingClientRect();
      const ashiqIX = ashiqRect.left + ashiqRect.width / 2 - cx;
      const portIX = portRect.left + portRect.width / 2 - cx;

      // Exact physical vertical delta from viewport center -> upper Hero backdrop (top ~15%)
      const stageRect = wordmarkStageRef.current.getBoundingClientRect();
      const targetTopY = window.innerHeight * 0.13;
      const riseY = targetTopY - stageRect.top;

      const ashiqOthers = ashiqEls.filter((_, idx) => idx !== 3);
      const portOthers = portEls.filter((_, idx) => idx !== 7);

      // ONE CONTINUOUS SHOT (0s -> 6.6s):
      // DOT -> ! -> ASHIQ -> I -> PORTFOLIO -> physically rises into upper backdrop -> Portrait occludes -> Name reveals below
      const tl = gsap.timeline();

      // 00:00–00:01: Glowing dot stretches into !
      tl.fromTo(
        glowRef.current,
        { opacity: 0, scale: 0.75 },
        { opacity: 1, scale: 1, duration: 0.38, ease: "power2.out" }
      )
        .fromTo(
          dotRef.current,
          { scale: 0, opacity: 0, y: -12 },
          { scale: 1, opacity: 1, y: 0, duration: 0.26, ease: "back.out(2)" },
          "-=0.18"
        )
        .fromTo(
          stemRef.current,
          { scaleY: 0, opacity: 0, rotate: -9, transformOrigin: "bottom center" },
          { scaleY: 1, opacity: 1, rotate: -9, duration: 0.28, ease: "expo.out" }
        )
        // 00:01–00:03: ! glides into the I of ASHIQ, surrounding letters emerge
        .to(dotRef.current, {
          scale: 0,
          opacity: 0,
          duration: 0.2,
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
        .set(traveler, { x: ashiqIX, opacity: 1 })
        .set(stemRef.current, { opacity: 0 })
        .fromTo(
          ashiqOthers,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.4,
            stagger: 0.03,
            ease: "expo.out",
          },
          "-=0.05"
        )
        .to({}, { duration: 0.24 })
        // 00:03–00:04: Surrounding letters retract, leaving I anchored
        .to(ashiqOthers, {
          yPercent: -105,
          opacity: 0,
          duration: 0.34,
          stagger: 0.02,
          ease: "expo.in",
        })
        // 00:04–00:05: Same I glides into PORTFOLIO & letters expand from either side
        .to(
          traveler,
          {
            x: portIX,
            duration: 0.44,
            ease: "expo.inOut",
          },
          "-=0.12"
        )
        .fromTo(
          portOthers,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.45,
            stagger: 0.022,
            ease: "expo.out",
          },
          "-=0.2"
        )
        // Lock PORTFOLIO's own I in place and hide traveling spine so resize never misaligns
        .set(portI, { opacity: 1 })
        .set(traveler, { opacity: 0 })
        // 00:05–00:08: Continuous physical camera move — PORTFOLIO rises into upper backdrop & shifts vermilion
        .to(
          wordmarkStageRef.current,
          {
            y: riseY,
            duration: 1.15,
            ease: "power3.inOut",
          },
          "+=0.14"
        )
        .to(
          vermilionOverlayRef.current,
          {
            opacity: 1,
            duration: 1.15,
            ease: "power2.inOut",
          },
          "<+=0.1"
        )
        // Portrait assembles from particles IN FRONT of PORTFOLIO -> resolves into opaque cutout occluding PORTFOLIO
        .fromTo(
          assemblyProgressRef,
          { current: 0 },
          {
            current: 1,
            duration: 2.0,
            ease: "power2.out",
            onStart: () => onIntroDone(),
          },
          "<+=0.1"
        )
        // Unobstructed left-column identity enters cleanly BELOW the PORTFOLIO baseline
        .fromTo(
          identityColRef.current,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.75, ease: "power3.out" },
          "-=1.1"
        )
        .fromTo(
          scrollHintRef.current,
          { opacity: 0, y: -8 },
          { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" },
          "-=0.5"
        );

      // Scroll-driven particle explosion & parallax wordmark lift
      ScrollTrigger.create({
        trigger: sectionRef.current,
        start: "top top",
        end: "bottom top",
        scrub: 0.55,
        onUpdate: (self) => {
          scrollScatterRef.current = self.progress;
        },
      });

      gsap.to(wordmarkStageRef.current, {
        y: riseY - 120,
        opacity: 0.15,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 0.5,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [onIntroDone]);

  return (
    <section
      id="home"
      ref={sectionRef}
      className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-hidden bg-black pt-20 pb-8 md:pb-12"
    >
      {/* Subtle atmospheric spotlight */}
      <div
        ref={glowRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0 md:h-[620px] md:w-[620px]"
        style={{
          background:
            "radial-gradient(circle, rgba(255,59,29,0.07) 0%, rgba(255,255,255,0.03) 42%, rgba(0,0,0,0) 72%)",
        }}
      />

      {/* Layer 2 (Background): Monumental PORTFOLIO wordmark rising to upper viewport */}
      <div
        ref={wordmarkStageRef}
        className="pointer-events-none absolute inset-x-0 top-1/2 z-[2] flex -translate-y-1/2 items-center justify-center will-change-transform select-none"
      >
        <div className="relative flex items-center justify-center">
          <div
            ref={stemRef}
            className="absolute bottom-[calc(50%+6px)] h-12 w-[12px] rounded-[2px] bg-white opacity-0 will-change-transform md:h-16 md:w-[15px]"
          />
          <div
            ref={dotRef}
            className="absolute h-3.5 w-3.5 rounded-full bg-white opacity-0 will-change-transform md:h-4 md:w-4"
          />

          <span
            ref={(el) => {
              travelingIRef.current = el;
            }}
            className="text-metallic pointer-events-none absolute font-display text-[clamp(3.2rem,14.8vw,13.6rem)] leading-none font-extrabold tracking-[-0.048em] uppercase opacity-0 will-change-transform"
          >
            I
          </span>

          <div className="flex overflow-hidden py-1">
            {ASHIQ_CHARS.map((ch, i) => (
              <span
                key={`a-${i}`}
                ref={(el) => {
                  ashiqRefs.current[i] = el;
                }}
                className="text-metallic inline-block font-display text-[clamp(3.2rem,14.8vw,13.6rem)] leading-none font-extrabold tracking-[-0.048em] uppercase opacity-0 will-change-transform"
              >
                {ch}
              </span>
            ))}
          </div>

          <div className="pointer-events-none absolute flex overflow-hidden py-1">
            {PORTFOLIO_CHARS.map((ch, i) => (
              <span
                key={`p-${i}`}
                ref={(el) => {
                  portRefs.current[i] = el;
                }}
                className="text-metallic inline-block font-display text-[clamp(3.2rem,14.8vw,13.6rem)] leading-none font-extrabold tracking-[-0.048em] uppercase opacity-0 will-change-transform"
              >
                {ch}
              </span>
            ))}
          </div>

          <div
            ref={vermilionOverlayRef}
            aria-hidden="true"
            className="pointer-events-none absolute flex py-1 opacity-0"
          >
            {PORTFOLIO_CHARS.map((ch, i) => (
              <span
                key={`pv-${i}`}
                className="inline-block font-display text-[clamp(3.2rem,14.8vw,13.6rem)] leading-none font-extrabold tracking-[-0.048em] uppercase"
                style={{
                  background:
                    "linear-gradient(180deg, #FF563A 0%, #FF3B1D 48%, #7F1507 100%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                }}
              >
                {ch}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Layer 6 (Middle-ground / Foreground Right): Opaque Portrait sitting IN FRONT OF PORTFOLIO */}
      <div className="relative z-[6] h-[54svh] w-full md:absolute md:inset-0 md:h-full">
        <ErrorBoundary
          fallback={
            <div className="pointer-events-none flex h-full items-end justify-end pr-8">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/portrait-cutout.png"
                alt="Portrait of Ashiq Rahman S"
                className="h-[76svh] w-auto object-contain"
              />
            </div>
          }
        >
          <HeroParticles
            assemblyProgressRef={assemblyProgressRef}
            scrollScatterRef={scrollScatterRef}
          />
        </ErrorBoundary>
      </div>

      {/* Layer 8 (Foreground Lower-Left): Unobstructed Personal Identity strictly below PORTFOLIO */}
      <div className="site-container relative z-[8] mt-auto flex items-end justify-between gap-6">
        <div ref={identityColRef} className="max-w-lg opacity-0">
          <p className="mb-2 font-mono text-[11px] tracking-[0.16em] text-zinc-400 uppercase">
            Hello, I&apos;m
          </p>
          <h1 className="font-display text-[clamp(2.5rem,5.2vw,4.6rem)] leading-[0.88] font-extrabold tracking-[-0.04em] text-white uppercase">
            ASHIQ
            <br />
            RAHMAN S.
          </h1>
          <p className="mt-3 font-mono text-xs tracking-[0.14em] text-[#ff3b1d] uppercase">
            {PORTFOLIO.identity.heroSubtitle}
          </p>
          <p className="mt-3 max-w-md font-sans text-sm leading-relaxed text-zinc-300">
            Building intelligent systems that solve meaningful real-world problems—from QueueFree healthcare infrastructure to applied ML and computer vision.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => scrollTo("#projects")}
              className="inline-flex items-center gap-2 rounded-full bg-[#ff3b1d] px-5 py-2.5 font-mono text-[11px] font-medium tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#ff563a]"
            >
              Explore Work
              <ArrowUpRight size={14} />
            </button>
            <button
              type="button"
              onClick={() => scrollTo("#contact")}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-black/75 px-5 py-2.5 font-mono text-[11px] tracking-[0.08em] text-white uppercase transition-colors hover:border-white/50"
            >
              Contact
            </button>
          </div>
        </div>

        <button
          ref={scrollHintRef}
          type="button"
          onClick={() => scrollTo("#about")}
          aria-label="Scroll to About section"
          className="group hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-black/60 text-zinc-300 opacity-0 transition-colors hover:border-[#ff3b1d] hover:text-[#ff3b1d] md:inline-flex"
        >
          <ArrowDown
            size={16}
            className="transition-transform duration-300 group-hover:translate-y-0.5"
          />
        </button>
      </div>
    </section>
  );
}
