import { type MouseEvent, useMemo, useRef } from "react";

import { AchievementToasts } from "@/components/AchievementToasts";
import { Button } from "@/components/Button";
import { HeroCube, type PointerState } from "@/components/HeroCube";
import { StatsBar } from "@/components/StatsBar";
import { VideoCanvas } from "@/components/VideoCanvas";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { gsap, prefersReducedMotion, SplitText } from "@/lib/gsap";
import { markHeroIntroDone } from "@/lib/heroIntro";

const HERO_VIDEO =
  "https://res.cloudinary.com/dkgnaegp9/video/upload/q_auto/v1796167195/header-03_uvmk7l.mp4";

export function Hero() {
  const sectionRef = useRef<HTMLElement>(null);
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);
  const pointer = useRef<PointerState>({ x: 0, y: 0 });

  const handlePointerMove = (event: MouseEvent<HTMLElement>) => {
    const bounds = sectionRef.current?.getBoundingClientRect();
    if (!bounds) return;
    pointer.current = {
      x: ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
      y: -(((event.clientY - bounds.top) / bounds.height) * 2 - 1),
    };
  };

  useIsomorphicLayoutEffect(() => {
    if (prefersReducedMotion()) {
      markHeroIntroDone();
      return;
    }

    const root = sectionRef.current;
    if (!root) return;
    let cancelled = false;

    const ctx = gsap.context(() => {
      // Hidden until the brand fonts load, so SplitText measures lines with
      // Neris/Nunito instead of the fallback font
      gsap.set("[data-hero-content]", { autoAlpha: 0 });
    }, root);

    void document.fonts.ready.then(() => {
      if (cancelled) return;
      ctx.add(() => {
        const eyebrow = SplitText.create(
          root.querySelector("[data-hero-eyebrow]"),
          { type: "lines", mask: "lines" },
        );
        const copy = SplitText.create(root.querySelector("[data-hero-copy]"), {
          type: "lines",
          mask: "lines",
        });

        gsap.set("[data-hero-content]", { autoAlpha: 1 });
        gsap
          .timeline({
            defaults: { ease: "power4.out" },
            // Restore the original markup so the text re-wraps on resize
            onComplete: () => {
              eyebrow.revert();
              copy.revert();
            },
          })
          .from(eyebrow.lines, { yPercent: 110, duration: 0.8, stagger: 0.08 })
          .from(
            "[data-hero-word]",
            { yPercent: 110, duration: 1, stagger: 0.06 },
            "-=0.5",
          )
          // The gradient line moves as one block: transforming children of a
          // bg-clip-text element can make the text disappear in Chrome
          .from("[data-hero-gradient]", { yPercent: 110, duration: 1 }, "-=0.8")
          .from(
            copy.lines,
            { yPercent: 110, duration: 0.8, stagger: 0.08 },
            "-=0.6",
          )
          .from(
            "[data-hero-cta]",
            { autoAlpha: 0, y: 16, duration: 0.6 },
            "-=0.5",
          )
          .call(markHeroIntroDone);
      });
    });

    return () => {
      cancelled = true;
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      data-hero
      onMouseMove={handlePointerMove}
      className="relative overflow-hidden bg-mesh-trick p-(--hero-inset) [--stats-h:14rem] md:[--stats-h:9.8125rem]"
    >
      <div className="relative">
        {/*
          Purple backdrop shared with the stats strip. It starts where the
          panel's bottom-right diagonal cut begins (clip-rounded-mask cuts the
          bottom 12.07% of the panel), so the cut reveals purple instead of
          the page: 12.07% of the panel = 12.07% of (wrapper - stats height).
        */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[calc(12.07%+0.8793*var(--stats-h))] rounded-b-[1.0625rem] bg-linear-to-r from-trick-primary-300 via-trick-primary-600 to-trick-accent-500"
        />
        <div className="relative">
          <div className="clip-rounded-mask [--clip-cut-size:4rem] isolate relative flex h-[calc(100svh-2*var(--hero-inset))] w-full items-end bg-trick-black py-12">
            <VideoCanvas
              src={HERO_VIDEO}
              paused={reducedMotion}
              voxels={!reducedMotion}
            />
            {/* Darkens the left side so the headline stays legible over the footage */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-linear-to-r from-trick-black/60 via-trick-black/20 to-transparent"
            />
            {/* <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-5 hidden w-1/2 lg:block lg:w-2/5"
            >
              <HeroCube pointer={pointer} />
            </div> */}
            <div
              data-hero-content
              className="relative z-10 mx-auto w-full px-6 md:px-20"
            >
              <p
                data-hero-eyebrow
                className="text-overline font-trick-sans italic leading-none font-black tracking-[0.15em]  uppercase"
              >
                We grew up
                <br />
                playing videogames
              </p>
              <h1 className="text-display font-trick-heading uppercase leading-[0.92] font-bold tracking-[-0.03em] text-trick-white">
                <span className="block overflow-hidden pb-1">
                  <span className="flex gap-x-5">
                    <span data-hero-word className="inline-block">
                      Now
                    </span>
                    <span data-hero-word className="inline-block">
                      we
                    </span>
                  </span>
                </span>
                <span className="block overflow-hidden pb-1">
                  <span
                    data-hero-gradient
                    className="flex gap-x-5 font-trick-heading font-black italic bg-linear-to-tr from-trick-secondary-300 to-trick-primary-500 to-60% bg-clip-text text-transparent"
                  >
                    <span>make</span>
                    <span>them</span>
                  </span>
                </span>
              </h1>
              <p
                data-hero-copy
                className="mt-6 max-w-203 font-trick-sans text-[clamp(1.125rem,1vw+0.5rem,1.875rem)] leading-[1.13] font-semibold text-balance text-trick-white"
              >
                Your trusted external development partner for full-service game
                development, co-development and live services.
              </p>
              <div data-hero-cta className="mt-10">
                <Button href="#get-started">Get Started</Button>
              </div>
            </div>
          </div>
          {/* Inset clears the panel's diagonal bottom-right cut */}
          <div className="absolute right-20 bottom-16 z-10 hidden lg:block">
            <AchievementToasts />
          </div>
        </div>
        <StatsBar />
      </div>
      {/* Film-grain texture over the mesh gradient for depth */}
      {/* <div className="bg-noise pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" /> */}
    </section>
  );
}
