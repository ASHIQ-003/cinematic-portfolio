import type { Metadata, Viewport } from "next";
import { Inter, Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { PORTFOLIO } from "@/data/portfolio";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
  weight: ["400", "500", "600", "700"],
});

const interTight = Inter_Tight({
  subsets: ["latin"],
  variable: "--font-inter-tight",
  display: "swap",
  weight: ["600", "700", "800"],
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["400", "500"],
});

export const viewport: Viewport = {
  themeColor: "#000000",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: `${PORTFOLIO.identity.fullName} — Founder & CTO | AI/ML Engineer`,
  description:
    "Personal portfolio of Ashiq Rahman S — Founder & CTO at QueueFree Technologies, AI/ML Engineer, and Software Developer building intelligent real-world systems.",
  keywords: [
    "Ashiq Rahman S",
    "QueueFree Technologies",
    "AI/ML Engineer",
    "Founder",
    "CTO",
    "Software Developer",
    "Deep Learning",
    "Healthcare SaaS",
    "Chennai",
  ],
  authors: [{ name: PORTFOLIO.identity.fullName, url: PORTFOLIO.identity.github }],
  openGraph: {
    type: "website",
    title: `${PORTFOLIO.identity.fullName} — Founder & CTO | AI/ML Engineer`,
    description:
      "Building intelligent systems that solve meaningful real-world problems. Founder & CTO of QueueFree Technologies.",
    siteName: PORTFOLIO.identity.fullName,
  },
  twitter: {
    card: "summary_large_image",
    title: `${PORTFOLIO.identity.fullName} — Founder & CTO | AI/ML Engineer`,
    description:
      "Building intelligent systems that solve meaningful real-world problems.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: PORTFOLIO.identity.fullName,
    jobTitle: "Founder & CTO, AI/ML Engineer",
    worksFor: {
      "@type": "Organization",
      name: PORTFOLIO.identity.company,
      url: PORTFOLIO.identity.companyUrl,
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "Hindustan Institute of Technology and Science, Chennai",
    },
    url: PORTFOLIO.identity.companyUrl,
    sameAs: [PORTFOLIO.identity.github, PORTFOLIO.identity.linkedin],
  };

  return (
    <html
      lang="en"
      className={`${inter.variable} ${interTight.variable} ${jetbrainsMono.variable}`}
    >
      <body className="bg-black text-white antialiased selection:bg-[#ff3b1d] selection:text-white">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd) }}
        />
        {children}
      </body>
    </html>
  );
}
