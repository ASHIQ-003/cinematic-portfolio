"use client";

import { PORTFOLIO } from "@/data/portfolio";
import {
  NeuralSculptureScene,
  QueueFreeIsometricCanvas,
  Turbofan3DScene,
} from "./StudioScenes";
import {
  ParityXSpatialScene,
  LoanTrackExplodedScene,
  ReadLipsSpatialScene,
  OrganBridgeTerrainScene,
  FoodBizSpatialTreeScene,
} from "./DomainScenes";

function SceneHeader({
  tag,
  title,
  note,
}: {
  tag: string;
  title: string;
  note: string;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-2 border-b border-white/[0.12] pb-4 sm:flex-row sm:items-end">
      <div>
        <span className="font-mono text-[10px] tracking-[0.18em] text-[#ff3b1d] uppercase">
          {tag}
        </span>
        <h2 className="mt-1 font-display text-2xl font-extrabold tracking-tight text-white uppercase sm:text-4xl">
          {title}
        </h2>
      </div>
      <p className="font-mono text-[11px] tracking-[0.06em] text-zinc-400">
        {note}
      </p>
    </div>
  );
}

/**
 * Phase 1.1 — Full-Viewport Bespoke Visual Prototypes (/style-frames).
 * Refined Locked Hero Option B + 8 Independent Procedural Project & Mind Environments.
 * Live `/` portfolio remains completely untouched.
 */
