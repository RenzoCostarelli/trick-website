import { type Ref, useRef } from "react";

import { Button } from "@/components/Button";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";

interface HomeAboutProps {
  ref?: Ref<HTMLElement>;
}

/**
 * The section after the hero. The hero hexes regroup on its right half
 * once it's reached (see HeroHexes), so the copy sits on the left on
 * desktop, vertically centered, and above the hex cluster on portrait
 * screens. It rises in on the same scroll point the hexes move on.
 */
export function HomeAbout({ ref }: HomeAboutProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const content = contentRef.current;
    if (!content || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: "power3.out" } })
        .from("[data-about-reveal]", {
          autoAlpha: 0,
          y: 32,
          duration: 0.9,
          stagger: 0.1,
        })
        .from(
          "[data-about-rule]",
          { scaleX: 0, transformOrigin: "0 50%", duration: 0.8 },
          0.2,
        );

      // Same line as the hexes' regroup (HeroHexes MORPH_START), measured
      // on the section itself
      ScrollTrigger.create({
        trigger: content.parentElement,
        start: "top 50%",
        animation: tl,
        toggleActions: "play none none reverse",
      });
    }, contentRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={ref}
      aria-labelledby="about-title"
      className="relative z-20 flex min-h-svh items-start px-6 pt-24 pb-16 md:px-[5.4vw] md:pt-28 landscape:items-center landscape:py-24"
    >
      <div
        ref={contentRef}
        className="max-w-xl landscape:w-[38vw] landscape:max-w-[44rem]"
      >
        <h2
          id="about-title"
          data-about-reveal
          // On phones the copy scales with the screen height, like the hex
          // cluster below it, so short screens don't run the two together
          className="font-trick-sans text-[clamp(2rem,4.8svh,2.5rem)] leading-[0.95] font-extrabold tracking-tight text-trick-white md:text-[clamp(2.75rem,3.4vw+0.75rem,4.5rem)]"
        >
          About Us
        </h2>
        <span
          data-about-rule
          aria-hidden="true"
          className="mt-5 block h-0.5 w-28 bg-trick-sky md:mt-6"
        />

        <div className="mt-5 space-y-4 font-trick-sans text-[clamp(0.875rem,1.9svh,1rem)] leading-snug text-trick-white md:mt-6 md:space-y-6 md:text-lg lg:text-[clamp(1.125rem,0.6vw+0.75rem,1.375rem)]">
          <p data-about-reveal>
            We are a{" "}
            <strong className="font-bold text-trick-sky">
              co-development and work-for-hire studio
            </strong>{" "}
            with around 300 team members and offices in Argentina and Los
            Angeles.
          </p>
          <p data-about-reveal>
            Founded in 2010, we’ve completed over 100 projects and specialize in
            full-service game development, having well-established relationships
            with well-known partners like Zynga, Scopely, 2K, Telltale Games,
            Free Range Games, and many others.
          </p>
        </div>

        <div data-about-reveal className="mt-8 md:mt-10">
          <Button href="#services" variant="raised" arrow>
            Learn More
          </Button>
        </div>
      </div>
    </section>
  );
}
