"use client";

import { useEffect, useState } from "react";
import { ArrowUpRight, CheckCircle2, AlertTriangle, Activity, Cpu, ShieldCheck } from "lucide-react";
import type { ProjectItem } from "@/data/portfolio";

interface TelemetryRow {
  label: string;
  value: string;
  accent?: "vermilion" | "emerald" | "neutral";
}

function useDomainSimulation(visualType: ProjectItem["visualType"]) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => (t + 1) % 1000);
    }, 1800);
    return () => window.clearInterval(id);
  }, []);

  switch (visualType) {
    case "queuefree": {
      const tokenA = 14 + (tick % 5);
      const tokenB = 22 + ((tick + 2) % 4);
      const modes = ["EN · TA · HI", "QR + SMS + WA", "ABDM / ABHA READY"];
      return {
        header: "LIVE OPD QUEUE SIMULATION · ILLUSTRATIVE",
        badge: "REAL-TIME SYNC",
        rows: [
          { label: "OPD-01 GENERAL", value: `TOKEN #A-${tokenA} → BAY 01`, accent: "vermilion" as const },
          { label: "OPD-02 PEDIATRICS", value: `TOKEN #B-${tokenB} → WAITING`, accent: "emerald" as const },
          { label: "PATIENT ACCESS", value: "ZERO-APP MOBILE BROWSER", accent: "neutral" as const },
          { label: "LOCALIZATION & FLOW", value: modes[tick % modes.length], accent: "neutral" as const },
        ] satisfies TelemetryRow[],
        architecture: ["QR / Reception Token", "Live Wait Sync", "Single-Tap Doctor Call"],
      };
    }

    case "parityx": {
      const segs = [
        { pair: "SEG 04 · EN ⇄ TA", state: "SEMANTIC PARITY OK", accent: "emerald" as const },
        { pair: "SEG 09 · MATH SYMBOL", state: "FLAGGED: ≥ vs > DRIFT", accent: "vermilion" as const },
        { pair: "SEG 12 · EN ⇄ HI", state: "CLAUSE ALIGNED (0.94)", accent: "emerald" as const },
      ];
      const active = segs[tick % segs.length];
      return {
        header: "BILINGUAL ALIGNMENT & SYMBOLIC CHECK",
        badge: "HUMAN-IN-THE-LOOP",
        rows: [
          { label: "ACTIVE SEGMENT", value: active.pair, accent: "neutral" as const },
          { label: "VERIFICATION GATE", value: active.state, accent: active.accent },
          { label: "NOTATION PARITY", value: "EQUATIONS · UNITS · CONSTRAINTS", accent: "neutral" as const },
          { label: "WORKFLOW", value: "SOURCE ↔ TARGET DIFF AUDIT", accent: "neutral" as const },
        ] satisfies TelemetryRow[],
        architecture: ["Parallel Segmentation", "Semantic + Symbol Check", "Reviewer Flagging"],
      };
    }

    case "loantrack": {
      const stages = ["OCR FIELD PARSE", "PURPOSE MATCHING", "DUPLICATE CHECK"];
      return {
        header: "EVIDENCE VERIFICATION PIPELINE",
        badge: "AUDIT TRAIL",
        rows: [
          { label: "PIPELINE STAGE", value: stages[tick % stages.length], accent: "vermilion" as const },
          { label: "SANCTIONED PURPOSE", value: "MATCHED · EQUIPMENT INVOICE", accent: "emerald" as const },
          { label: "DUPLICATE HASH", value: "UNIQUE · NO PRIOR CLAIM", accent: "emerald" as const },
          { label: "DECISION SUPPORT", value: "STRUCTURED RISK SIGNAL", accent: "neutral" as const },
        ] satisfies TelemetryRow[],
        architecture: ["Receipt & Invoice OCR", "Sanctioned-Term Match", "Risk Audit Trail"],
      };
    }

    case "turbofanguard": {
      const cycle = 142 + (tick % 18);
      const rul = Math.max(18, 48 - (tick % 18));
      return {
        header: "NASA C-MAPSS SENSOR & RUL · ILLUSTRATIVE",
        badge: "UNCERTAINTY-AWARE",
        rows: [
          { label: "BENCHMARK DATASET", value: "NASA C-MAPSS TURBOFAN", accent: "neutral" as const },
          { label: "ENGINE CYCLE (SIM)", value: `CYCLE ${cycle} · MULTI-SENSOR`, accent: "neutral" as const },
          { label: "RUL TRAJECTORY (SIM)", value: `${rul} CYCLES · ILLUSTRATIVE`, accent: "vermilion" as const },
          { label: "ACTIVE STAGES", value: "FAN · LPC · HPC · COMBUSTOR · HPT · LPT", accent: "emerald" as const },
        ] satisfies TelemetryRow[],
        architecture: ["Multi-Sensor Windows", "Degradation Modeling", "Uncertainty-Aware RUL"],
      };
    }

    case "readlips": {
      const frames = ["FRAME 01–16 · ROI LOCK", "FRAME 17–32 · 3D CNN + BiLSTM", "CTC SEQUENCE DECODE · VISUAL ONLY"];
      return {
        header: "VISUAL-ONLY SPEECH PIPELINE",
        badge: "SILENT VIDEO",
        rows: [
          { label: "PROCESSING PHASE", value: frames[tick % frames.length], accent: "vermilion" as const },
          { label: "INPUT MODALITY", value: "SILENT VIDEO (NO AUDIO)", accent: "neutral" as const },
          { label: "ROI EXTRACTION", value: "MOUTH LANDMARK CROP", accent: "emerald" as const },
          { label: "ARCHITECTURE", value: "3D CNN + BiLSTM + CTC", accent: "neutral" as const },
        ] satisfies TelemetryRow[],
        architecture: ["Lip ROI Extraction", "3D CNN + BiLSTM", "CTC Decoding"],
      };
    }

    case "foodbiz": {
      const paths = ["MICRO / PETTY → REGISTRATION", "TURNOVER > 12L → STATE LICENSE", "MULTI-STATE → CENTRAL FSSAI"];
      return {
        header: "FSSAI REGULATORY DECISION TREE",
        badge: "COMPLIANCE MAP",
        rows: [
          { label: "PATHWAY TRACE", value: paths[tick % paths.length], accent: "vermilion" as const },
          { label: "RULE DOMAIN", value: "FSSAI LICENSING & LABELING", accent: "neutral" as const },
          { label: "OUTPUT", value: "ACTIONABLE CHECKLIST", accent: "emerald" as const },
          { label: "INTERFACE", value: "STRUCTURED Q&A ASSISTANT", accent: "neutral" as const },
        ] satisfies TelemetryRow[],
        architecture: ["Business Classification", "FSSAI Rule Tree", "Compliance Checklist"],
      };
    }

    case "organbridge": {
      const eta = 38 - (tick % 6);
      return {
        header: "COLD-CHAIN TRANSPORT CORRIDOR",
        badge: "TIME-CRITICAL",
        rows: [
          { label: "CORRIDOR STATUS", value: "DONOR → RECIPIENT ACTIVE", accent: "emerald" as const },
          { label: "ESTIMATED TRANSIT", value: `${eta} MIN · VIABILITY WINDOW`, accent: "vermilion" as const },
          { label: "CHECKPOINT", value: "HANDOFF & ROUTE RISK MONITOR", accent: "neutral" as const },
          { label: "ROLE", value: "DISPATCH DECISION SUPPORT", accent: "neutral" as const },
        ] satisfies TelemetryRow[],
        architecture: ["Corridor Timing", "Handoff Checkpoints", "Risk Factor Surfacing"],
      };
    }
  }
}

