import type { RefObject } from "react";

import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";

import { ServiceCard } from "./ServiceCard";
import { SERVICES } from "./services";

interface HomeServicesProps {
  /** Shared with HeroHexes: its artwork hexes line up along this section's bottom */
  ref: RefObject<HTMLElement | null>;
}

/**
 * "What We Do": the four services as cards (see ServiceCard), two rows of
 * two on desktop that step down to the right, one column on phones. Once
 * the user is halfway through, the hero's artwork hexes leave the about
 * section and line up along this one's bottom (HeroHexes, `services`
 * placements): the bottom padding is their room, sized to the line (one
 * row on desktop, a three-row honeycomb on portrait screens).
 *
 * Entrance (triggered, not scrubbed): title and rule, then the cards,
 * their badges popping in last. GSAP owns the data-services-* /
 * data-service-* layers.
 */
export function HomeServices({ ref }: HomeServicesProps) {
  useIsomorphicLayoutEffect(() => {
    const section = ref.current;
    if (!section || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: "power3.out" } })
        .from("[data-services-reveal]", { autoAlpha: 0, y: 32, duration: 0.9 })
        .from(
          "[data-services-rule]",
          { scaleX: 0, transformOrigin: "0 50%", duration: 0.8 },
          0.2,
        )
        .from(
          "[data-service-card]",
          { autoAlpha: 0, y: 64, duration: 1.1, stagger: 0.12, ease: "power4.out" },
          0.25,
        )
        .from(
          "[data-service-badge]",
          {
            scale: 0,
            rotation: -30,
            duration: 0.8,
            stagger: 0.12,
            ease: "back.out(1.6)",
          },
          0.6,
        );

      ScrollTrigger.create({
        trigger: section,
        start: "top 65%",
        animation: tl,
        toggleActions: "play none none reverse",
      });
    }, section);

    return () => ctx.revert();
  }, [ref]);

  const rows = [SERVICES.slice(0, 2), SERVICES.slice(2)];

  return (
    <section
      id="services"
      ref={ref}
      aria-labelledby="services-title"
      // Positioned so it paints above the fixed WebGL canvas (z-10). On
      // portrait screens the about section's hex cluster hangs past its
      // bottom, hence the deeper top padding there
      className="relative z-20 px-6 pt-60 pb-[calc(43lvh+2rem)] md:px-[5.4vw] landscape:pt-40 landscape:pb-[calc(30lvh+3rem)]"
    >
      <h2
        id="services-title"
        data-services-reveal
        className="font-trick-sans text-[clamp(2rem,4.8svh,2.5rem)] leading-[0.95] font-extrabold tracking-tight text-trick-white md:text-[clamp(2.75rem,3.4vw+0.75rem,4.5rem)]"
      >
        What We Do
      </h2>
      <span
        data-services-rule
        aria-hidden="true"
        className="mt-5 block h-0.5 w-28 bg-trick-sky md:mt-6"
      />

      {/* Rows step down to the right */}
      <div className="mt-12 flex flex-col gap-8 md:mt-16 md:gap-10 lg:gap-14">
        {rows.map((row, i) => (
          <div
            key={i}
            className={`grid gap-8 md:grid-cols-2 md:gap-10 ${i === 0 ? "lg:mr-[14vw]" : "lg:ml-[14vw]"}`}
          >
            {row.map((service) => (
              <ServiceCard key={service.title} service={service} />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}