export function StyleFramesGallery() {
  return (
    <div className="min-h-screen bg-black text-white">
      {/* Studio Review Header */}
      <header className="border-b border-white/[0.1] bg-black py-5">
        <div className="site-container flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <p className="font-mono text-[10px] tracking-[0.2em] text-[#ff3b1d] uppercase">
              PHASE 1.1 · CINEMATIC ENVIRONMENT REDESIGN
            </p>
            <h1 className="mt-1 font-display text-2xl font-extrabold tracking-tight uppercase sm:text-3xl">
              Locked Hero Option B &amp; 8 Interactive Technical Stages
            </h1>
          </div>
          <span className="w-fit rounded border border-[#ff3b1d]/40 bg-[#ff3b1d]/10 px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] text-[#ff563a] uppercase">
            Isolated Preview · Live `/` Unchanged
          </span>
        </div>
      </header>

      <main className="site-container space-y-24 py-12">
        {/* 1. LOCKED HERO OPTION B (REFINED WITH SUBTLE VERMILION RIM & ACCESSIBLE NAV) */}
        <section id="sf-hero-b">
          <SceneHeader
            tag="LOCKED · HERO OPTION B (REFINED)"
            title="Centered Chiaroscuro Spine & Vermilion Rim"
            note="Silver-white PORTFOLIO occluded by centered portrait · split editorial margins"
          />

          <div className="relative min-h-[560px] w-full overflow-hidden rounded-[8px] border border-white/[0.14] bg-black sm:aspect-[16/9] sm:min-h-[540px]">
            {/* Subtle warm vermilion rim halo behind portrait */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(circle at 50% 42%, rgba(255,59,29,0.16) 0%, rgba(255,255,255,0.03) 34%, rgba(0,0,0,0) 64%)",
              }}
            />

            {/* Accessible Top Navigation */}
            <nav
              aria-label="Hero Preview Navigation"
              className="relative z-20 flex items-center justify-between px-6 py-5 sm:px-10"
            >
              <span className="font-display text-xs font-extrabold tracking-[0.08em] uppercase">
                ASHIQ RAHMAN
              </span>
              <div className="hidden gap-6 font-mono text-[10px] tracking-[0.14em] text-zinc-300 sm:flex">
                <span className="text-[#ff3b1d]">HOME</span>
                <span>MIND</span>
                <span>SYSTEMS</span>
                <span>JOURNEY</span>
                <span>LAB</span>
                <span>CONTACT</span>
              </div>
              <a
                href="#sf-mind"
                className="rounded-full border border-white/20 px-3.5 py-1.5 font-mono text-[10px] tracking-[0.1em] text-white uppercase transition-colors hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
              >
                Explore ↓
              </a>
            </nav>

            {/* Background Full-Width Metallic Silver-White PORTFOLIO */}
            <div className="pointer-events-none absolute inset-x-0 top-[14%] z-[2] flex justify-center select-none sm:top-[22%]">
              <span className="text-metallic font-display text-[clamp(3.4rem,14.5vw,13rem)] leading-[0.84] font-extrabold tracking-[-0.05em] uppercase opacity-95">
                PORTFOLIO
              </span>
            </div>

            {/* Centered Opaque Portrait in Front with Subtle Vermilion Rim Integration */}
            <div className="pointer-events-none absolute top-[12%] left-1/2 z-[6] h-[58%] w-[78%] -translate-x-1/2 sm:top-auto sm:bottom-0 sm:h-[86%] sm:w-[38%]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/portrait-cutout.png"
                alt="Ashiq Rahman S centered portrait"
                className="h-full w-full object-contain object-bottom drop-shadow-[0_0_28px_rgba(255,59,29,0.22)]"
              />
            </div>

            {/* Bottom matte fade on mobile */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-[7] h-44 bg-gradient-to-t from-black via-black/95 to-transparent sm:hidden"
            />

            {/* Split Editorial Bottom Margins */}
            <div className="absolute inset-x-6 bottom-6 z-[10] flex flex-col justify-between gap-4 sm:inset-x-10 sm:bottom-10 sm:flex-row sm:items-end">
              <div>
                <h3 className="font-display text-2xl leading-none font-extrabold tracking-tight text-white uppercase sm:text-4xl">
                  ASHIQ RAHMAN S.
                </h3>
                <p className="mt-1.5 font-mono text-[10px] tracking-[0.14em] text-[#ff3b1d] uppercase">
                  Founder &amp; CTO · QueueFree Technologies
                </p>
              </div>
              <p className="max-w-xs font-mono text-[10px] leading-relaxed tracking-[0.08em] text-zinc-300 uppercase sm:text-right">
                AI/ML Engineer · Software Developer
                <br />
                HITS Chennai · 2024–2028
              </p>
            </div>
          </div>
        </section>

        {/* 2. ACT II — ENGINEERING MIND (THREE.JS 3D NEURAL SCULPTURE) */}
        <section id="sf-mind">
          <SceneHeader
            tag="ACT II · THE ENGINEERING MIND"
            title="3D Spatial Neural Network Sculpture"
            note="420 cortical nodes + synaptic manifolds (Three.js WebGL)"
          />
          <div className="relative h-[520px] overflow-hidden rounded-[8px] border border-white/[0.12] bg-[#040406] sm:h-auto sm:aspect-[16/9]">
            <div className="absolute inset-0 z-[1]">
              <NeuralSculptureScene />
            </div>
            <div className="pointer-events-none relative z-[5] flex h-full flex-col justify-between p-6 sm:p-10">
              <div className="max-w-md rounded-[4px] bg-black/70 p-4 backdrop-blur-[2px]">
                <p className="font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
                  SHARED PARTICLE MANIFOLD
                </p>
                <p className="mt-2 text-sm leading-relaxed text-zinc-200">
                  {PORTFOLIO.intro.statement}
                </p>
              </div>
              <p className="font-mono text-[10px] tracking-[0.14em] text-zinc-400 uppercase">
                PYTHON · PYTORCH · NEXT.JS · FASTAPI · THREE.JS · GLSL
              </p>
            </div>
          </div>
        </section>

        {/* 3. PROJECT 01 — QUEUEFREE ISOMETRIC HOSPITAL ENVIRONMENT */}
        <section id="sf-queuefree">
          <SceneHeader
            tag="PROJECT 01 / 07 · FLAGSHIP"
            title="QueueFree — Isometric Hospital Routing"
            note="Illustrative OPD simulation · queuefreehealth.com"
          />
          <div className="relative h-[500px] overflow-hidden rounded-[8px] border border-white/[0.12] bg-[#050507] sm:h-auto sm:aspect-[16/9]">
            <div className="absolute inset-0 z-[1]">
              <QueueFreeIsometricCanvas />
            </div>
            <div className="pointer-events-none relative z-[5] flex h-full flex-col justify-between p-6 sm:p-10">
              <div className="max-w-sm">
                <span className="rounded-full border border-[#ff3b1d]/40 bg-black/80 px-3 py-1 font-mono text-[9px] text-[#ff563a] uppercase">
                  ILLUSTRATIVE SIMULATION · LIVE PRODUCT
                </span>
                <p className="mt-3 text-xs leading-relaxed text-zinc-300">
                  No-app live mobile queue tracking, QR/SMS/WhatsApp alerts, and 1-tap doctor calling engineered for Indian OPDs.
                </p>
              </div>
              <p className="font-mono text-[10px] text-zinc-400 uppercase">
                EN · தமிழ் · हिन्दी · ABDM / ABHA COMPATIBLE
              </p>
            </div>
          </div>
        </section>

        {/* 4. PROJECT 02 — PARITYX SPATIAL BILINGUAL ALIGNMENT */}
        <section id="sf-parityx">
          <SceneHeader
            tag="PROJECT 02 / 07 · DOCUMENT INTELLIGENCE"
            title="ParityX — Bilingual Exam Alignment"
            note="Illustrative alignment & discrepancy verification"
          />
          <div className="relative min-h-[440px] overflow-hidden rounded-[8px] border border-white/[0.12] bg-[#050507] sm:aspect-[16/9]">
            <ParityXSpatialScene />
          </div>
        </section>

        {/* 5. PROJECT 03 — LOANTRACK EXPLODED INVOICE DISASSEMBLY */}
        <section id="sf-loantrack">
          <SceneHeader
            tag="PROJECT 03 / 07 · FINTECH VERIFICATION"
            title="LoanTrack — Exploded Invoice Disassembly"
            note="Illustrative OCR extraction & audit layers"
          />
          <div className="relative min-h-[440px] overflow-hidden rounded-[8px] border border-white/[0.12] bg-[#050507] sm:aspect-[16/9]">
            <LoanTrackExplodedScene />
          </div>
        </section>

        {/* 6. PROJECT 04 — TURBOFANGUARD 3D AXIAL TURBINE */}
        <section id="sf-turbofan">
          <SceneHeader
            tag="PROJECT 04 / 07 · PREDICTIVE MAINTENANCE"
            title="TurbofanGuard — 3D Axial Turbine Cutaway"
            note="NASA C-MAPSS multi-stage sensor modeling (Three.js WebGL)"
          />
          <div className="relative h-[500px] overflow-hidden rounded-[8px] border border-white/[0.12] bg-[#050507] sm:h-auto sm:aspect-[16/9]">
            <div className="absolute inset-0 z-[1]">
              <Turbofan3DScene />
            </div>
            <div className="pointer-events-none relative z-[5] flex h-full flex-col justify-between p-6 sm:p-10">
              <span className="w-fit rounded border border-white/15 bg-black/75 px-3 py-1 font-mono text-[9px] text-zinc-300 uppercase">
                FAN · LPC · HPC · COMBUSTOR · HPT · LPT
              </span>
              <p className="font-mono text-[10px] text-[#ff563a] uppercase">
                REMAINING USEFUL LIFE &amp; UNCERTAINTY QUANTIFICATION
              </p>
            </div>
          </div>
        </section>

        {/* 7. PROJECT 05 — READLIPS LANDMARK MESH */}
        <section id="sf-readlips">
          <SceneHeader
            tag="PROJECT 05 / 07 · VISUAL SPEECH RECOGNITION"
            title="ReadLipsProject — Lip Landmark & Sequence"
            note="Illustrative facial-landmark ROI & temporal feature activation"
          />
          <div className="relative min-h-[440px] overflow-hidden rounded-[8px] border border-white/[0.12] bg-[#050507] sm:aspect-[16/9]">
            <ReadLipsSpatialScene />
          </div>
        </section>

        {/* 8. PROJECT 06 — ORGANBRIDGE 3D TERRAIN CORRIDOR */}
        <section id="sf-organbridge">
          <SceneHeader
            tag="PROJECT 06 / 07 · HEALTHCARE LOGISTICS"
            title="OrganBridge — Spatial Transport Corridor"
            note="Illustrative route, viability window & risk checkpoints"
          />
          <div className="relative min-h-[440px] overflow-hidden rounded-[8px] border border-white/[0.12] bg-[#050507] sm:aspect-[16/9]">
            <OrganBridgeTerrainScene />
          </div>
        </section>

        {/* 9. PROJECT 07 — FOODBIZ AI REGULATORY DECISION TREE */}
        <section id="sf-foodbiz">
          <SceneHeader
            tag="PROJECT 07 / 07 · REGULATORY AI"
            title="FoodBiz AI — FSSAI Decision Tree"
            note="Illustrative conditional compliance pathway"
          />
          <div className="relative min-h-[440px] overflow-hidden rounded-[8px] border border-white/[0.12] bg-[#050507] sm:aspect-[16/9]">
            <FoodBizSpatialTreeScene />
          </div>
        </section>
      </main>
    </div>
  );
}
