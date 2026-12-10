import { useCallback, useRef, useState } from "react";

import { ClientLogos } from "@/components/ClientLogos";
import { Header } from "@/components/Header";
import { HeroHexes } from "@/components/HeroHexes";
import { HeroLockup } from "@/components/HeroLockup";
import { HomeAbout } from "@/components/HomeAbout";
import { HomeHero } from "@/components/HomeHero";
import { HomeReel } from "@/components/HomeReel";
import { HomeServices } from "@/components/HomeServices";
import { HomeWork } from "@/components/HomeWork";
import { ReelVideo } from "@/components/ReelVideo";
import { WebGLStage } from "@/components/WebGLStage";

/**
 * Sections are their own components; this page only wires the pieces that
 * span several of them: the WebGL stage (hero hexes that regroup for the
 * about section and then, one of them, for the services section's
 * bottom-left corner; the reel's footage drawn under its DOM panel) and the fixed
 * logo overlay that docks into the header.
 */
export function Home() {
  const heroRef = useRef<HTMLElement>(null);
  const aboutRef = useRef<HTMLElement>(null);
  const servicesRef = useRef<HTMLElement>(null);
  const reelPanelRef = useRef<HTMLButtonElement>(null);
  const reelVideoRef = useRef<HTMLVideoElement>(null);
  const reelWipeRef = useRef<HTMLSpanElement>(null);
  const [heroIntroSettled, setHeroIntroSettled] = useState(false);
  const handleIntroSettle = useCallback(() => setHeroIntroSettled(true), []);

  return (
    <>
      {/* The logo lives in HeroLockup and docks into the header's top-left
          on scroll, so the header shows neither its own logo nor hides */}
      <Header showLogo={false} hideOnScroll={false} variant="outline" />
      <main className="relative isolate min-h-svh bg-trick-night">
        <WebGLStage>
          <HeroHexes
            sectionRef={heroRef}
            nextSectionRef={aboutRef}
            servicesSectionRef={servicesRef}
            onIntroSettle={handleIntroSettle}
          />
          <ReelVideo
            panelRef={reelPanelRef}
            videoRef={reelVideoRef}
            wipeRef={reelWipeRef}
          />
        </WebGLStage>

        <HomeHero ref={heroRef} />
        {/* Positioned so it paints above the fixed canvas (z-10) */}
        <div className="relative z-20 pt-25">
          <ClientLogos />
        </div>
        <HomeAbout ref={aboutRef} />
        <HomeServices ref={servicesRef} />
        <HomeWork />
        <HomeReel
          panelRef={reelPanelRef}
          videoRef={reelVideoRef}
          wipeRef={reelWipeRef}
        />

        {/* Fixed layer (z-30, above every section). Must come after the
            sections it reads refs from: React attaches refs in tree order
            during the same pass that runs layout effects */}
        <HeroLockup play={heroIntroSettled} sectionRef={heroRef} />
      </main>
    </>
  );
}
