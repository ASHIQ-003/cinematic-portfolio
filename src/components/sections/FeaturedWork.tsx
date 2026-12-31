"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUpRight } from "lucide-react";
import { PORTFOLIO, type ProjectItem } from "@/data/portfolio";
import { ProjectVisual } from "./ProjectVisuals";

gsap.registerPlugin(ScrollTrigger);

const PROJECTS: readonly ProjectItem[] = PORTFOLIO.projects;

export function FeaturedWork() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const headingRef = useRef<HTMLDivElement | null>(null);
  const rowsRef = useRef<(HTMLElement | null)[]>([]);
  const journeyRowsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.fromTo(
        headingRef.current,
        { y: 36, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.9,
          ease: "power4.out",
          scrollTrigger: {
            trigger: sectionRef.current,
            start: "top 80%",
            once: true,
          },
        }
      );

      rowsRef.current.forEach((row, idx) => {
        if (!row) return;
        const visual = row.querySelector("[data-parallax]");
        gsap.fromTo(
          row,
          { y: 38, opacity: 0, scale: 0.97 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.85,
            ease: "power4.out",
            scrollTrigger: {
              trigger: row,
              start: "top 86%",
              once: true,
            },
          }
        );

        if (visual) {
          gsap.fromTo(
            visual,
            { yPercent: -4, rotateY: idx % 2 === 0 ? 5 : -5 },
            {
              yPercent: 4,
              rotateY: 0,
              ease: "none",
              scrollTrigger: {
                trigger: row,
                start: "top bottom",
                end: "center center",
                scrub: 0.6,
              },
            }
          );
        }
      });
      const jRows = journeyRowsRef.current.filter(Boolean) as HTMLDivElement[];
      if (jRows.length > 0) {
        gsap.fromTo(
          jRows,
          { y: 20, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: "power3.out",
            scrollTrigger: {
              trigger: jRows[0],
              start: "top 88%",
              once: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="projects"
      ref={sectionRef}
      className="relative border-t border-white/[0.08] bg-transparent py-[clamp(4rem,8.5vw,7.2rem)]"
    >
      <div className="site-container">
        {/* Top-left monumental heading matching reference 00:24 */}
        <div ref={headingRef} className="mb-[clamp(3.5rem,7vw,6.5rem)]">
          <p className="mb-3 font-mono text-[11px] tracking-[0.16em] text-zinc-500 uppercase">
            {PORTFOLIO.projectsSection.eyebrow}
          </p>
          <h2 className="text-metallic font-display text-[clamp(3rem,7.2vw,6.2rem)] leading-[0.88] font-extrabold tracking-[-0.042em] uppercase">
            {PORTFOLIO.projectsSection.headingLines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h2>
        </div>

        {/* Alternating Asymmetric Zigzag Showcases (zero card grids) */}
        <div className="flex flex-col gap-[clamp(4.5rem,9vw,8.5rem)]">
          {PROJECTS.map((project, idx) => {
            const visualFirst = idx % 2 === 0;
            return (
              <article
                key={project.id}
                ref={(el) => {
                  rowsRef.current[idx] = el;
                }}
                className={`grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-14 ${
                  project.featured
                    ? "border-b border-white/[0.12] pb-[clamp(3.5rem,7vw,6rem)]"
                    : ""
                }`}
              >
                {/* Visual Preview Column */}
                <div
                  className={`lg:col-span-6 ${
                    visualFirst ? "lg:order-1" : "lg:order-2"
                  }`}
                >
                  <div data-parallax className="will-change-transform">
                    <ProjectVisual type={project.visualType} index={idx} />
                  </div>
                </div>

                {/* Editorial Text Column */}
                <div
                  className={`flex flex-col gap-4 lg:col-span-6 ${
                    visualFirst ? "lg:order-2" : "lg:order-1"
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-3 font-mono text-[10px] tracking-[0.14em] uppercase">
                    <span className="text-[#ff3b1d]">{project.index}</span>
                    <span className="text-zinc-700">·</span>
                    <span className="text-zinc-400">{project.category}</span>
                    {project.statusLabel && (
                      <span className="rounded-full border border-[#ff3b1d]/40 bg-[#ff3b1d]/10 px-2.5 py-0.5 text-[9px] text-[#ff563a]">
                        {project.statusLabel}
                      </span>
                    )}
                  </div>

                  <h3 className="font-display text-[clamp(2rem,3.8vw,3.35rem)] leading-[0.96] tracking-[-0.03em] text-white">
                    <span className="font-extrabold uppercase">
                      {project.titlePrimary}
                    </span>
                    {project.titleSecondary && (
                      <span className="ml-2 font-semibold text-zinc-400">
                        {project.titleSecondary}
                      </span>
                    )}
                  </h3>

                  <p className="font-sans text-[15px] font-medium text-zinc-200">
                    {project.subtitle}
                  </p>

                  <p className="max-w-xl font-sans text-sm leading-relaxed text-zinc-400">
                    {project.description}
                  </p>

                  <ul className="mt-1 space-y-1.5 border-l border-white/[0.12] pl-4 font-mono text-[11px] text-zinc-300">
                    {project.highlights.map((h) => (
                      <li key={h}>{h}</li>
                    ))}
                  </ul>

                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    {project.stack.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[3px] border border-white/[0.1] px-2.5 py-1 font-mono text-[10px] tracking-[0.06em] text-zinc-400 uppercase"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {(project.liveUrl || project.repoUrl) && (
                    <div className="mt-3 flex flex-wrap gap-3">
                      {project.liveUrl && (
                        <a
                          href={project.liveUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-5 py-2.5 font-mono text-[11px] font-medium tracking-[0.08em] text-white uppercase transition-colors hover:bg-[#ff563a]"
                        >
                          Visit Live Site
                          <ArrowUpRight size={14} />
                        </a>
                      )}
                      {project.repoUrl && (
                        <a
                          href={project.repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-5 py-2.5 font-mono text-[11px] tracking-[0.08em] text-white uppercase transition-colors hover:border-white/50"
                        >
                          Repository
                          <ArrowUpRight size={14} />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>

        {/* Editorial Timeline: Education, Founder Role & Experience */}
        <div className="mt-[clamp(5rem,10vw,8.5rem)] border-t border-white/[0.12] pt-[clamp(3.5rem,7vw,5.5rem)]">
          <div className="mb-10 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="mb-2 font-mono text-[11px] tracking-[0.16em] text-zinc-500 uppercase">
                {PORTFOLIO.journey.eyebrow}
              </p>
              <h3 className="text-metallic-soft font-display text-[clamp(2rem,4vw,3.4rem)] leading-[0.96] font-extrabold tracking-[-0.03em]">
                {PORTFOLIO.journey.heading}
              </h3>
            </div>
          </div>

          <div className="border-t border-white/[0.12]">
            {PORTFOLIO.journey.items.map((item, jIdx) => (
              <div
                key={`${item.period}-${item.org}`}
                ref={(el) => {
                  journeyRowsRef.current[jIdx] = el;
                }}
                className="group relative grid grid-cols-1 gap-3 border-b border-white/[0.1] py-6 transition-colors hover:border-white/30 md:grid-cols-12 md:items-baseline md:gap-6"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 bottom-[-1px] h-px origin-left scale-x-0 bg-gradient-to-r from-[#ff3b1d] to-transparent transition-transform duration-500 ease-out group-hover:scale-x-100"
                />
                <span className="font-mono text-[11px] tracking-[0.1em] text-zinc-500 md:col-span-3">
                  {item.period}
                </span>
                <div className="md:col-span-4">
                  <p className="font-display text-lg font-bold text-white">
                    {item.role}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-[#ff3b1d]">
                    {item.org}
                  </p>
                </div>
                <p className="font-sans text-sm leading-relaxed text-zinc-400 md:col-span-5">
                  {item.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
