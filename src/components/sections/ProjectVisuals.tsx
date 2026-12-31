"use client";

import type { ReactNode } from "react";
import type { ProjectItem } from "@/data/portfolio";

interface StudioStageProps {
  children: ReactNode;
  tiltDirection?: "left" | "right";
  accentColor?: string;
  caption?: string;
}

/**
 * 3D perspective studio stage with localized rim lighting & subtle specular border,
 * giving each project showcase genuine dimensionality instead of flat boxes.
 */
function StudioStage({
  children,
  tiltDirection = "left",
  accentColor = "rgba(255, 59, 29, 0.14)",
  caption,
}: StudioStageProps) {
  const tiltClass =
    tiltDirection === "left"
      ? "lg:[transform:perspective(1200px)_rotateY(4deg)_rotateX(1.5deg)] lg:group-hover/card:[transform:perspective(1200px)_rotateY(0deg)_rotateX(0deg)]"
      : "lg:[transform:perspective(1200px)_rotateY(-4deg)_rotateX(1.5deg)] lg:group-hover/card:[transform:perspective(1200px)_rotateY(0deg)_rotateX(0deg)]";

  return (
    <div className="group/card relative w-full py-2">
      {/* Localized environmental spotlight behind the showcase */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-6 rounded-full opacity-75 blur-3xl transition-opacity duration-700 group-hover/card:opacity-100"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${accentColor} 0%, rgba(255,255,255,0.03) 45%, transparent 74%)`,
        }}
      />

      <div
        className={`relative overflow-hidden rounded-[8px] border border-white/[0.15] bg-gradient-to-b from-[#131315] via-[#09090b] to-[#050506] shadow-[0_28px_70px_-15px_rgba(0,0,0,0.92)] transition-transform duration-700 ease-out ${tiltClass}`}
      >
        {/* Top specular glass rim highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/35 to-transparent"
        />
        {children}
      </div>

      {caption && (
        <p className="mt-2.5 text-right font-mono text-[9px] tracking-[0.12em] text-zinc-500 uppercase">
          {caption}
        </p>
      )}
    </div>
  );
}

export function ProjectVisual({
  type,
  index = 0,
}: {
  type: ProjectItem["visualType"];
  index?: number;
}) {
  const tilt = index % 2 === 0 ? "left" : "right";

  switch (type) {
    case "queuefree":
      return (
        <StudioStage
          tiltDirection={tilt}
          accentColor="rgba(255, 59, 29, 0.18)"
          caption="ILLUSTRATIVE PRODUCT ARCHITECTURE · QUEUEFREEHEALTH.COM"
        >
          <div className="relative min-h-[320px] p-4 sm:aspect-[16/10] sm:p-6">
            {/* Browser Chrome Bar */}
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-[#ff3b1d]" />
                <span className="h-2 w-2 rounded-full bg-zinc-700" />
                <span className="h-2 w-2 rounded-full bg-zinc-700" />
                <span className="ml-2 rounded bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] text-zinc-300">
                  queuefreehealth.com/opd
                </span>
              </div>
              <span className="font-mono text-[10px] tracking-[0.1em] text-zinc-400">
                EN · தமிழ் · हिन्दी
              </span>
            </div>

            {/* Layered Dual Interface: Doctor/Reception Console + Overlapping Patient Mobile Card */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              {/* Desk Console */}
              <div className="rounded-[5px] border border-white/[0.1] bg-black/75 p-3.5 sm:col-span-8">
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-[0.12em] text-zinc-400 uppercase">
                    OPD CLINIC CONSOLE
                  </span>
                  <span className="rounded-full bg-[#ff3b1d] px-2.5 py-0.5 font-mono text-[9px] font-semibold text-white">
                    CALL NEXT →
                  </span>
                </div>

                <div className="space-y-2">
                  {[
                    { token: "A-14", label: "Completed", state: "muted" },
                    { token: "A-15", label: "Consulting Now", state: "active" },
                    { token: "A-16", label: "Next in Line · SMS Sent", state: "ready" },
                    { token: "A-17", label: "Waiting · Offline Synced", state: "muted" },
                  ].map((row) => (
                    <div
                      key={row.token}
                      className={`flex items-center justify-between rounded-[4px] border px-3 py-2 font-mono text-[10px] ${
                        row.state === "active"
                          ? "border-[#ff3b1d]/60 bg-[#1c0a07] text-white"
                          : row.state === "ready"
                          ? "border-white/20 bg-white/[0.04] text-zinc-200"
                          : "border-white/[0.06] bg-white/[0.02] text-zinc-500"
                      }`}
                    >
                      <span className="font-bold">{row.token}</span>
                      <span>{row.label}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Overlapping Mobile Patient Card */}
              <div className="flex flex-col justify-between rounded-[6px] border border-white/[0.18] bg-gradient-to-b from-[#17171a] to-[#0a0a0c] p-3.5 shadow-2xl sm:col-span-4 sm:translate-y-2">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[9px] tracking-[0.12em] text-zinc-400">
                      PATIENT VIEW
                    </span>
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                  </div>
                  <p className="mt-3 font-mono text-[9px] text-zinc-500">YOUR TOKEN</p>
                  <p className="font-display text-3xl font-extrabold tracking-tight text-white">
                    A-16
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-[#ff563a]">
                    1 patient ahead
                  </p>
                </div>

                <div className="mt-4 space-y-1.5 border-t border-white/[0.08] pt-2.5 font-mono text-[9px] text-zinc-400">
                  <div className="flex justify-between">
                    <span>Channel</span>
                    <span className="text-zinc-200">QR / Browser</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Standard</span>
                    <span className="text-zinc-200">ABDM / ABHA</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </StudioStage>
      );

    case "parityx":
      return (
        <StudioStage
          tiltDirection={tilt}
          accentColor="rgba(160, 190, 255, 0.12)"
          caption="CONCEPTUAL VERIFICATION STUDIO · PARITYX"
        >
          <div className="relative min-h-[300px] p-4 sm:aspect-[16/10] sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="font-mono text-[10px] tracking-[0.14em] text-zinc-300 uppercase">
                Bilingual Exam Alignment Studio
              </span>
              <span className="rounded border border-[#ff3b1d]/40 bg-[#ff3b1d]/10 px-2 py-0.5 font-mono text-[9px] text-[#ff563a]">
                1 DISCREPANCY FLAGGED
              </span>
            </div>

            {/* Parallel Overlapping Document Sheets */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-[5px] border border-white/[0.12] bg-[#0e0e11] p-3.5 shadow-lg">
                <p className="mb-2.5 font-mono text-[9px] tracking-[0.12em] text-zinc-500">
                  SOURCE DOCUMENT (EN)
                </p>
                <div className="space-y-2 font-mono text-[10px]">
                  <div className="rounded border border-emerald-500/30 bg-emerald-950/20 p-2 text-zinc-200">
                    Q12. Evaluate ∫ eˣ dx over [0, a]
                  </div>
                  <div className="rounded border border-emerald-500/30 bg-emerald-950/20 p-2 text-zinc-200">
                    Eq: f(x) = ∑ xⁿ / n!
                  </div>
                  <div className="rounded border border-white/15 bg-black/60 p-2 text-zinc-300">
                    Note: Upper bound is <strong>strictly exclusive</strong>
                  </div>
                </div>
              </div>

              <div className="rounded-[5px] border border-white/[0.12] bg-[#0e0e11] p-3.5 shadow-lg">
                <p className="mb-2.5 font-mono text-[9px] tracking-[0.12em] text-zinc-500">
                  TRANSLATED TARGET (VERIFIED)
                </p>
                <div className="space-y-2 font-mono text-[10px]">
                  <div className="rounded border border-emerald-500/30 bg-emerald-950/20 p-2 text-emerald-300">
                    ✓ Semantic Alignment Verified
                  </div>
                  <div className="rounded border border-emerald-500/30 bg-emerald-950/20 p-2 text-emerald-300">
                    ✓ Symbolic Math AST Match
                  </div>
                  <div className="rounded border border-[#ff3b1d]/60 bg-[#1e0a07] p-2 text-[#ff6b52]">
                    ! Boundary modifier omitted in target
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Inspector Strip */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-white/[0.08] bg-black/70 px-3.5 py-2 font-mono text-[9px] text-zinc-400">
              <span>PIPELINE: PARSE → ALIGN → MATH AST → REVIEW</span>
              <span className="text-white">HUMAN AUDIT GATE</span>
            </div>
          </div>
        </StudioStage>
      );

    case "loantrack":
      return (
        <StudioStage
          tiltDirection={tilt}
          accentColor="rgba(255, 59, 29, 0.14)"
          caption="CONCEPTUAL EVIDENCE WORKBENCH · LOANTRACK"
        >
          <div className="relative min-h-[300px] p-4 sm:aspect-[16/10] sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="font-mono text-[10px] tracking-[0.14em] text-zinc-300 uppercase">
                LoanTrack · Evidence Extraction & Risk Review
              </span>
              <span className="font-mono text-[9px] text-zinc-400">AUDIT TRAIL</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              {/* Stylized Scanned Invoice with Bounding Boxes */}
              <div className="rounded-[5px] border border-white/[0.12] bg-[#101013] p-3.5 sm:col-span-5">
                <p className="mb-2.5 font-mono text-[9px] text-zinc-500">
                  SUBMITTED INVOICE ARTIFACT
                </p>
                <div className="space-y-2.5 rounded border border-dashed border-white/15 bg-black/60 p-3 font-mono text-[9px]">
                  <div className="rounded border border-[#ff3b1d]/60 bg-[#ff3b1d]/10 px-2 py-1 text-white">
                    [VENDOR] AgriSupply Co.
                  </div>
                  <div className="rounded border border-white/25 bg-white/[0.05] px-2 py-1 text-zinc-200">
                    [LINE ITEM] Irrigation Pump
                  </div>
                  <div className="rounded border border-emerald-400/40 bg-emerald-950/25 px-2 py-1 text-emerald-300">
                    [HASH] Unique Document ID
                  </div>
                </div>
              </div>

              {/* Verification Stages */}
              <div className="flex flex-col justify-between space-y-2 sm:col-span-7">
                {[
                  { id: "01", label: "OCR Field Extraction", badge: "EXTRACTED" },
                  { id: "02", label: "Artifact Classification", badge: "TAX INVOICE" },
                  { id: "03", label: "Sanctioned Purpose Match", badge: "ALIGNED" },
                  { id: "04", label: "Duplicate & Tamper Gate", badge: "FLAGGED / CLEAR", hot: true },
                ].map((step) => (
                  <div
                    key={step.id}
                    className={`flex items-center justify-between rounded-[4px] border px-3 py-2 font-mono text-[10px] ${
                      step.hot
                        ? "border-[#ff3b1d]/55 bg-[#190907] text-white"
                        : "border-white/[0.08] bg-black/65 text-zinc-300"
                    }`}
                  >
                    <span>
                      <span className="mr-2 text-zinc-500">{step.id}</span>
                      {step.label}
                    </span>
                    <span className={step.hot ? "text-[#ff563a]" : "text-zinc-400"}>
                      {step.badge}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </StudioStage>
      );

    case "turbofanguard":
      return (
        <StudioStage
          tiltDirection={tilt}
          accentColor="rgba(255, 59, 29, 0.16)"
          caption="ILLUSTRATIVE NASA C-MAPSS DEGRADATION VISUALIZATION · TURBOFANGUARD"
        >
          <div className="relative min-h-[300px] p-4 sm:aspect-[16/10] sm:p-6">
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="font-mono text-[10px] tracking-[0.14em] text-zinc-300 uppercase">
                TurbofanGuard · Multi-Sensor RUL & Uncertainty
              </span>
              <span className="font-mono text-[9px] text-[#ff563a]">NASA C-MAPSS</span>
            </div>

            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
              {/* Turbofan Cross-Section Schematic */}
              <div className="rounded-[5px] border border-white/[0.08] bg-black/70 p-3 sm:col-span-5">
                <p className="mb-1.5 font-mono text-[9px] text-zinc-500">
                  TURBOFAN SENSOR STAGES
                </p>
                <svg viewBox="0 0 180 120" className="w-full" aria-hidden="true">
                  {/* Outer nacelle */}
                  <path
                    d="M16 28 C 60 18, 120 24, 164 40 L 164 80 C 120 96, 60 102, 16 92 Z"
                    fill="rgba(255,255,255,0.03)"
                    stroke="rgba(255,255,255,0.28)"
                    strokeWidth="1.2"
                  />
                  {/* Core shaft */}
                  <line x1="18" y1="60" x2="162" y2="60" stroke="rgba(255,255,255,0.22)" strokeWidth="2" />
                  {/* Fan / Compressor / Turbine blades */}
                  {[30, 52, 72, 95, 122, 144].map((x, idx) => (
                    <line
                      key={x}
                      x1={x}
                      y1={idx === 0 ? 28 : 40}
                      x2={x}
                      y2={idx === 0 ? 92 : 80}
                      stroke={idx === 3 ? "#ff3b1d" : "rgba(255,255,255,0.45)"}
                      strokeWidth={idx === 0 ? 2.4 : 1.5}
                    />
                  ))}
                  {/* Sensor nodes */}
                  <circle cx="52" cy="40" r="3" fill="#ffffff" />
                  <circle cx="95" cy="38" r="3.5" fill="#ff3b1d" className="animate-pulse" />
                  <circle cx="144" cy="44" r="3" fill="#ffffff" />
                  <text x="16" y="112" fill="#71717a" fontSize="8" fontFamily="monospace">
                    FAN · LPC · HPC · HPT · LPT
                  </text>
                </svg>
              </div>

              {/* Degradation & Uncertainty Envelope */}
              <div className="rounded-[5px] border border-white/[0.08] bg-black/70 p-3 sm:col-span-7">
                <p className="mb-1.5 font-mono text-[9px] text-zinc-500">
                  HEALTH INDEX & UNCERTAINTY BAND
                </p>
                <svg viewBox="0 0 260 120" className="w-full" aria-hidden="true">
                  {[24, 52, 80, 104].map((y) => (
                    <line
                      key={y}
                      x1="12"
                      y1={y}
                      x2="248"
                      y2={y}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 3"
                    />
                  ))}
                  <path
                    d="M14 20 C 80 26, 140 46, 196 74 L 246 94 L 246 112 L 196 96 C 140 66, 80 40, 14 28 Z"
                    fill="rgba(255, 59, 29, 0.16)"
                  />
                  <path
                    d="M14 24 C 80 33, 140 56, 196 85 L 246 103"
                    fill="none"
                    stroke="#ff3b1d"
                    strokeWidth="2.2"
                  />
                  <line
                    x1="12"
                    y1="96"
                    x2="248"
                    y2="96"
                    stroke="rgba(255,255,255,0.3)"
                    strokeDasharray="4 4"
                  />
                  <circle cx="196" cy="85" r="4" fill="#ffffff" stroke="#ff3b1d" strokeWidth="2" />
                  <text x="14" y="115" fill="#71717a" fontSize="8" fontFamily="monospace">
                    CYCLES → FAILURE THRESHOLD
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </StudioStage>
      );

    case "readlips":
      return (
        <StudioStage
          tiltDirection={tilt}
          accentColor="rgba(255, 255, 255, 0.10)"
          caption="SPATIOTEMPORAL PIPELINE · READLIPSPROJECT"
        >
          <div className="relative min-h-[290px] p-4 sm:aspect-[16/10] sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="font-mono text-[10px] tracking-[0.14em] text-zinc-300 uppercase">
                Visual-Only Speech Recognition Pipeline
              </span>
              <span className="font-mono text-[9px] text-zinc-400">SILENT VIDEO</span>
            </div>

            {/* 5-frame filmstrip with Lip ROI */}
            <div className="grid grid-cols-5 gap-2">
              {["t-2", "t-1", "t₀", "t+1", "t+2"].map((t, i) => (
                <div
                  key={t}
                  className={`flex aspect-square flex-col items-center justify-between rounded-[4px] border p-2 ${
                    i === 2
                      ? "border-[#ff3b1d]/70 bg-[#1a0a07]"
                      : "border-white/[0.1] bg-black/70"
                  }`}
                >
                  <span className="font-mono text-[9px] text-zinc-500">{t}</span>
                  <svg viewBox="0 0 60 34" className="w-full" aria-hidden="true">
                    <rect
                      x="5"
                      y="3"
                      width="50"
                      height="28"
                      rx="3"
                      fill="none"
                      stroke={i === 2 ? "#ff3b1d" : "rgba(255,255,255,0.24)"}
                      strokeWidth="1.2"
                      strokeDasharray="2 2"
                    />
                    <path
                      d={`M14 17 Q30 ${8 + Math.abs(i - 2) * 2.2} 46 17 Q30 ${
                        26 - Math.abs(i - 2) * 2
                      } 14 17`}
                      fill="none"
                      stroke={i === 2 ? "#ffffff" : "rgba(255,255,255,0.65)"}
                      strokeWidth="1.7"
                    />
                  </svg>
                  <span className="font-mono text-[8px] text-zinc-400">ROI</span>
                </div>
              ))}
            </div>

            {/* Spatiotemporal Feature + Sequence Decoding */}
            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-[4px] border border-white/[0.08] bg-black/70 p-3 font-mono text-[9px] text-zinc-300">
                <span className="block text-zinc-500">01 SPATIOTEMPORAL ENCODER</span>
                <span className="mt-1 block text-white">3D Conv + Temporal Feature Maps</span>
              </div>
              <div className="rounded-[4px] border border-white/[0.08] bg-black/70 p-3 font-mono text-[9px] text-zinc-300">
                <span className="block text-zinc-500">02 SEQUENCE PREDICTION</span>
                <span className="mt-1 block text-[#ff563a]">Visual-Only Token Decoding</span>
              </div>
            </div>
          </div>
        </StudioStage>
      );

    case "foodbiz":
      return (
        <StudioStage
          tiltDirection={tilt}
          accentColor="rgba(255, 59, 29, 0.12)"
          caption="REGULATORY DECISION-TREE INTERFACE · FOODBIZ AI"
        >
          <div className="relative min-h-[300px] p-4 sm:aspect-[16/10] sm:p-6">
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="font-mono text-[10px] tracking-[0.14em] text-zinc-300 uppercase">
                FoodBiz AI · FSSAI Compliance Intelligence
              </span>
              <span className="font-mono text-[9px] text-zinc-400">INDIA FSSAI</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
              <div className="flex flex-col items-center justify-center rounded-[5px] border border-white/[0.1] bg-black/75 p-3.5 sm:col-span-6">
                <div className="w-full rounded border border-white/25 bg-white/[0.06] px-3 py-2 text-center font-mono text-[10px] text-white">
                  Business Scale & Category
                </div>
                <div className="h-4 w-px bg-white/25" />
                <div className="grid w-full grid-cols-3 gap-1.5 font-mono text-[9px]">
                  <div className="rounded border border-white/10 bg-[#0d0d0f] p-2 text-center text-zinc-400">
                    Basic
                  </div>
                  <div className="rounded border border-[#ff3b1d]/60 bg-[#1a0a07] p-2 text-center font-bold text-white">
                    State
                  </div>
                  <div className="rounded border border-white/10 bg-[#0d0d0f] p-2 text-center text-zinc-400">
                    Central
                  </div>
                </div>
              </div>

              <div className="space-y-2 rounded-[5px] border border-white/[0.1] bg-black/75 p-3.5 font-mono text-[10px] sm:col-span-6">
                <p className="text-[9px] text-zinc-500">ACTIONABLE CHECKLIST</p>
                <div className="rounded border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-zinc-200">
                  ✓ Licensing Eligibility Path
                </div>
                <div className="rounded border border-white/[0.08] bg-white/[0.03] px-2.5 py-2 text-zinc-200">
                  ✓ Packaging & Labeling Rules
                </div>
                <div className="rounded border border-[#ff3b1d]/40 bg-[#1a0a07] px-2.5 py-2 text-[#ff6b52]">
                  → Mandatory Hygiene Records
                </div>
              </div>
            </div>
          </div>
        </StudioStage>
      );

    case "organbridge":
      return (
        <StudioStage
          tiltDirection={tilt}
          accentColor="rgba(255, 59, 29, 0.16)"
          caption="CONCEPTUAL TRANSPORT INTELLIGENCE · ORGANBRIDGE"
        >
          <div className="relative min-h-[290px] p-4 sm:aspect-[16/10] sm:p-6">
            <div className="mb-3 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="font-mono text-[10px] tracking-[0.14em] text-zinc-300 uppercase">
                OrganBridge · Corridor & Viability Awareness
              </span>
              <span className="font-mono text-[9px] text-[#ff563a]">DISPATCH SUPPORT</span>
            </div>

            <div className="rounded-[5px] border border-white/[0.08] bg-black/75 p-3">
              <svg viewBox="0 0 420 148" className="w-full" aria-hidden="true">
                {/* Subtle spatial coordinate grid */}
                {[30, 65, 100, 130].map((y) => (
                  <line
                    key={y}
                    x1="12"
                    y1={y}
                    x2="408"
                    y2={y}
                    stroke="rgba(255,255,255,0.05)"
                  />
                ))}
                {[80, 160, 240, 320].map((x) => (
                  <line
                    key={x}
                    x1={x}
                    y1="10"
                    x2={x}
                    y2="138"
                    stroke="rgba(255,255,255,0.05)"
                  />
                ))}

                <path
                  d="M46 96 Q 140 24, 212 66 T 374 44"
                  fill="none"
                  stroke="rgba(255,255,255,0.18)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
                <path
                  d="M46 96 Q 140 24, 212 66 T 374 44"
                  fill="none"
                  stroke="#ff3b1d"
                  strokeWidth="2.4"
                />
                {[
                  { x: 46, y: 96, label: "DONOR HOSPITAL", ly: 126, anchor: "start" as const },
                  { x: 212, y: 66, label: "TRANSIT GATE", ly: 96, anchor: "middle" as const },
                  { x: 374, y: 44, label: "RECIPIENT CENTER", ly: 22, anchor: "end" as const },
                ].map((pt, idx) => (
                  <g key={pt.label}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={idx === 1 ? 6 : 8}
                      fill="#070707"
                      stroke={idx === 1 ? "#ff3b1d" : "#ffffff"}
                      strokeWidth="2"
                    />
                    <text
                      x={pt.x}
                      y={pt.ly}
                      textAnchor={pt.anchor}
                      fill="#e4e4e7"
                      fontSize="9.5"
                      fontFamily="monospace"
                    >
                      {pt.label}
                    </text>
                  </g>
                ))}
                {/* Live moving transit pulse along the OrganBridge corridor */}
                <circle r="3.5" fill="#ffffff">
                  <animateMotion
                    dur="3.4s"
                    repeatCount="indefinite"
                    path="M46 96 Q 140 24, 212 66 T 374 44"
                  />
                </circle>
              </svg>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-[9px] text-zinc-400">
              <div className="rounded border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5">
                VIABILITY WINDOW
              </div>
              <div className="rounded border border-white/[0.08] bg-white/[0.02] px-2.5 py-1.5">
                HANDOFF CHECKS
              </div>
              <div className="rounded border border-[#ff3b1d]/40 bg-[#1a0a07] px-2.5 py-1.5 text-[#ff6b52]">
                RISK SIGNALS
              </div>
            </div>
          </div>
        </StudioStage>
      );
  }
}
