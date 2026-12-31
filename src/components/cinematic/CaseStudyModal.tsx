"use client";

import { useEffect } from "react";
import { ArrowUpRight, CheckCircle2, Cpu, Layers, ShieldAlert, User, X } from "lucide-react";
import type { ProjectItem } from "@/data/portfolio";
import type { ProjectCaseStudy } from "@/data/caseStudies";

interface CaseStudyModalProps {
  project: ProjectItem;
  study: ProjectCaseStudy;
  onClose: () => void;
}

export function CaseStudyModal({ project, study, onClose }: CaseStudyModalProps) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const statusColor =
    study.statusKind === "live"
      ? "border-emerald-400/40 bg-emerald-500/10 text-emerald-300"
      : study.statusKind === "research"
        ? "border-sky-400/40 bg-sky-500/10 text-sky-300"
        : "border-amber-400/40 bg-amber-500/10 text-amber-300";

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-black/80 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${project.titlePrimary} Case Study`}
      onClick={onClose}
    >
      <div
        className="relative flex h-full w-full max-w-2xl flex-col overflow-hidden border-l border-white/15 bg-[#07080b] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Strip */}
        <div className="h-[3px] w-full" style={{ background: study.accentHex }} />

        {/* Sticky Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-5 sm:px-8">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="font-mono text-[10px] tracking-[0.18em] uppercase"
                style={{ color: study.accentHex }}
              >
                {project.index} · {project.category}
              </span>
              <span
                className={`rounded-full border px-2.5 py-0.5 font-mono text-[9px] tracking-[0.12em] uppercase ${statusColor}`}
              >
                {study.statusTag}
              </span>
            </div>
            <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white uppercase sm:text-4xl">
              {project.titlePrimary}
              {project.titleSecondary && (
                <span className="ml-2 font-light text-zinc-400">{project.titleSecondary}</span>
              )}
            </h2>
            <p className="mt-1 text-sm text-zinc-300">{project.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-zinc-300 transition-colors hover:border-white hover:text-white"
            aria-label="Close case study"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Editorial Body */}
        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6 sm:px-8">
          {/* Problem & Motivation */}
          <section>
            <h3
              className="font-mono text-[10px] tracking-[0.2em] uppercase"
              style={{ color: study.accentHex }}
            >
              01 // Problem &amp; Motivation
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-200">{study.problemStatement}</p>
            <p className="mt-2 text-xs leading-relaxed text-zinc-400">{study.motivation}</p>
          </section>

          {/* Solution */}
          <section className="border-t border-white/10 pt-6">
            <h3
              className="font-mono text-[10px] tracking-[0.2em] uppercase"
              style={{ color: study.accentHex }}
            >
              02 // Proposed Solution
            </h3>
            <p className="mt-2.5 text-sm leading-relaxed text-zinc-200">{study.solutionSummary}</p>
          </section>

          {/* Architecture & Pipeline */}
          <section className="border-t border-white/10 pt-6">
            <h3
              className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] uppercase"
              style={{ color: study.accentHex }}
            >
              <Layers size={12} />
              03 // System Architecture &amp; Pipeline
            </h3>
            <ol className="mt-3 space-y-2">
              {study.architecturePipeline.map((stage, i) => (
                <li
                  key={stage}
                  className="flex items-start gap-3 rounded-lg border border-white/[0.08] bg-white/[0.025] px-3.5 py-2.5"
                >
                  <span
                    className="mt-0.5 font-mono text-[10px] font-bold"
                    style={{ color: study.accentHex }}
                  >
                    0{i + 1}
                  </span>
                  <span className="text-xs leading-relaxed text-zinc-200 sm:text-sm">{stage}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* Technologies & Algorithms */}
          <section className="border-t border-white/10 pt-6">
            <h3
              className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] uppercase"
              style={{ color: study.accentHex }}
            >
              <Cpu size={12} />
              04 // Technologies &amp; Algorithms
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {study.algorithmsAndTech.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-white/15 bg-zinc-950 px-2.5 py-1 font-mono text-[10px] text-zinc-200"
                >
                  {tech}
                </span>
              ))}
            </div>
            {study.datasetsOrBenchmarks && (
              <p className="mt-3 text-xs text-zinc-400">
                <strong className="font-mono text-[10px] tracking-[0.12em] text-zinc-300 uppercase">
                  Dataset:{" "}
                </strong>
                {study.datasetsOrBenchmarks}
              </p>
            )}
          </section>

          {/* Individual Contribution & Verified Outcome */}
          <section className="grid gap-4 border-t border-white/10 pt-6 sm:grid-cols-2">
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
              <h3
                className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.18em] uppercase"
                style={{ color: study.accentHex }}
              >
                <User size={12} />
                My Contribution
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">{study.myContribution}</p>
            </div>
            <div className="rounded-lg border border-white/10 bg-white/[0.02] p-4">
              <h3 className="flex items-center gap-1.5 font-mono text-[10px] tracking-[0.18em] text-emerald-400 uppercase">
                <CheckCircle2 size={12} />
                Verified Status
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-zinc-300">{study.verifiedOutcome}</p>
            </div>
          </section>

          {/* Challenges & Limitations */}
          <section className="border-t border-white/10 pt-6">
            <h3 className="flex items-center gap-2 font-mono text-[10px] tracking-[0.2em] text-amber-400 uppercase">
              <ShieldAlert size={12} />
              Challenges, Limitations &amp; Transparency
            </h3>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-zinc-400">
              {study.challengesAndLimitations.map((c) => (
                <li key={c} className="flex gap-2">
                  <span className="text-zinc-600">—</span>
                  <span>{c}</span>
                </li>
              ))}
            </ul>
            <p className="mt-3 rounded border border-white/[0.08] bg-black/60 px-3 py-2 font-mono text-[10px] text-zinc-500">
              {study.note}
            </p>
          </section>
        </div>

        {/* Sticky Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-black/90 px-6 py-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-2.5">
            {study.liveUrl && (
              <a
                href={study.liveUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-2 font-mono text-[10px] font-semibold tracking-[0.12em] text-white uppercase hover:opacity-90"
                style={{ backgroundColor: study.accentHex }}
              >
                Visit Live Product
                <ArrowUpRight size={12} />
              </a>
            )}
            {study.repoUrl && (
              <a
                href={study.repoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-4 py-2 font-mono text-[10px] tracking-[0.12em] text-zinc-100 uppercase hover:border-white"
              >
                GitHub Repo
                <ArrowUpRight size={12} />
              </a>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/25 px-4 py-2 font-mono text-[10px] tracking-[0.12em] text-zinc-200 uppercase hover:border-white hover:text-white"
          >
            Return to Film
          </button>
        </div>
      </div>
    </div>
  );
}
