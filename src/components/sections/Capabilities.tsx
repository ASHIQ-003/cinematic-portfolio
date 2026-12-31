"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowDownRight } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";

gsap.registerPlugin(ScrollTrigger);

export function Capabilities() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const headingRef = useRef<HTMLDivElement | null>(null);
  const rowsRef = useRef<(HTMLDivElement | null)[]>([]);
  const [expanded, setExpanded] = useState<string | null>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        headingRef.current,
        { y: 36, opacity: 0 },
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

      const els = rowsRef.current.filter(Boolean) as HTMLDivElement[];
      gsap.fromTo(
        els,
        { y: 22, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: {
            trigger: els[0],
            start: "top 85%",
            once: true,
          },
        }
      );
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="capabilities"
      ref={sectionRef}
      className="relative border-t border-white/[0.08] bg-transparent py-[clamp(4rem,8.5vw,7.2rem)]"
    >
      <div className="site-container">
        {/* Balanced header: concise editorial note left + monumental right-aligned WHAT I BUILD */}
        <div
          ref={headingRef}
          className="mb-[clamp(2.5rem,5vw,4rem)] flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <p className="max-w-xs font-mono text-[11px] leading-relaxed tracking-[0.12em] text-zinc-400 uppercase">
            Systems designed for imperfect data, real users, and production constraints.
          </p>

          <div className="flex flex-col items-start md:items-end">
            <p className="mb-3 font-mono text-[11px] tracking-[0.16em] text-zinc-500 uppercase">
              CORE DOMAINS · 01 — 05
            </p>
            <h2 className="text-metallic font-display text-[clamp(3rem,7.2vw,6.2rem)] leading-[0.88] font-extrabold tracking-[-0.042em] uppercase md:text-right">
              {PORTFOLIO.capabilities.headingLines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </h2>
          </div>
        </div>

        {/* Full-width hairline editorial rows */}
        <div className="border-t border-white/[0.12]">
          {PORTFOLIO.capabilities.items.map((item, idx) => {
            const isOpen = expanded === item.index;
            return (
              <div
                key={item.index}
                ref={(el) => {
                  rowsRef.current[idx] = el;
                }}
                className="group relative border-b border-white/[0.12] transition-colors duration-300 hover:border-white/30"
              >
                {/* GPU light-streak hover line */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-px origin-left scale-x-0 bg-gradient-to-r from-[#ff3b1d] via-[#ff7b66] to-transparent transition-transform duration-500 ease-out group-hover:scale-x-100"
                />
                <button
                  type="button"
                  onClick={() => setExpanded(isOpen ? null : item.index)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 py-6 text-left md:py-7"
                >
                  <div className="flex items-baseline gap-5 md:gap-10">
                    <span className="font-mono text-xs tracking-[0.1em] text-zinc-500 transition-colors group-hover:text-[#ff3b1d]">
                      {item.index}
                    </span>
                    <span className="font-display text-[clamp(1.05rem,2.1vw,1.72rem)] leading-[1.15] font-bold tracking-[-0.015em] text-white uppercase transition-transform duration-300 group-hover:translate-x-1.5">
                      {item.title}
                    </span>
                  </div>

                  <ArrowDownRight
                    size={20}
                    className={`shrink-0 text-[#ff3b1d] transition-transform duration-300 ${
                      isOpen ? "rotate-90" : "group-hover:translate-x-1 group-hover:translate-y-1"
                    }`}
                  />
                </button>

                {/* Expandable engineering detail */}
                <div
                  className={`grid transition-all duration-400 ease-out ${
                    isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="flex flex-col gap-4 pb-7 pl-9 md:flex-row md:items-end md:justify-between md:pl-[4.75rem]">
                      <p className="max-w-2xl font-sans text-sm leading-relaxed text-zinc-400 md:text-[15px]">
                        {item.description}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {item.tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-[3px] border border-white/[0.1] bg-[#0a0a0a] px-2.5 py-1 font-mono text-[10px] tracking-[0.08em] text-zinc-300 uppercase"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
