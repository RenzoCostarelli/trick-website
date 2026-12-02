import { useRef } from "react";

import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { gsap, ScrollTrigger } from "@/lib/gsap";

export function About() {
  const sectionRef = useRef<HTMLElement>(null);

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap
        .timeline({ paused: true, defaults: { ease: "power3.out" } })
        .from("[data-about-intro]", { opacity: 0, y: 24, duration: 0.6 })
        .from(
          "[data-hex-tile]",
          { opacity: 0, scale: 0.8, duration: 0.5, stagger: 0.05 },
          "-=0.3",
        );

      ScrollTrigger.create({
        trigger: sectionRef.current,
        animation: tl,
        start: "top 70%",
        toggleActions: "play none none reverse",
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="about"
      ref={sectionRef}
      className="scroll-mt-24 relative overflow-hidden bg-trick-white py-24"
    >
      <div className="mx-auto max-w-7xl px-6 md:px-12">
        <div data-about-intro className="max-w-xl">
          <p className="font-trick-sans text-sm font-semibold tracking-widest text-trick-primary-500 uppercase">
            02 | About Us
          </p>
          <h2 className="mt-4 font-trick-heading text-4xl font-bold text-trick-black md:text-5xl">
            We are <span className="text-trick-secondary-300">Trick</span>
          </h2>
          <p className="mt-6 font-trick-sans text-trick-gray">
            Founded in 2010, Trick Studios is a leading provider of full-service
            co-development and work-for-hire solutions. With a team of over 300
            professionals and offices in Argentina and Los Angeles, we
            collaborate with partners worldwide to bring innovative gaming
            experiences to life.
          </p>
        </div>
      </div>
    </section>
  );
}
