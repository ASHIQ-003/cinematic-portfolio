"use client";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, SkipForward, X } from "lucide-react";
import { useSmoothScroll } from "./SmoothScroll";
import { soundEngine } from "@/lib/sound";

interface Chapter {
  act: string;
  title: string;
  target: string | number;
  dwellMs: number;
  chimeHz: number;
}

const CHAPTERS: Chapter[] = [
  { act: "ACT I", title: "EMERGENCE", target: 0, dwellMs: 5500, chimeHz: 440 },
  { act: "ACT II", title: "CONVICTION", target: "#about", dwellMs: 7500, chimeHz: 493.88 },
  { act: "ACT III", title: "CRAFT", target: "#capabilities", dwellMs: 6500, chimeHz: 523.25 },
  { act: "ACT IV", title: "QUEUEFREE & WORK", target: "#projects", dwellMs: 14000, chimeHz: 587.33 },
  { act: "ACT V", title: "AI THAT SHIPS", target: "#play", dwellMs: 7500, chimeHz: 659.25 },
  { act: "FINALE", title: "WHAT'S NEXT", target: "#contact", dwellMs: 7000, chimeHz: 783.99 },
];

interface FilmDirectorHUDProps {
  active: boolean;
  onExit: () => void;
}

export function FilmDirectorHUD({ active, onExit }: FilmDirectorHUDProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const { scrollTo } = useSmoothScroll();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!active) {
      if (timerRef.current) clearTimeout(timerRef.current);
      setChapterIdx(0);
      setPaused(false);
      return;
    }
    // Auto-start ambient soundscape on Film Mode entry if not already active
    if (!soundEngine.isEnabled()) {
      soundEngine.unmute();
    }
  }, [active]);

  useEffect(() => {
    if (!active || paused) return;

    const current = CHAPTERS[chapterIdx];
    scrollTo(current.target);
    soundEngine.playChime(current.chimeHz);

    timerRef.current = setTimeout(() => {
      if (chapterIdx < CHAPTERS.length - 1) {
        setChapterIdx((i) => i + 1);
      } else {
        onExit();
      }
    }, current.dwellMs);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [active, paused, chapterIdx, scrollTo, onExit]);

  if (!active) return null;

  const current = CHAPTERS[chapterIdx];
  const progressPct = ((chapterIdx + 1) / CHAPTERS.length) * 100;

  return (
    <>
      {/* 2.39:1 Theatrical Widescreen Letterbox Matte Bars */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 z-[65] h-7 bg-black/95 transition-transform duration-700 ease-out sm:h-9"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[65] h-9 bg-black/95 transition-transform duration-700 ease-out sm:h-12"
      />

      {/* Razor-thin top cinema progress hairline */}
      <div
        aria-hidden="true"
        className="fixed inset-x-0 top-0 z-[70] h-[2px] bg-white/10"
      >
        <div
          className="h-full bg-[#ff3b1d] transition-all duration-700 ease-out"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Floating Minimalist Film Director Control Pill */}
      <div
        role="region"
        aria-label="Directed Film Mode Controls"
        className="fixed bottom-5 left-1/2 z-[70] flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/15 bg-black/88 px-4 py-2 backdrop-blur-md shadow-2xl"
      >
        <div className="flex items-center gap-2 pr-2 font-mono text-[10px] tracking-[0.14em] uppercase">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#ff3b1d]" />
          <span className="text-[#ff3b1d]">{current.act}</span>
          <span className="hidden text-zinc-300 sm:inline">· {current.title}</span>
        </div>

        <div className="h-3.5 w-px bg-white/15" />

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-label={paused ? "Resume film walkthrough" : "Pause film walkthrough"}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-zinc-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          {paused ? <Play size={13} /> : <Pause size={13} />}
        </button>

        <button
          type="button"
          onClick={() => {
            if (chapterIdx < CHAPTERS.length - 1) {
              setChapterIdx((i) => i + 1);
            } else {
              onExit();
            }
          }}
          aria-label="Skip to next chapter"
          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-zinc-200 transition-colors hover:bg-white/10 hover:text-white"
        >
          <SkipForward size={13} />
        </button>

        <button
          type="button"
          onClick={onExit}
          aria-label="Exit film mode"
          className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[9px] tracking-[0.1em] text-zinc-200 uppercase transition-colors hover:bg-[#ff3b1d] hover:text-white"
        >
          <X size={11} />
          Exit
        </button>
      </div>
    </>
  );
}
