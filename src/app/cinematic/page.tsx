import type { Metadata } from "next";
import { CinematicFilmExperience } from "@/components/cinematic/CinematicFilmExperience";

export const metadata: Metadata = {
  title: "Cinematic Film Experience — Ashiq Rahman S",
  description:
    "Interactive animated film experience showcasing Ashiq Rahman S: continuous glyph opening, portrait particle stream, 3D neural-to-hospital morph, and turbofan PBR cutaway.",
};

export default function CinematicPage() {
  return <CinematicFilmExperience />;
}
