"use client";

import { useMemo, useState } from "react";
import { ArrowUpRight, FolderGit2, Lock, Search, Sparkles } from "lucide-react";
import {
  ARCHIVE_CATEGORIES,
  ENGINEERING_ARCHIVE,
  type ArchiveCategory,
} from "@/data/engineeringArchive";

interface EngineeringArchiveProps {
  onOpenCaseStudy?: (projectId: string) => void;
}

export function EngineeringArchive({ onOpenCaseStudy }: EngineeringArchiveProps) {
  const [activeCategory, setActiveCategory] = useState<ArchiveCategory>("All");
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string>("ai-os");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ENGINEERING_ARCHIVE.filter((p) => {
      const catOk = activeCategory === "All" || p.categories.includes(activeCategory);
      if (!catOk) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.domain.toLowerCase().includes(q) ||
        p.categories.some((c) => c.toLowerCase().includes(q)) ||
        p.stack.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, query]);

  const activeItem =
    filtered.find((p) => p.id === selectedId) ?? filtered[0] ?? ENGINEERING_ARCHIVE[0];

  return (
    <div className="site-container flex h-full w-full flex-col justify-center py-5">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-3 border-b border-white/15 pb-3.5 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[10px] tracking-[0.2em] text-[#ff3b1d] uppercase">
            CURATED ENGINEERING INDEX · {ENGINEERING_ARCHIVE.length} PROJECTS
          </p>
          <h2 className="mt-0.5 font-display text-2xl leading-none font-extrabold tracking-tight text-[#f5f5f5] uppercase sm:text-4xl">
            Everything I&apos;ve Built.
          </h2>
        </div>

        {/* Search + GitHub Link */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={12}
              className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-zinc-400"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search stack or project..."
              aria-label="Search engineering archive"
              className="w-48 rounded-full border border-white/20 bg-black/80 py-1.5 pr-3 pl-7 font-mono text-[10px] text-zinc-100 placeholder:text-zinc-400 focus:border-[#ff3b1d] focus:outline-none sm:w-56"
            />
          </div>

          <a
            href="https://github.com/ASHIQ-003"
            target="_blank"
            rel="noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/25 bg-white/[0.04] px-3.5 py-1.5 font-mono text-[10px] font-semibold tracking-[0.12em] text-zinc-100 uppercase transition-colors hover:border-[#ff3b1d] hover:text-[#ff3b1d]"
          >
            <FolderGit2 size={11} />
            GitHub
            <ArrowUpRight size={11} />
          </a>
        </div>
      </div>

      {/* Multi-Category Filter Pills */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {ARCHIVE_CATEGORIES.map((cat) => {
          const active = cat === activeCategory;
          const count =
            cat === "All"
              ? ENGINEERING_ARCHIVE.length
              : ENGINEERING_ARCHIVE.filter((p) => p.categories.includes(cat)).length;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full border px-2.5 py-1 font-mono text-[9px] tracking-[0.1em] uppercase transition-colors ${
                active
                  ? "border-[#ff3b1d] bg-[#ff3b1d] text-white"
                  : "border-white/15 bg-black/60 text-zinc-200 hover:border-white/40 hover:text-white"
              }`}
            >
              {cat} <span className="ml-0.5 opacity-75">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Two-Column Zero-Nested-Scroll Exhibition */}
      <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-[1.22fr_0.98fr] lg:items-start">
        {/* Left: High-Contrast Editorial Index (ALL 15 rows visible — NO inner scrollbar!) */}
        <ul className="divide-y divide-white/[0.11] border-t border-b border-white/[0.11]">
          {filtered.map((item, idx) => {
            const isSelected = activeItem?.id === item.id;
            return (
              <li key={item.id}>
                <button
                  type="button"
                  onMouseEnter={() => setSelectedId(item.id)}
                  onFocus={() => setSelectedId(item.id)}
                  onClick={() => {
                    setSelectedId(item.id);
                    onOpenCaseStudy?.(item.id);
                  }}
                  className={`flex w-full items-center justify-between gap-3 py-1.5 text-left transition-colors sm:py-[7px] ${
                    isSelected ? "text-white" : "text-zinc-300 hover:text-white"
                  }`}
                >
                  <div className="flex min-w-0 items-baseline gap-2.5">
                    <span
                      className={`font-mono text-[9px] tabular-nums ${
                        isSelected ? "font-bold text-[#ff3b1d]" : "text-zinc-400"
                      }`}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <span
                      className={`truncate font-display text-sm tracking-tight uppercase sm:text-[15px] ${
                        isSelected ? "font-extrabold text-white" : "font-semibold"
                      }`}
                    >
                      {item.title}
                    </span>
                    {(item.featuredArchive || item.flagship) && (
                      <Sparkles
                        size={10}
                        className={
                          item.featuredArchive ? "shrink-0 text-[#ff3b1d]" : "shrink-0 text-zinc-400"
                        }
                      />
                    )}
                    {item.visibility === "Private" && (
                      <Lock size={9} className="shrink-0 text-zinc-400" />
                    )}
                  </div>

                  <div className="hidden shrink-0 items-center gap-3 sm:flex">
                    <span className="font-mono text-[9px] tracking-[0.1em] text-zinc-400 uppercase">
                      {item.categories.slice(0, 2).join(" / ")}
                    </span>
                    <ArrowUpRight
                      size={12}
                      className={isSelected ? "text-[#ff3b1d]" : "text-zinc-500"}
                    />
                  </div>
                </button>
              </li>
            );
          })}
          {filtered.length === 0 && (
            <li className="py-6 text-center font-mono text-xs text-zinc-400">
              No projects match &ldquo;{query}&rdquo;.
            </li>
          )}
        </ul>

        {/* Right: Active Visual Preview Pane with Smooth Fade/Reveal Transition */}
        {activeItem && (
          <aside
            key={activeItem.id}
            className="animate-[fadeIn_280ms_ease-out] overflow-hidden rounded-xl border border-white/15 bg-gradient-to-b from-zinc-950/95 to-black"
          >
            {/* Visual Preview Header (Authentic Cycles Render OR Stylized Architecture Diagram Banner) */}
            {activeItem.previewImage ? (
              <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-white/10 bg-[#050507]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeItem.previewImage}
                  alt={`${activeItem.title} preview`}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black to-transparent" />
                <span className="absolute right-3 bottom-2 rounded-full border border-white/20 bg-black/75 px-2 py-0.5 font-mono text-[8px] tracking-[0.12em] text-zinc-200 uppercase">
                  Cycles Render Preview
                </span>
              </div>
            ) : (
              <div className="relative flex aspect-[16/9] w-full flex-col justify-between overflow-hidden border-b border-white/10 bg-[radial-gradient(circle_at_top_right,rgba(255,59,29,0.22),transparent_60%),linear-gradient(135deg,#0d0f15_0%,#050507_100%)] p-4">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[9px] tracking-[0.18em] text-[#ff3b1d] uppercase">
                    ARCHITECTURE PIPELINE
                  </span>
                  <span className="font-mono text-[8px] tracking-[0.12em] text-zinc-400 uppercase">
                    {activeItem.status}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {(activeItem.architecture ?? activeItem.highlights).slice(0, 4).map((step, si) => (
                    <div
                      key={step}
                      className="flex items-center gap-2 rounded border border-white/10 bg-black/60 px-2.5 py-1"
                    >
                      <span className="font-mono text-[8px] font-bold text-[#ff3b1d]">
                        0{si + 1}
                      </span>
                      <span className="truncate font-mono text-[10px] text-zinc-200">{step}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata & Actions */}
            <div className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-[9px] font-semibold tracking-[0.16em] text-[#ff3b1d] uppercase">
                  {activeItem.categories.join(" · ")}
                </span>
                <span className="rounded-full border border-white/15 bg-black/70 px-2.5 py-0.5 font-mono text-[8px] tracking-[0.12em] text-zinc-200 uppercase">
                  {activeItem.status}
                </span>
              </div>

              <h3 className="mt-1.5 font-display text-xl leading-tight font-extrabold text-[#f5f5f5] uppercase sm:text-2xl">
                {activeItem.title}
              </h3>
              <p className="mt-0.5 font-mono text-[9px] tracking-[0.1em] text-zinc-400 uppercase">
                {activeItem.domain}
              </p>
              <p className="mt-2 text-xs leading-relaxed text-zinc-200">
                {activeItem.summary}
              </p>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeItem.highlights.map((h) => (
                  <span
                    key={h}
                    className="rounded border border-white/15 bg-white/[0.04] px-2 py-0.5 font-mono text-[8px] text-zinc-200"
                  >
                    {h}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
                {onOpenCaseStudy && (
                  <button
                    type="button"
                    onClick={() => onOpenCaseStudy(activeItem.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#ff3b1d] px-3.5 py-1.5 font-mono text-[9px] font-semibold tracking-[0.12em] text-white uppercase hover:bg-[#ff563a]"
                  >
                    Open Case Study
                    <ArrowUpRight size={11} />
                  </button>
                )}
                {activeItem.githubUrl && (
                  <a
                    href={activeItem.githubUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 font-mono text-[9px] font-semibold tracking-[0.12em] text-zinc-100 uppercase hover:border-white"
                  >
                    GitHub Repo
                    <ArrowUpRight size={11} />
                  </a>
                )}
                {activeItem.liveUrl && (
                  <a
                    href={activeItem.liveUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/25 px-3.5 py-1.5 font-mono text-[9px] font-semibold tracking-[0.12em] text-zinc-100 uppercase hover:border-white"
                  >
                    Live Site
                    <ArrowUpRight size={11} />
                  </a>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
