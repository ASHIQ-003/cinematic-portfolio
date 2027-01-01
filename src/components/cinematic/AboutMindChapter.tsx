"use client";

import { AboutMindSequence } from "@/components/about-lab/AboutMindSequence";

const TOTAL_FRAMES = 720;
const MAX_CACHE = 12;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

interface ChapterSpec {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  start: number;
  end: number;
  layout: "lower-left" | "right-mid" | "top-left" | "lower-wide" | "center-left" | "centered";
}

const CHAPTERS: ChapterSpec[] = [
  {
    id: "human",
    eyebrow: "01 / 06 · THE HUMAN",
    title: "I see problems differently.",
    body: "A curious engineer, researcher, and founder from Chennai, driven by the desire to understand how things work.",
    start: 0 / TOTAL_FRAMES,
    end: 120 / TOTAL_FRAMES,
    layout: "lower-left",
  },
  {
    id: "intelligence",
    eyebrow: "02 / 06 · THE INTELLIGENCE",
    title: "I engineer intelligence.",
    body: "Machine learning, deep learning, computer vision, natural language processing, LLMs, and autonomous agent systems.",
    start: 120 / TOTAL_FRAMES,
    end: 252 / TOTAL_FRAMES,
    layout: "right-mid",
  },
  {
    id: "builder",
    eyebrow: "03 / 06 · Builder",
    title: "I build systems that work beyond the prototype.",
    body: "Full-stack development, software architecture, cybersecurity, and resilient infrastructure built from first principles.",
    start: 252 / TOTAL_FRAMES,
    end: 384 / TOTAL_FRAMES,
    layout: "top-left",
  },
  {
    id: "researcher",
    eyebrow: "04 / 06 · Researcher",
    title: "Research driven by evidence.",
    body: "Rigorous experimentation, analytical modeling, and disciplined validation — testing assumptions until the evidence holds.",
    start: 384 / TOTAL_FRAMES,
    end: 504 / TOTAL_FRAMES,
    layout: "lower-wide",
  },
  {
    id: "founder",
    eyebrow: "05 / 06 · THE FOUNDER",
    title: "I build beyond the prototype.",
    body: "Product thinking, technical leadership, and entrepreneurship — carrying ideas from initial insight to working systems.",
    start: 504 / TOTAL_FRAMES,
    end: 612 / TOTAL_FRAMES,
    layout: "center-left",
  },
  {
    id: "vision",
    eyebrow: "06 / 06 · THE VISION",
    title: "I want to build what matters.",
    body: "Intelligent, reliable technology shaped by curiosity, discipline, and lasting real-world impact.",
    start: 612 / TOTAL_FRAMES,
    end: 1.0,
    layout: "centered",
  },
];

const SEAMS = [
  120 / TOTAL_FRAMES,
  252 / TOTAL_FRAMES,
  384 / TOTAL_FRAMES,
  504 / TOTAL_FRAMES,
  612 / TOTAL_FRAMES,
];

/**
 * Strictly non-overlapping chapter envelope:
 * - Outgoing chapter fades to 0 by (seam - 0.004)
 * - Incoming chapter stays at 0 until (seam + 0.004)
 * Mathematically prevents Researcher/Founder (or any adjacent headlines) from overlapping.
 */
function chapterWeight(ch: ChapterSpec, p: number): number {
  const fadeIn = ch.start === 0 ? 1 : smoothstep(ch.start + 0.004, ch.start + 0.024, p);
  const fadeOut = ch.end >= 1 ? 1 : 1 - smoothstep(ch.end - 0.024, ch.end - 0.004, p);
  return fadeIn * fadeOut;
}

