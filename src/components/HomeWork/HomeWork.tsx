import { useCallback, useRef, useState } from "react";
import type { Swiper as SwiperClass } from "swiper";
import { A11y, Keyboard } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";

import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";

import { WorkCard } from "./WorkCard";
import { WORKS } from "./works";

interface NavButtonProps {
  direction: "prev" | "next";
  disabled: boolean;
  onClick: () => void;
}

/** Raised-button idiom (like the reel's play button): white face slides onto a cyan shadow */
function NavButton({ direction, disabled, onClick }: NavButtonProps) {
  return (
    <button
      type="button"
      aria-label={direction === "prev" ? "Previous work" : "Next work"}
      disabled={disabled}
      onClick={onClick}
      className="group relative size-12 cursor-pointer outline-none [--nav-shift:0.3125rem] disabled:pointer-events-none disabled:opacity-40 md:size-14"
    >
      <span
        aria-hidden="true"
        className="clip-mask absolute inset-0 translate-x-(--nav-shift) translate-y-(--nav-shift) bg-trick-secondary-200 [--clip-cut-size:0.75rem]"
      />
      <span
        aria-hidden="true"
        className="clip-mask absolute inset-0 flex items-center justify-center bg-trick-white text-trick-primary-800 transition-transform duration-500 ease-premium [--clip-cut-size:0.75rem] group-hover:translate-x-(--nav-shift) group-hover:translate-y-(--nav-shift) group-focus-visible:translate-x-(--nav-shift) group-focus-visible:translate-y-(--nav-shift)"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.25}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`size-5 md:size-6 ${direction === "prev" ? "rotate-180" : ""}`}
        >
          <path d="M5 12h14M13 6l6 6-6 6" />
        </svg>
      </span>
    </button>
  );
}

/**
 * Portfolio carousel ("Selected Work"): vertical cards in the reel panel's
 * cut-corner shape with the hexes' hard colored shadow (see WorkCard),
 * 1.25 per view on phones and 3.25 on desktop, the next one peeking at the
 * viewport's right edge.
 *
 * Entrance (triggered, not scrubbed): the
 * title and rule rise in, then the cards. GSAP owns the data-work-* layers;
 * the cards' hover lives on their inner elements.
 */
export function HomeWork() {
  const ref = useRef<HTMLElement>(null);
  const [swiper, setSwiper] = useState<SwiperClass | null>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const syncEdges = useCallback((instance: SwiperClass) => {
    setEdges((previous) =>
      previous.start === instance.isBeginning && previous.end === instance.isEnd
        ? previous
        : { start: instance.isBeginning, end: instance.isEnd },
    );
  }, []);

  // The track ends with the same gutter it starts with: the container's
  // left padding (5.4vw on desktop, so it's read, not hardcoded)
  const matchGutter = useCallback((instance: SwiperClass, update: boolean) => {
    const gutter = parseFloat(getComputedStyle(instance.el).paddingLeft) || 0;
    if (instance.params.slidesOffsetAfter === gutter) return;
    instance.params.slidesOffsetAfter = gutter;
    if (update) instance.update();
  }, []);

  useIsomorphicLayoutEffect(() => {
    const section = ref.current;
    if (!section || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: "power3.out" } })
        .from("[data-work-reveal]", { autoAlpha: 0, y: 32, duration: 0.9 })
        .from(
          "[data-work-rule]",
          { scaleX: 0, transformOrigin: "0 50%", duration: 0.8 },
          0.2,
        )
        .from(
          "[data-work-card]",
          { autoAlpha: 0, y: 72, duration: 1.1, stagger: 0.08, ease: "power4.out" },
          0.15,
        )
        .from("[data-work-nav]", { autoAlpha: 0, y: 16, duration: 0.6 }, 0.6);

      ScrollTrigger.create({
        trigger: section,
        start: "top 70%",
        animation: tl,
        toggleActions: "play none none reverse",
      });
    }, section);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="work"
      ref={ref}
      aria-labelledby="work-title"
      // Positioned so it paints above the fixed WebGL canvas (z-10)
      className="relative z-20 py-28 md:py-40"
    >
      <div className="px-6 md:px-[5.4vw]">
        <h2
          id="work-title"
          data-work-reveal
          className="font-trick-sans text-[clamp(2rem,4.8svh,2.5rem)] leading-[0.95] font-extrabold tracking-tight text-trick-white md:text-[clamp(2.75rem,3.4vw+0.75rem,4.5rem)]"
        >
          Selected Work
        </h2>
        <span
          data-work-rule
          aria-hidden="true"
          className="mt-5 block h-0.5 w-28 bg-trick-sky md:mt-6"
        />
      </div>

      {/* Bleeds off the right edge (left padding only); the vertical padding
          leaves room for the cards' frames and hover lift, which Swiper's
          overflow would otherwise clip.
          Slide widths are CSS ("auto"), not slidesPerView: Swiper takes
          slidesOffsetAfter out of the width it shares between slides, which
          would show more than a quarter of the next card. Each width is
          (track - gaps) / visible cards, with the gaps of spaceBetween at
          the same breakpoints (Tailwind md / lg = 768 / 1024) */}
      <Swiper
        modules={[A11y, Keyboard]}
        slidesPerView="auto"
        spaceBetween={20}
        breakpoints={{
          768: { spaceBetween: 28 },
          1024: { spaceBetween: 36 },
        }}
        keyboard={{ enabled: true, onlyInViewport: true }}
        grabCursor
        onSwiper={(instance) => {
          setSwiper(instance);
          syncEdges(instance);
        }}
        onInit={(instance) => matchGutter(instance, true)}
        onBeforeResize={(instance) => matchGutter(instance, false)}
        onSlideChange={syncEdges}
        onReachBeginning={syncEdges}
        onReachEnd={syncEdges}
        onFromEdge={syncEdges}
        onResize={syncEdges}
        className="mt-10 pt-3 pb-6 pl-6 md:mt-14 md:pl-[5.4vw]"
      >
        {WORKS.map((work) => (
          <SwiperSlide
            key={work.title}
            className="@container w-[calc((100%_-_20px)/1.25)] md:w-[calc((100%_-_2*28px)/2.25)] lg:w-[calc((100%_-_3*36px)/3.25)]"
          >
            <WorkCard work={work} />
          </SwiperSlide>
        ))}
      </Swiper>

      <div
        data-work-nav
        className="mt-6 flex justify-end gap-4 px-6 md:mt-8 md:px-[5.4vw]"
      >
        <NavButton
          direction="prev"
          disabled={edges.start}
          onClick={() => swiper?.slidePrev()}
        />
        <NavButton
          direction="next"
          disabled={edges.end}
          onClick={() => swiper?.slideNext()}
        />
      </div>
    </section>
  );
}
