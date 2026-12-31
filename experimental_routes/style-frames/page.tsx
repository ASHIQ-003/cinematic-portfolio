import type { Metadata } from "next";
import { StyleFramesGallery } from "@/components/style-frames/StyleFramesGallery";

export const metadata: Metadata = {
  title: "Phase 1 — Visual Style Frames | Ashiq Rahman S",
  robots: { index: false, follow: false },
};

export default function StyleFramesPage() {
  return <StyleFramesGallery />;
}