export function ProjectTelemetryPanel({ project }: { project: ProjectItem }) {
  const sim = useDomainSimulation(project.visualType);

  return (
    <div className="flex h-full flex-col justify-between gap-5 rounded-[8px] border border-white/[0.12] bg-zinc-950/96 p-5 sm:p-7">
      {/* Top Header & Identity */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-mono text-[10px] tracking-[0.16em] text-[#ff3b1d] uppercase">
            {project.index} · {project.category}
          </p>
          {project.statusLabel && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ff3b1d]/40 bg-[#ff3b1d]/12 px-2.5 py-0.5 font-mono text-[9px] tracking-[0.12em] text-[#ff3b1d] uppercase">
              <span className="h-1.5 w-1.5 rounded-full bg-[#ff3b1d]" />
              {project.statusLabel}
            </span>
          )}
        </div>

        <h3 className="mt-2.5 font-display text-2xl leading-[1.0] font-extrabold tracking-tight break-words uppercase sm:text-3xl xl:text-4xl">
          <span className="text-metallic">{project.titlePrimary}</span>
          {project.titleSecondary && (
            <span className="ml-2 inline-block font-light text-zinc-400">
              {project.titleSecondary}
            </span>
          )}
        </h3>

        <p className="mt-2.5 text-sm font-medium text-zinc-200">{project.subtitle}</p>
        <p className="mt-2 text-xs leading-relaxed text-zinc-400 sm:text-[13px]">
          {project.description}
        </p>
      </div>

      {/* Live Domain Simulation & Telemetry Box */}
      <div className="rounded-[6px] border border-white/10 bg-black/75 p-4">
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-white/10 pb-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-[9px] tracking-[0.14em] text-zinc-400 uppercase">
            <Activity size={11} className="text-[#ff3b1d]" />
            {sim.header}
          </span>
          <span className="rounded bg-white/[0.06] px-2 py-0.5 font-mono text-[9px] tracking-[0.1em] text-zinc-300 uppercase">
            {sim.badge}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {sim.rows.map((row) => (
            <div
              key={row.label}
              className="rounded border border-white/[0.07] bg-white/[0.02] px-3 py-2"
            >
              <div className="font-mono text-[9px] tracking-[0.12em] text-zinc-500 uppercase">
                {row.label}
              </div>
              <div
                className={`mt-0.5 font-mono text-[11px] font-medium tracking-[0.04em] ${
                  row.accent === "vermilion"
                    ? "text-[#ff3b1d]"
                    : row.accent === "emerald"
                      ? "text-emerald-400"
                      : "text-zinc-200"
                }`}
              >
                {row.value}
              </div>
            </div>
          ))}
        </div>

        {/* Architecture Flow Strip */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-white/[0.08] pt-2.5">
          <Cpu size={11} className="mr-1 text-zinc-500" />
          {sim.architecture.map((step, idx) => (
            <span key={step} className="inline-flex items-center gap-1.5 font-mono text-[9px] text-zinc-300 uppercase">
              <span className="rounded border border-white/10 bg-zinc-900 px-2 py-0.5">{step}</span>
              {idx < sim.architecture.length - 1 && <span className="text-[#ff3b1d]">→</span>}
            </span>
          ))}
        </div>
      </div>

      {/* Verified Engineering Highlights + Stack + Action */}
      <div className="space-y-3">
        <ul className="space-y-1.5">
          {project.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2 text-xs text-zinc-300">
              {h.toLowerCase().includes("flag") || h.toLowerCase().includes("risk") ? (
                <AlertTriangle size={13} className="mt-0.5 shrink-0 text-[#ff3b1d]" />
              ) : (
                <CheckCircle2 size={13} className="mt-0.5 shrink-0 text-emerald-400" />
              )}
              <span>{h}</span>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
          <div className="flex flex-wrap gap-1.5">
            {project.stack.map((tag) => (
              <span
                key={tag}
                className="rounded border border-white/12 bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] tracking-[0.08em] text-zinc-300 uppercase"
              >
                {tag}
              </span>
            ))}
          </div>

          {project.liveUrl ? (
            <a
              href={project.liveUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-4 py-1.5 font-mono text-[10px] font-medium tracking-[0.1em] text-white uppercase transition-colors hover:bg-[#ff563a]"
            >
              Visit Live
              <ArrowUpRight size={12} />
            </a>
          ) : (
            <span className="inline-flex items-center gap-1 font-mono text-[9px] tracking-[0.12em] text-zinc-500 uppercase">
              <ShieldCheck size={11} className="text-zinc-500" />
              Engineering Case
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
