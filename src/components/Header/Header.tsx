import { useRef } from "react";

import { Button } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { gsap, ScrollTrigger } from "@/lib/gsap";

const NAV_LINKS = [
  { label: "Services", href: "#services" },
  { label: "About Us", href: "#about" },
  { label: "Work with Us", href: "#careers" },
];

export function Header() {
  const headerRef = useRef<HTMLElement>(null);

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const header = headerRef.current;
      if (!header) return;

      const hideTween = gsap
        .timeline({ paused: true })
        .to(header, { yPercent: -100, duration: 0.4, ease: "power3.inOut" });

      ScrollTrigger.create({
        start: "top top",
        end: "max",
        onUpdate: (self) => {
          if (self.direction === 1 && self.scroll() > 120) {
            hideTween.play();
          } else {
            hideTween.reverse();
          }
        },
      });
    }, headerRef);

    return () => ctx.revert();
  }, []);

  return (
    <header
      ref={headerRef}
      className="pointer-events-none fixed inset-x-0 top-0 z-50 t-[calc(var(--hero-inset)+1rem)] pr-[calc(var(--hero-inset)+1rem)] pl-[calc(var(--hero-inset)+1.5rem)] md:pt-[calc(var(--hero-inset)+2.125rem)] md:pr-[calc(var(--hero-inset)+4.5rem)] md:pl-[calc(var(--hero-inset)+4.625rem)]"
    >
      <div className="flex items-center justify-between">
        <Logo className="pointer-events-auto h-10 md:h-12.5" />
        <div className="clip-mask pointer-events-auto flex h-16.25 items-center gap-7 bg-trick-white/90 pr-3 pl-3 backdrop-blur-[5px] [--clip-cut-size:0.875rem] [--clip-round:0.3125rem] [--clip-radius:0.1875rem] md:pl-8">
          <nav className="hidden items-center gap-12.5 font-trick-heading text-lg font-light tracking-[0.05em] text-trick-primary-800 uppercase md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="transition-colors hover:text-trick-primary-500"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <Button href="#contact">Contact Us</Button>
        </div>
      </div>
    </header>
  );
}
