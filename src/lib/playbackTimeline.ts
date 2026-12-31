export type PlaybackMode = "showreel" | "full";

export interface TimelineSegment {
  id: string;
  label: string;
  start: number;
  end: number;
  durationSec: Record<PlaybackMode, number>;
  /** If true, autoplay pauses automatically once the visitor enters this segment so they can interact freely. */
  autoPauseOnEnter?: boolean;
}

/**
 * Adaptive, chapter-specific playback timeline.
 * Separates energetic transition zones from comfortable reading holds (~150–180 WPM + visual inspection time).
 *
 * Total durations (excluding user-controlled Archive):
 * - Showreel:        ~110s (1m 50s) — fast, high-impact visual tour
 * - Full Experience: ~304s (5m 04s) — documentary pacing with full reading holds
 */
export const PLAYBACK_SEGMENTS: TimelineSegment[] = [
  {
    id: "hero",
    label: "Hero",
    start: 0.0,
    end: 0.032,
    durationSec: { showreel: 5, full: 8 },
  },
  {
    id: "about",
    label: "About Me",
    start: 0.032,
    end: 0.205,
    durationSec: { showreel: 20, full: 46 },
  },
  {
    id: "mind",
    label: "Engineering Mind",
    start: 0.205,
    end: 0.265,
    durationSec: { showreel: 6, full: 9 },
  },
  {
    id: "work",
    label: "Featured Projects",
    start: 0.265,
    end: 0.84,
    // 7 flagship projects -> 9s each in Showreel (63s), 30s each in Full Experience (210s = 7.5s per beat)
    durationSec: { showreel: 63, full: 210 },
  },
  {
    id: "journey",
    label: "Journey",
    start: 0.84,
    end: 0.898,
    durationSec: { showreel: 8, full: 19 },
  },
  {
    id: "archive",
    label: "Engineering Archive",
    start: 0.898,
    end: 0.956,
    durationSec: { showreel: 10, full: 18 },
    // Play Film introduces Archive smoothly and continues into Finale; manual interaction pauses immediately.
    autoPauseOnEnter: false,
  },
  {
    id: "finale",
    label: "Finale",
    start: 0.956,
    end: 1.0,
    durationSec: { showreel: 8, full: 12 },
  },
];

export function getSegmentAt(progress: number): TimelineSegment {
  const p = Math.min(1, Math.max(0, progress));
  return (
    PLAYBACK_SEGMENTS.find((s) => p >= s.start && p < s.end) ??
    PLAYBACK_SEGMENTS[PLAYBACK_SEGMENTS.length - 1]
  );
}

/**
 * Returns normalized scroll speed (delta progress per second) at the current scroll ratio.
 * Keeps transitions energetic while holding narrative sections long enough to read comfortably.
 * When `wordCount` is supplied in Full mode, reading holds dynamically adapt to 160 WPM.
 */
export function getPlaybackRate(
  progress: number,
  mode: PlaybackMode,
  wordCount?: number
): number {
  const seg = getSegmentAt(progress);
  const span = Math.max(0.001, seg.end - seg.start);
  const dur = seg.durationSec[mode];

  if (seg.id === "work") {
    const stageLocal = (progress - seg.start) / span;
    const withinProject = (stageLocal * 7) % 1;
    const withinBeat = (withinProject * 4) % 1;
    // Dynamic WPM scaling for Full mode reading holds
    const wpmFactor =
      mode === "full" && typeof wordCount === "number" && wordCount > 0
        ? Math.min(1.35, Math.max(0.65, 7.5 / estimateReadingSeconds(wordCount, 2.2)))
        : 1.0;
    const factor = withinBeat < 0.14 || withinBeat > 0.86 ? 1.65 : 0.85 * wpmFactor;
    return (span / dur) * factor;
  }

  return span / dur;
}

export function getTotalDurationLabel(mode: PlaybackMode): string {
  const totalSec = PLAYBACK_SEGMENTS.reduce(
    (sum, s) => sum + s.durationSec[mode],
    0
  );
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `~${m}:${String(s).padStart(2, "0")}`;
}

/** Estimate comfortable reading duration (in seconds) at 160 WPM + visual inspection buffer. */
export function estimateReadingSeconds(wordCount: number, visualBufferSec = 2.0): number {
  return Math.max(3.5, wordCount / (160 / 60) + visualBufferSec);
}
