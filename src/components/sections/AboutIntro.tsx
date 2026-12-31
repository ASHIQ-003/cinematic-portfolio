"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { PORTFOLIO } from "@/data/portfolio";

gsap.registerPlugin(ScrollTrigger);

export function AboutIntro() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const wordsRef = useRef<(HTMLSpanElement | null)[]>([]);
  const headingRef = useRef<HTMLDivElement | null>(null);

  const words = PORTFOLIO.intro.statement.split(" ");

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        headingRef.current,
        { y: 30, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.85,
          ease: "power4.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );

      // Scroll-scrubbed word-by-word opacity reveal matching reference 00:17–00:18
      const wordEls = wordsRef.current.filter(Boolean) as HTMLSpanElement[];
      if (wordEls.length > 0) {
        gsap.fromTo(
          wordEls,
          { opacity: 0.16 },
          {
            opacity: 1,
            stagger: 0.045,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top 72%",
              end: "center 48%",
              scrub: 0.6,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="relative border-t border-white/[0.08] bg-transparent pt-[clamp(4rem,8vw,7rem)] pb-[clamp(3rem,6.5vw,5rem)]"
    >
      <div className="site-container">
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Eyebrow + Monumental Metallic Intro */}
          <div ref={headingRef} className="lg:col-span-5">
            <p className="mb-3 font-mono text-[11px] tracking-[0.16em] text-zinc-500 uppercase">
              {PORTFOLIO.intro.eyebrow}
            </p>
            <h2 className="text-metallic font-display text-[clamp(3.4rem,8vw,6.8rem)] leading-[0.88] font-extrabold tracking-[-0.042em]">
              {PORTFOLIO.intro.heading}
            </h2>
            <p className="mt-6 max-w-xs font-mono text-[11px] leading-relaxed tracking-[0.06em] text-zinc-500 uppercase">
              {PORTFOLIO.identity.company}
              <br />
              HITS Chennai · 2024–2028
            </p>
          </div>

          {/* Right: Hairline-Bordered Dark Editorial Panel */}
          <div className="lg:col-span-7">
            <div className="rounded-[6px] border border-white/[0.12] bg-[#0a0a0a] p-6 sm:p-8 md:p-10">
              <p className="font-sans text-[clamp(1.08rem,1.55vw,1.42rem)] leading-[1.52] font-semibold tracking-[-0.015em] text-white">
                {words.map((word, i) => (
                  <span
                    key={`${word}-${i}`}
                    ref={(el) => {
                      wordsRef.current[i] = el;
                    }}
                    className="inline-block transition-none will-change-[opacity]"
                  >
                    {word}
                    {i < words.length - 1 ? "\u00A0" : ""}
                  </span>
                ))}
              </p>
            </div>
          </div>
        </div>

        {/* Dual-Row Seamless Opposing Marquee: THE STACK */}
        <div className="mt-[clamp(4rem,9vw,7rem)] border-t border-white/[0.08] pt-8">
          <p className="mb-6 font-mono text-[11px] tracking-[0.16em] text-zinc-500 uppercase">
            {PORTFOLIO.stack.eyebrow}
          </p>

          <div className="marquee-wrapper marquee-mask flex flex-col gap-3.5 overflow-hidden">
            {/* Row 1 */}
            <div className="marquee-track-left flex items-center gap-3 md:gap-4">
              {PORTFOLIO.stack.rowOne.map((tech, idx) => (
                <span
                  key={`r1-a-${idx}`}
                  className="flex shrink-0 items-center gap-2.5 rounded-[4px] border border-white/[0.1] bg-[#09090b] px-3.5 py-2 font-mono text-[11px] tracking-[0.06em] text-zinc-200 uppercase transition-colors hover:border-[#ff3b1d]/50 hover:text-white md:text-xs"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ff3b1d]" />
                  {tech}
                </span>
              ))}
              {PORTFOLIO.stack.rowOne.map((tech, idx) => (
                <span
                  key={`r1-b-${idx}`}
                  aria-hidden="true"
                  className="flex shrink-0 items-center gap-2.5 rounded-[4px] border border-white/[0.1] bg-[#09090b] px-3.5 py-2 font-mono text-[11px] tracking-[0.06em] text-zinc-200 uppercase transition-colors hover:border-[#ff3b1d]/50 hover:text-white motion-reduce:hidden md:text-xs"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ff3b1d]" />
                  {tech}
                </span>
              ))}
            </div>

            {/* Row 2 */}
            <div className="marquee-track-right flex items-center gap-3 md:gap-4">
              {PORTFOLIO.stack.rowTwo.map((tech, idx) => (
                <span
                  key={`r2-a-${idx}`}
                  className="flex shrink-0 items-center gap-2.5 rounded-[4px] border border-white/[0.08] bg-[#070709] px-3.5 py-2 font-mono text-[11px] tracking-[0.06em] text-zinc-400 uppercase transition-colors hover:border-white/30 hover:text-white md:text-xs"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
                  {tech}
                </span>
              ))}
              {PORTFOLIO.stack.rowTwo.map((tech, idx) => (
                <span
                  key={`r2-b-${idx}`}
                  aria-hidden="true"
                  className="flex shrink-0 items-center gap-2.5 rounded-[4px] border border-white/[0.08] bg-[#070709] px-3.5 py-2 font-mono text-[11px] tracking-[0.06em] text-zinc-400 uppercase transition-colors hover:border-white/30 hover:text-white motion-reduce:hidden md:text-xs"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-zinc-600" />
                  {tech}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
