import type { Metadata } from "next";
import { MotionLabExperience } from "@/components/motion-lab/MotionLabExperience";

export const metadata: Metadata = {
  title: "Motion Lab (Phase 14) — Ashiq Rahman S",
  description:
    "Isolated Phase 14 motion-direction prototype demonstrating signature vermilion I continuity, directional spline particle morphs, condensed neural match-cut bridge, distinct project motion languages, and finale monogram convergence.",
  robots: { index: false, follow: false },
};

export default function MotionLabPage() {
  return <MotionLabExperience />;
}
