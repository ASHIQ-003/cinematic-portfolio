import type { Metadata } from "next";
import { ChoreographyPrototypes } from "@/components/motion-lab/ChoreographyPrototypes";

export const metadata: Metadata = {
  title: "Phase 14.1 — Signature Cinematic Choreography Prototypes",
  description:
    "Three asset-backed cinematic transition prototypes uniting Ashiq Rahman S.'s signature vermilion I beam across Hero, About Me Cycles renders, QueueFree, TurbofanGuard, and the closing monogram.",
  robots: { index: false, follow: false },
};

export default function MotionLabPage() {
  return <ChoreographyPrototypes />;
}
