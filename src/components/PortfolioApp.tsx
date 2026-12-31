"use client";

import { useCallback, useState } from "react";
import { SmoothScroll } from "./layout/SmoothScroll";
import { Navbar } from "./layout/Navbar";
import { CustomCursor } from "./ui/CustomCursor";
import { ChapterMarker } from "./sections/ChapterMarker";
import { Hero } from "./sections/Hero";
import { AboutIntro } from "./sections/AboutIntro";
import { Capabilities } from "./sections/Capabilities";
import { FeaturedWork } from "./sections/FeaturedWork";
import { Playground } from "./sections/Playground";
import { ContactFooter } from "./sections/ContactFooter";

export function PortfolioApp() {
  const [navVisible, setNavVisible] = useState(false);

  const handleIntroDone = useCallback(() => {
    setNavVisible(true);
  }, []);

  return (
    <SmoothScroll>
      <CustomCursor />
      <Navbar visible={navVisible} />
      <main>
        <Hero onIntroDone={handleIntroDone} />
        <ChapterMarker act="ACT II" label="CONVICTION · ABOUT" />
        <AboutIntro />
        <ChapterMarker act="ACT III" label="CRAFT · CAPABILITIES" />
        <Capabilities />
        <ChapterMarker act="ACT IV" label="PROOF · FEATURED ENGINEERING" />
        <FeaturedWork />
        <ChapterMarker act="ACT V" label="INTERACTION · PLAYGROUND" />
        <Playground />
      </main>
      <ContactFooter />
    </SmoothScroll>
  );
}
