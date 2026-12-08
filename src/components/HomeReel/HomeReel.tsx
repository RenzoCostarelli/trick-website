import { type RefObject, useRef } from "react";

import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";

const REEL_VIDEO =
  "https://res.cloudinary.com/dkgnaegp9/video/upload/q_auto/v1796167195/header-03_uvmk7l.mp4";

interface HomeReelProps {
  /** Shared with ReelVideo, which draws the panel on the WebGL stage */
  panelRef: RefObject<HTMLButtonElement | null>;
  videoRef: RefObject<HTMLVideoElement | null>;
  wipeRef: RefObject<HTMLSpanElement | null>;
}

/**
 * Video reel teaser: a panel in the v2 hero's shape (landscape: 16:9 on
 * small screens, 75% of the viewport height on desktop) with the footage
 * looping as its background. Clicking it will open the reel on YouTube —
 * navigation isn't wired yet.
 *
 * What you see of the panel is drawn on the WebGL stage by ReelVideo:
 * silhouette, footage, darkening gradient, entrance curtain, and the hexes
 * that lift under the cursor (and may cross the panel's edge). The DOM
 * here is the button (click, focus), the play button above the canvas,
 * the elements ReelVideo mirrors (the <video> is its texture source, the
 * curtain span its wipe), and a fallback: the same layers, clipped by CSS,
 * shown until WebGL draws its first frame (`data-webgl`).
 *
 * Entrance (triggered, not scrubbed): the panel rises and grows, a brand
 * curtain wipes off it while the footage settles from a zoom, then the
 * play button pops in. Each animated property has one owner: GSAP moves
 * the data-reel-* layers (WebGL follows them), hover effects live on
 * their inner elements.
 */
export function HomeReel({ panelRef, videoRef, wipeRef }: HomeReelProps) {
  const sectionRef = useRef<HTMLElement>(null);

  useIsomorphicLayoutEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;

    const reducedMotion = prefersReducedMotion();

    const ctx = gsap.context(() => {
      // Final state, no autoplay: the curtain only exists for the entrance
      // (scaled away rather than hidden: WebGL draws it from its scaleX)
      if (reducedMotion) {
        gsap.set("[data-reel-wipe]", { scaleX: 0 });
        return;
      }

      // Only decode the footage while the panel is on screen
      ScrollTrigger.create({
        trigger: "[data-reel-frame]",
        start: "top bottom",
        end: "bottom top",
        onToggle: ({ isActive }) => {
          if (isActive) void video.play().catch(() => {});
          else video.pause();
        },
      });

      const tl = gsap
        .timeline({ paused: true, defaults: { ease: "power4.out" } })
        .from(
          "[data-reel-frame]",
          { y: 96, scale: 0.9, autoAlpha: 0, duration: 1.2 },
          0.1,
        )
        .to(
          "[data-reel-wipe]",
          { scaleX: 0, duration: 1.1, ease: "expo.inOut" },
          0.3,
        )
        .from("[data-reel-media]", { scale: 1.3, duration: 1.6 }, 0.3)
        .from(
          "[data-reel-play]",
          {
            scale: 0,
            rotation: -90,
            autoAlpha: 0,
            duration: 0.8,
            ease: "back.out(1.6)",
          },
          1,
        )
        .from(
          "[data-reel-label]",
          { autoAlpha: 0, y: 12, duration: 0.6, ease: "power3.out" },
          1.2,
        );

      ScrollTrigger.create({
        trigger: section,
        start: "top 70%",
        animation: tl,
        toggleActions: "play none none reverse",
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [videoRef]);

  return (
    <section
      id="reel"
      ref={sectionRef}
      aria-label="Showreel"
      // Positioned so it paints above the fixed WebGL canvas (z-10)
      className="relative z-20 px-6 py-24 md:px-[5.4vw] md:py-32"
    >
      {/* TODO: becomes a link to the reel on YouTube */}
      <button
        ref={panelRef}
        data-reel-frame
        type="button"
        aria-label="Watch the Trick Studios showreel"
        className="group clip-rounded-mask relative isolate block aspect-video w-full cursor-pointer overflow-hidden bg-trick-black outline-none data-webgl:bg-transparent lg:aspect-auto lg:h-[75vh]"
      >
        <span data-reel-media className="absolute inset-0 block">
          {/* Hidden once WebGL draws it; still sets where the footage
              sits, so its zooms (entrance, hover) carry over */}
          <video
            ref={videoRef}
            src={REEL_VIDEO}
            muted
            loop
            playsInline
            crossOrigin="anonymous"
            preload="metadata"
            aria-hidden="true"
            className="size-full object-cover transition-transform duration-1000 ease-premium group-hover:scale-105 group-focus-visible:scale-105 group-data-webgl:opacity-0"
          />
        </span>

        {/* Fallback only: WebGL draws this gradient itself (same values,
            in ReelVideo/shaders.ts) */}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-t from-trick-night/70 via-trick-night/20 to-transparent transition-opacity duration-700 ease-premium group-hover:opacity-60 group-focus-visible:opacity-60 group-data-webgl:hidden"
        />

        {/* Brand curtain the entrance wipes off the footage. GSAP keeps
            scaling it once WebGL takes over; WebGL draws it from that */}
        <span
          ref={wipeRef}
          data-reel-wipe
          aria-hidden="true"
          className="absolute inset-0 origin-right bg-linear-to-r from-trick-primary-300 via-trick-primary-600 to-trick-accent-500 group-data-webgl:invisible"
        />

        <span className="absolute inset-0 flex flex-col items-center justify-center gap-4 md:gap-6">
          <span data-reel-play className="block">
            {/* Raised-button idiom: white face slides onto a cyan shadow.
                Only when this square itself is hovered (its own group/play),
                or when the panel has keyboard focus */}
            <span className="group/play relative block size-16 [--play-shift:0.375rem] md:size-24 lg:size-28">
              <span className="clip-mask absolute inset-0 translate-x-(--play-shift) translate-y-(--play-shift) bg-trick-secondary-200 [--clip-cut-size:1rem] md:[--clip-cut-size:1.5rem]" />
              <span className="clip-mask absolute inset-0 flex items-center justify-center bg-trick-white text-trick-primary-800 transition-transform duration-500 ease-premium [--clip-cut-size:1rem] group-hover/play:translate-x-(--play-shift) group-hover/play:translate-y-(--play-shift) group-focus-visible:translate-x-(--play-shift) group-focus-visible:translate-y-(--play-shift) md:[--clip-cut-size:1.5rem]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-[38%] fill-current"
                >
                  <path d="M6 3.5v17a1 1 0 0 0 1.53.85l13.5-8.5a1 1 0 0 0 0-1.7L7.53 2.65A1 1 0 0 0 6 3.5Z" />
                </svg>
              </span>
            </span>
          </span>
          <span
            data-reel-label
            className="block font-trick-heading text-sm font-semibold tracking-[0.2em] text-trick-white uppercase md:text-base"
          >
            Play reel
          </span>
        </span>
      </button>
    </section>
  );
}
