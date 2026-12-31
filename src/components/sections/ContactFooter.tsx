"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ArrowUp, ArrowUpRight, Check, Copy, Github, Globe, Linkedin } from "lucide-react";
import { PORTFOLIO } from "@/data/portfolio";
import { useSmoothScroll } from "@/components/layout/SmoothScroll";

gsap.registerPlugin(ScrollTrigger);

export function ContactFooter() {
  const [copied, setCopied] = useState(false);
  const footerRef = useRef<HTMLElement | null>(null);
  const linesRef = useRef<(HTMLSpanElement | null)[]>([]);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const { scrollTo } = useSmoothScroll();

  useEffect(() => {
    const ctx = gsap.context(() => {
      const els = linesRef.current.filter(Boolean) as HTMLSpanElement[];
      if (els.length > 0) {
        gsap.fromTo(
          els,
          { yPercent: 105, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.75,
            stagger: 0.08,
            ease: "expo.out",
            scrollTrigger: {
              trigger: footerRef.current,
              start: "top 82%",
              once: true,
            },
          }
        );
      }
      if (panelRef.current) {
        gsap.fromTo(
          panelRef.current,
          { y: 26, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.8,
            delay: 0.15,
            ease: "power3.out",
            scrollTrigger: {
              trigger: footerRef.current,
              start: "top 82%",
              once: true,
            },
          }
        );
      }
    }, footerRef);
    return () => ctx.revert();
  }, []);

  const handleCopyEmail = async () => {
    const email = PORTFOLIO.identity.email;
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement("textarea");
      ta.value = email;
      ta.setAttribute("readonly", "");
      ta.style.position = "absolute";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    }
  };

  return (
    <footer
      id="contact"
      ref={footerRef}
      className="relative z-10 border-t border-white/[0.1] bg-transparent pt-[clamp(5rem,11vw,9rem)] pb-8"
    >
      <div className="site-container">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left Column: Monumental Closing CTA */}
          <div className="lg:col-span-7">
            <div className="mb-5 flex items-center gap-2 font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff3b1d]" />
              {PORTFOLIO.contact.eyebrow}
            </div>

            <h2 className="text-metallic font-display text-[clamp(3rem,7.8vw,6.8rem)] leading-[0.88] font-extrabold tracking-[-0.045em] uppercase">
              {PORTFOLIO.contact.headingLines.map((line, i) => (
                <span key={line} className="block overflow-hidden">
                  <span
                    ref={(el) => {
                      linesRef.current[i] = el;
                    }}
                    className="inline-block will-change-transform"
                  >
                    {line}
                  </span>
                </span>
              ))}
            </h2>

            <p className="mt-6 max-w-lg font-sans text-sm leading-relaxed text-zinc-400 md:text-[15px]">
              {PORTFOLIO.contact.description}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <a
                href={`mailto:${PORTFOLIO.identity.email}`}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff3b1d] px-6 py-3 font-sans text-sm font-semibold text-white transition-colors hover:bg-[#ff563a]"
              >
                {PORTFOLIO.contact.primaryCta}
                <ArrowUpRight size={16} />
              </a>

              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-[#0a0a0a] px-6 py-3 font-sans text-sm font-medium text-white transition-colors hover:border-white/45 hover:bg-[#111111]"
              >
                {copied ? (
                  <>
                    <Check size={15} className="text-[#ff3b1d]" />
                    <span>{PORTFOLIO.contact.copiedLabel}</span>
                  </>
                ) : (
                  <>
                    <Copy size={15} className="text-zinc-400" />
                    <span>{PORTFOLIO.contact.secondaryCta}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Hairline Metadata Panel matching reference 00:38–00:42 */}
          <div ref={panelRef} className="lg:col-span-5">
            <div className="rounded-[6px] border border-white/[0.12] bg-[#0a0a0a]">
              <div className="border-b border-white/[0.08] px-6 py-5">
                <p className="mb-1.5 font-mono text-[10px] tracking-[0.14em] text-zinc-500 uppercase">
                  EMAIL
                </p>
                <a
                  href={`mailto:${PORTFOLIO.identity.email}`}
                  className="font-mono text-sm text-white transition-colors hover:text-[#ff3b1d]"
                >
                  {PORTFOLIO.identity.email}
                </a>
              </div>

              <div className="border-b border-white/[0.08] px-6 py-5">
                <p className="mb-1.5 font-mono text-[10px] tracking-[0.14em] text-zinc-500 uppercase">
                  BASED IN
                </p>
                <p className="font-sans text-sm font-medium text-zinc-200">
                  {PORTFOLIO.identity.location}
                </p>
              </div>

              <div className="border-b border-white/[0.08] px-6 py-5">
                <p className="mb-1.5 font-mono text-[10px] tracking-[0.14em] text-zinc-500 uppercase">
                  FOCUS
                </p>
                <p className="font-sans text-sm text-zinc-300">
                  {PORTFOLIO.identity.focusSummary}
                </p>
              </div>

              <div className="px-6 py-5">
                <p className="mb-3 font-mono text-[10px] tracking-[0.14em] text-zinc-500 uppercase">
                  CONNECT
                </p>
                <div className="flex items-center gap-2.5">
                  <a
                    href={PORTFOLIO.identity.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub profile"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[5px] border border-white/[0.14] text-zinc-300 transition-colors hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
                  >
                    <Github size={16} />
                  </a>
                  <a
                    href={PORTFOLIO.identity.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn profile"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[5px] border border-white/[0.14] text-zinc-300 transition-colors hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
                  >
                    <Linkedin size={16} />
                  </a>
                  <a
                    href={PORTFOLIO.identity.companyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="QueueFree website"
                    className="inline-flex h-10 w-10 items-center justify-center rounded-[5px] border border-white/[0.14] text-zinc-300 transition-colors hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
                  >
                    <Globe size={16} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Footer Bar */}
        <div className="mt-[clamp(4rem,8vw,6rem)] flex flex-col items-start justify-between gap-4 border-t border-white/[0.1] pt-6 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] text-zinc-500">
            {PORTFOLIO.contact.copyright}
          </p>

          <button
            type="button"
            onClick={() => scrollTo(0)}
            className="group inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.1em] text-zinc-300 uppercase transition-colors hover:text-[#ff3b1d]"
          >
            Back to top
            <ArrowUp
              size={14}
              className="transition-transform duration-300 group-hover:-translate-y-0.5"
            />
          </button>
        </div>
      </div>
    </footer>
  );
}
