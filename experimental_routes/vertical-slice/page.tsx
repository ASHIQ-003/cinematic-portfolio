import type { Metadata } from "next";
import { VerticalSliceExperience } from "@/components/vertical-slice/VerticalSliceExperience";

export const metadata: Metadata = {
  title: "Phase 3 — Vertical Slice Proof of Concept | Ashiq Rahman S",
  robots: { index: false, follow: false },
};

export default function VerticalSlicePage() {
  return <VerticalSliceExperience />;
}
