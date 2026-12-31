import type { Metadata } from "next";
import { ProductionPortfolio } from "@/components/production/ProductionPortfolio";

export const metadata: Metadata = {
  title: "Ashiq Rahman S — Founder & CTO | AI/ML Engineer",
  description:
    "Cinematic interactive engineering portfolio of Ashiq Rahman S — Founder & CTO of QueueFree Technologies, AI/ML Engineer, and Software Developer.",
};

export default function ProductionPage() {
  return <ProductionPortfolio />;
}
