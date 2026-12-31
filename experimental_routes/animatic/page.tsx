import type { Metadata } from "next";
import { AnimaticExperience } from "@/components/animatic/AnimaticExperience";

export const metadata: Metadata = {
  title: "Phase 2 — Cinematic Animatic | Ashiq Rahman S",
  robots: { index: false, follow: false },
};

export default function AnimaticPage() {
  return <AnimaticExperience />;
}