interface AboutMindChapterProps {
  /** 0.0 -> 1.0 progress across the six-chapter About Me sequence */
  localProgress: number;
  /** Lazily enables progressive WebP frame loading only when near/inside this chapter */
  preloadActive: boolean;
  /** Optional adaptive asset folder ("/about-seq" desktop or "/about-seq-mobile" mobile) */
  basePath?: string;
  /** Optional adaptive decoded bitmap cache cap */
  maxCache?: number;
  /** Unified global byte budget shared across About Me + all 6 transition bridges */
  maxDecodedBytes?: number;
  /** Cap 2D backing canvas DPR */
  maxCanvasDpr?: number;
  /** Frame-draw pacing cap (0 = uncapped native, 30 = steady 30 FPS mobile pacing) */
  targetFps?: number;
}

export function AboutMindChapter({
  localProgress,
  preloadActive,
  basePath = "/about-seq",
  maxCache = MAX_CACHE,
  maxDecodedBytes = 240 * 1024 * 1024,
  maxCanvasDpr = 2,
  targetFps = 0,
}: AboutMindChapterProps) {
  const p = clamp01(localProgress);

  // Signature vermilion "I" vertical match-cut pulse across chapter seams
  let bridge = 0;
  for (const seam of SEAMS) {
    const d = Math.abs(p - seam);
    if (d < 0.02) {
      const v = Math.cos((d / 0.02) * (Math.PI * 0.5));
      if (v > bridge) bridge = v;
    }
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040406]">
      {/* Native 24 FPS 1080p Cycles OPTIX sequence with 12-frame LRU cap (~99.5 MB) */}
      <div className="absolute inset-0 z-0">
        <AboutMindSequence
          progress={p}
          active={preloadActive}
          frameCount={TOTAL_FRAMES}
          basePath={basePath}
          maxCache={maxCache}
          maxDecodedBytes={maxDecodedBytes}
          maxCanvasDpr={maxCanvasDpr}
          targetFps={targetFps}
        />
      </div>

      {/* Signature Vermilion "I" Vertical Match-Cut Bridge */}
      {bridge > 0.02 && (
        <div
          className="pointer-events-none absolute inset-y-0 left-1/2 z-[12] w-[3px] -translate-x-1/2 bg-[#ff3b1d]"
          style={{
            opacity: bridge * 0.85,
            boxShadow: "0 0 28px rgba(255,59,29,0.85)",
            transform: `translate3d(-50%, 0, 0) scaleY(${0.35 + bridge * 0.7})`,
          }}
        />
      )}

      {/* Subtle directional readability scrims */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[10] h-72 bg-gradient-to-t from-black via-black/75 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[10] h-40 bg-gradient-to-b from-black/85 to-transparent" />

      {/* Varied Kinetic Typography (Zero Telemetry, Zero Prototype Controls) */}
      <div className="pointer-events-none absolute inset-0 z-[20]">
        {CHAPTERS.map((ch) => {
          const w = chapterWeight(ch, p);
          if (w <= 0.005) return null;

          let containerClass = "bottom-12 left-0 right-0 sm:bottom-16";
          let innerClass = "max-w-xl";
          let transform = `translate3d(${(1 - w) * -28}px, ${(1 - w) * 16}px, 0) scale(${0.96 + w * 0.04})`;
          let clipPath = `inset(0 ${(1 - w) * 12}% 0 0)`;
          let titleClass = "text-3xl sm:text-5xl lg:text-6xl";
          let titleColorClass = "text-metallic";
          let scrimEl: React.ReactNode = null;

          if (ch.layout === "right-mid") {
            containerClass = "bottom-14 left-0 right-0 sm:bottom-20";
            innerClass = "ml-auto max-w-xl text-right";
            transform = `translate3d(${(1 - w) * 28}px, ${(1 - w) * 14}px, 0) scale(${0.96 + w * 0.04})`;
            clipPath = `inset(0 0 0 ${(1 - w) * 12}%)`;
          } else if (ch.layout === "top-left") {
            // Builder: stronger localized top-left dark scrim + solid crisp white headline for high legibility over metallic chassis
            containerClass = "top-20 left-0 right-0 sm:top-24";
            innerClass = "max-w-xl [text-shadow:0_8px_32px_rgba(0,0,0,0.98),0_2px_8px_rgba(0,0,0,0.95)]";
            titleColorClass = "text-white";
            transform = `translate3d(0, ${(1 - w) * -18}px, 0) scale(${0.97 + w * 0.03})`;
            clipPath = `inset(0 0 ${(1 - w) * 14}% 0)`;
            scrimEl = (
              <div
                className="pointer-events-none absolute -top-28 -left-8 h-[420px] w-[min(96vw,840px)]"
                style={{
                  opacity: w,
                  background:
                    "radial-gradient(ellipse at top left, rgba(2,2,4,0.96) 0%, rgba(2,2,4,0.82) 44%, rgba(2,2,4,0.34) 68%, transparent 86%)",
                }}
              />
            );
          } else if (ch.layout === "lower-wide") {
            // Fix 2 (Researcher): Crisp non-overlapping fade envelope (see chapterWeight)
            containerClass = "bottom-12 left-0 right-0 sm:bottom-16";
            innerClass = "max-w-3xl [text-shadow:0_6px_28px_rgba(0,0,0,0.92)]";
            transform = `translate3d(${(1 - w) * -22}px, ${(1 - w) * 14}px, 0)`;
            clipPath = `inset(0 ${(1 - w) * 10}% 0 0)`;
            titleClass = "text-3xl sm:text-5xl lg:text-7xl";
          } else if (ch.layout === "center-left") {
            // Fix 2 (Founder): Crisp non-overlapping fade envelope (see chapterWeight)
            containerClass = "top-1/2 -translate-y-1/2 left-0 right-0";
            innerClass = "max-w-lg [text-shadow:0_6px_28px_rgba(0,0,0,0.95)]";
            transform = `translate3d(${(1 - w) * -24}px, 0, 0) scale(${0.97 + w * 0.03})`;
            clipPath = `inset(0 ${(1 - w) * 12}% 0 0)`;
            scrimEl = (
              <div
                className="pointer-events-none absolute inset-y-0 left-0 w-[min(85vw,620px)]"
                style={{
                  opacity: w,
                  background:
                    "radial-gradient(ellipse at left center, rgba(4,4,6,0.82) 0%, rgba(4,4,6,0.45) 52%, transparent 78%)",
                }}
              />
            );
          } else if (ch.layout === "centered") {
            // Fix 3 (Vision): Centered dark radial scrim protecting headline from bright central vermilion beam
            containerClass = "inset-0 flex items-center justify-center";
            innerClass = "relative z-10 mx-auto max-w-3xl px-4 text-center [text-shadow:0_8px_36px_rgba(0,0,0,0.98)]";
            transform = `translate3d(0, ${(1 - w) * 20}px, 0) scale(${0.94 + w * 0.06})`;
            clipPath = "inset(0 0 0 0)";
            titleClass = "text-4xl sm:text-6xl lg:text-8xl";
            scrimEl = (
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  opacity: w,
                  background:
                    "radial-gradient(ellipse 52% 38% at 50% 50%, rgba(4,4,6,0.88) 0%, rgba(4,4,6,0.56) 52%, transparent 80%)",
                }}
              />
            );
          }

          return (
            <div key={ch.id} className={`absolute ${containerClass}`}>
              {scrimEl}
              <div className="site-container relative z-10">
                <div className={innerClass} style={{ opacity: w, transform, clipPath }}>
                  <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#ff3b1d] uppercase">
                    {ch.eyebrow}
                  </p>
                  <h2
                    className={`${titleColorClass} mt-1.5 font-display leading-[0.94] font-extrabold tracking-tight uppercase ${titleClass}`}
                  >
                    {ch.title}
                  </h2>
                  <p className="mt-3 text-sm leading-relaxed text-zinc-100 sm:text-base">
                    {ch.body}
                  </p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
