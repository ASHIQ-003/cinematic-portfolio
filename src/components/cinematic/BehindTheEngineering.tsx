"use client";

import { useState } from "react";

interface BehindTheEngineeringProps {
  /** 0.0 -> 1.0 deterministic local scroll progress inside the About Me chapter */
  localProgress: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

const MILESTONE_FRAMES = [
  {
    index: "01",
    year: "2024 — 2028",
    title: "HITS Chennai",
    role: "B.Tech CSE · AI & Data Science",
    detail: "Building foundations in ML, deep learning, systems architecture, and applied software engineering.",
    offsetY: -12,
  },
  {
    index: "02",
    year: "JUN — JUL 2025",
    title: "Amiecart Technologies",
    role: "Software / Engineering Intern",
    detail: "Hands-on product engineering and shipping real features under industry timelines.",
    offsetY: 16,
  },
  {
    index: "03",
    year: "2026",
    title: "MedVision Ideathon",
    role: "Finalist · SRM University",
    detail: "Recognized for tackling real-world healthcare coordination and applied AI challenges.",
    offsetY: -8,
  },
  {
    index: "04",
    year: "JUL 2026",
    title: "QueueFree Technologies",
    role: "Founder & CTO · Incorporated",
    detail: "Turning an idea from overcrowded hospital waiting rooms into incorporated healthcare SaaS.",
    offsetY: 14,
  },
];

const CONSTELLATION_NODES = [
  { id: "aiml", label: "AI & ML", evidence: "ParityX · LoanSure · OrganBridge", x: 180, y: 80 },
  { id: "llm", label: "LLM & AGENTS", evidence: "AI OS (Rust) · LoRA vs DoRA · NOVA", x: 370, y: 112 },
  { id: "sec", label: "CYBERSECURITY", evidence: "AI Defense Grid (WAF & SOC)", x: 400, y: 248 },
  { id: "cv", label: "COMPUTER VISION", evidence: "ReadLipsProject · MediaPipe", x: 295, y: 342 },
  { id: "sys", label: "SYSTEMS", evidence: "VM Monitoring · Real-Time Sync", x: 108, y: 318 },
  { id: "startup", label: "FOUNDER", evidence: "QueueFree Technologies Pvt. Ltd.", x: 76, y: 182 },
];

export function BehindTheEngineering({ localProgress }: BehindTheEngineeringProps) {
  const [focusedNode, setFocusedNode] = useState<string>("aiml");
  const p = clamp01(localProgress);

  // Balanced 4-scene choreography with generous hold time on Vision/Ambition
  const s1 = smoothstep(0.0, 0.06, p) * (1 - smoothstep(0.22, 0.29, p));   // Who I Am
  const s2 = smoothstep(0.24, 0.31, p) * (1 - smoothstep(0.47, 0.54, p));  // My Journey
  const s3 = smoothstep(0.49, 0.56, p) * (1 - smoothstep(0.70, 0.76, p));  // Capabilities Constellation
  const s4 = smoothstep(0.72, 0.79, p) * (1 - smoothstep(0.96, 1.0, p));   // My Vision (longer hold)

  const activeIdx = p < 0.26 ? 0 : p < 0.51 ? 1 : p < 0.74 ? 2 : 3;
  const sceneLabels = ["WHO I AM", "MY JOURNEY", "CAPABILITIES", "MY VISION"];

  const beamScale = smoothstep(0.70, 0.94, p);
  const portraitDriftX = (p - 0.14) * -28;
  const activeConstNode =
    CONSTELLATION_NODES.find((n) => n.id === focusedNode) ?? CONSTELLATION_NODES[0];

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#040406]">
      {/* Subtle Ambient Vermilion Vignette */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 72% 45%, rgba(255,59,29,0.18) 0%, rgba(255,59,29,0.04) 34%, rgba(4,4,6,0) 65%)",
          opacity: s1 * 0.9 + s4 * 0.8 + 0.25,
        }}
      />

      {/* Converging Vertical Light Beam (Scene 04 -> Neural Manifold handoff) */}
      <div
        className="pointer-events-none absolute inset-y-0 left-1/2 w-[2px] -translate-x-1/2 bg-gradient-to-b from-transparent via-[#ff3b1d] to-transparent"
        style={{
          opacity: beamScale * 0.95,
          transform: `translate3d(-50%, 0, 0) scaleY(${0.1 + beamScale * 0.95})`,
        }}
      />

      {/* SCENE 01 PORTRAIT — Crystal-clear, directional lighting, ZERO particle obstruction */}
      {s1 > 0.01 && (
        <div
          className="pointer-events-none absolute inset-y-0 right-4 hidden w-[44vw] items-center justify-center lg:flex"
          style={{
            opacity: s1,
            transform: `translate3d(${portraitDriftX}px, 0, 0) scale(${0.98 + s1 * 0.04})`,
          }}
        >
          <div className="relative h-[74vh] w-[56vh] overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
            {/* Back offset depth ghost */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/portrait-photo.webp"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full scale-105 object-cover object-top opacity-20 grayscale"
              style={{ transform: `translate3d(${(1 - s1) * -20 - 10}px, 8px, 0)` }}
            />
            {/* Primary authentic portrait */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/portrait-photo.webp"
              alt="Ashiq Rahman S"
              className="relative h-full w-full object-cover object-top contrast-105 brightness-100"
            />
            {/* Controlled directional vermilion rim + dark bottom scrim */}
            <div className="absolute inset-0 bg-gradient-to-l from-[#ff3b1d]/25 via-transparent to-transparent" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#040406] via-transparent to-transparent" />
            <div className="absolute right-5 bottom-5 left-5 flex items-end justify-between border-t border-white/15 pt-3">
              <div>
                <p className="font-mono text-[10px] font-semibold tracking-[0.18em] text-[#ff3b1d] uppercase">
                  ASHIQ RAHMAN S.
                </p>
                <p className="font-mono text-[9px] tracking-[0.12em] text-zinc-200 uppercase">
                  Chennai, India · Founder &amp; CTO
                </p>
              </div>
              <span className="rounded-full border border-white/20 bg-black/75 px-2.5 py-0.5 font-mono text-[8px] tracking-[0.14em] text-zinc-200 uppercase">
                EST. 2026
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Foreground Narrative Container */}
      <div className="site-container relative z-10 flex h-full flex-col justify-center">
        {/* Persistent Chapter Header */}
        <div className="mb-5 flex items-center gap-3">
          <span className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#ff3b1d] uppercase">
            02 / ABOUT ME
          </span>
          <span className="h-[1px] w-10 bg-[#ff3b1d]/60" />
          <span className="font-mono text-[10px] tracking-[0.16em] text-zinc-300 uppercase">
            0{activeIdx + 1} / 04 · {sceneLabels[activeIdx]}
          </span>
        </div>

        {/* SCENE 01 — WHO I AM */}
        {s1 > 0.01 && (
          <div
            className="max-w-xl"
            style={{
              opacity: s1,
              transform: `translate3d(0, ${(1 - s1) * 24}px, 0)`,
            }}
          >
            <h2 className="font-display text-4xl leading-[0.94] font-extrabold tracking-tight text-[#f5f5f5] uppercase sm:text-6xl">
              More than code.
              <br />
              A drive to build.
            </h2>
            <p className="mt-5 text-sm leading-relaxed text-zinc-200 sm:text-base">
              I&apos;m Ashiq Rahman S., a computer science student specializing in Artificial Intelligence &amp; Data Science at HITS Chennai, and the Founder &amp; CTO of QueueFree Technologies. I build technology that solves problems people actually face.
            </p>
            <div className="mt-7 grid grid-cols-2 gap-4 border-t border-white/15 pt-5 sm:grid-cols-3">
              <div>
                <p className="font-display text-2xl font-extrabold text-white">15+</p>
                <p className="font-mono text-[9px] tracking-[0.12em] text-zinc-400 uppercase">Projects</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-[#ff3b1d]">CTO</p>
                <p className="font-mono text-[9px] tracking-[0.12em] text-zinc-400 uppercase">QueueFree</p>
              </div>
              <div>
                <p className="font-display text-lg font-extrabold text-white">2024–28</p>
                <p className="font-mono text-[9px] tracking-[0.12em] text-zinc-400 uppercase">B.Tech AI/DS</p>
              </div>
            </div>
          </div>
        )}

        {/* SCENE 02 — MY JOURNEY (Moving Editorial Milestone Frames) */}
        {s2 > 0.01 && (
          <div
            className="w-full"
            style={{
              opacity: s2,
              transform: `translate3d(0, ${(1 - s2) * 20}px, 0)`,
            }}
          >
            <h2 className="font-display text-3xl leading-[0.96] font-extrabold tracking-tight text-[#f5f5f5] uppercase sm:text-5xl">
              Built through curiosity &amp; real pressure.
            </h2>
            <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {MILESTONE_FRAMES.map((m, i) => (
                <article
                  key={m.index}
                  className="rounded-xl border border-white/15 bg-gradient-to-b from-zinc-900/90 to-black p-5 transition-colors hover:border-[#ff3b1d]/60"
                  style={{
                    transform: `translate3d(0, ${(p - 0.39) * (i % 2 === 0 ? -90 : 90) + m.offsetY}px, 0)`,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-[#ff3b1d]">{m.index}</span>
                    <span className="font-mono text-[9px] tracking-[0.12em] text-zinc-400 uppercase">
                      {m.year}
                    </span>
                  </div>
                  <h3 className="mt-3 font-display text-lg font-bold text-white">{m.title}</h3>
                  <p className="mt-0.5 font-mono text-[10px] text-zinc-400 uppercase">{m.role}</p>
                  <p className="mt-3 text-xs leading-relaxed text-zinc-300">{m.detail}</p>
                </article>
              ))}
            </div>
          </div>
        )}

        {/* SCENE 03 — CAPABILITIES (Interactive 2-Column Constellation — NO empty right half!) */}
        {s3 > 0.01 && (
          <div
            className="grid w-full grid-cols-1 gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center"
            style={{
              opacity: s3,
              transform: `translate3d(0, ${(1 - s3) * 20}px, 0)`,
            }}
          >
            <div>
              <h2 className="font-display text-3xl leading-[0.95] font-extrabold tracking-tight text-[#f5f5f5] uppercase sm:text-5xl">
                Across disciplines, one mindset.
              </h2>
              <p className="mt-3 text-xs leading-relaxed text-zinc-300 sm:text-sm">
                Select any node in the constellation to inspect the real engineering projects behind each capability.
              </p>
              <div className="mt-5 divide-y divide-white/[0.11] border-t border-b border-white/[0.11]">
                {CONSTELLATION_NODES.map((n) => {
                  const isHot = n.id === activeConstNode.id;
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onMouseEnter={() => setFocusedNode(n.id)}
                      onFocus={() => setFocusedNode(n.id)}
                      onClick={() => setFocusedNode(n.id)}
                      className="flex w-full items-center justify-between gap-2 py-2.5 text-left transition-colors"
                    >
                      <span
                        className={`font-mono text-xs tracking-[0.14em] uppercase ${
                          isHot ? "font-bold text-[#ff3b1d]" : "text-zinc-300 hover:text-white"
                        }`}
                      >
                        {n.label}
                      </span>
                      <span className={`font-mono text-[10px] ${isHot ? "text-white" : "text-zinc-500"}`}>
                        {n.evidence}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right-Half Spatial Constellation Graph */}
            <div className="flex items-center justify-center rounded-2xl border border-white/15 bg-gradient-to-b from-zinc-950/90 to-black p-4">
              <svg
                viewBox="0 0 480 410"
                className="h-auto w-full max-w-[460px]"
                role="img"
                aria-label="Engineering discipline constellation connecting Ashiq Rahman S to six core domains"
              >
                {/* Connecting orbital rings */}
                <circle cx="240" cy="205" r="145" fill="none" stroke="rgba(255,255,255,0.06)" strokeDasharray="4 6" />
                <circle cx="240" cy="205" r="88" fill="none" stroke="rgba(255,59,29,0.16)" />

                {/* Edges from center to each discipline */}
                {CONSTELLATION_NODES.map((n) => {
                  const hot = n.id === activeConstNode.id;
                  return (
                    <line
                      key={`edge-${n.id}`}
                      x1="240"
                      y1="205"
                      x2={n.x}
                      y2={n.y}
                      stroke={hot ? "#ff3b1d" : "rgba(255,255,255,0.18)"}
                      strokeWidth={hot ? 2.4 : 1.1}
                    />
                  );
                })}

                {/* Discipline nodes */}
                {CONSTELLATION_NODES.map((n) => {
                  const hot = n.id === activeConstNode.id;
                  return (
                    <g
                      key={n.id}
                      onMouseEnter={() => setFocusedNode(n.id)}
                      onClick={() => setFocusedNode(n.id)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={n.x}
                        cy={n.y}
                        r={hot ? 13 : 8}
                        fill={hot ? "#ff3b1d" : "#111318"}
                        stroke={hot ? "#ffffff" : "rgba(255,255,255,0.45)"}
                        strokeWidth={hot ? 2 : 1.2}
                      />
                      <text
                        x={n.x}
                        y={n.y - (hot ? 20 : 14)}
                        textAnchor="middle"
                        fill={hot ? "#ffffff" : "#a1a1aa"}
                        fontSize="10"
                        fontFamily="ui-monospace, monospace"
                        fontWeight={hot ? 700 : 500}
                      >
                        {n.label}
                      </text>
                    </g>
                  );
                })}

                {/* Central ASHIQ Node */}
                <circle cx="240" cy="205" r="34" fill="#050507" stroke="#ff3b1d" strokeWidth="2.4" />
                <text
                  x="240"
                  y="202"
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="11"
                  fontFamily="ui-monospace, monospace"
                  fontWeight="700"
                >
                  ASHIQ
                </text>
                <text
                  x="240"
                  y="216"
                  textAnchor="middle"
                  fill="#ff7b66"
                  fontSize="8"
                  fontFamily="ui-monospace, monospace"
                >
                  BUILDER
                </text>
              </svg>
            </div>
          </div>
        )}

        {/* SCENE 04 — MY VISION (Longer Hold Window -> Converges into Engineering Mind Neural Manifold) */}
        {s4 > 0.01 && (
          <div
            className="mx-auto max-w-3xl text-center"
            style={{
              opacity: s4,
              transform: `translate3d(0, ${(1 - s4) * 20}px, 0) scale(${0.96 + s4 * 0.04})`,
            }}
          >
            <p className="font-mono text-[10px] font-semibold tracking-[0.22em] text-[#ff3b1d] uppercase">
              THE VISION
            </p>
            <h2 className="mt-3 font-display text-4xl leading-[0.96] font-extrabold tracking-tight text-[#f5f5f5] uppercase sm:text-6xl">
              Technology that matters beyond the screen.
            </h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-zinc-200 sm:text-base">
              Driven by curiosity. Grounded in engineering. Focused on building intelligent systems and scalable products that solve real human problems.
            </p>
          </div>
        )}

        {/* 4-Scene Progress Rail */}
        <div className="mt-8 grid max-w-lg grid-cols-4 gap-3">
          {sceneLabels.map((lbl, i) => (
            <div key={lbl} className="space-y-1">
              <div
                className="h-[2px] w-full rounded-full transition-colors duration-300"
                style={{
                  backgroundColor: i <= activeIdx ? "#ff3b1d" : "rgba(255,255,255,0.18)",
                }}
              />
              <span
                className={`block font-mono text-[8px] tracking-[0.12em] uppercase ${
                  i === activeIdx ? "text-white" : "text-zinc-500"
                }`}
              >
                0{i + 1} · {lbl}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
