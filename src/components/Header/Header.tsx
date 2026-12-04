import { useRef } from "react";

import { Button } from "@/components/Button";
import { Logo } from "@/components/Logo";
import { useIsomorphicLayoutEffect } from "@/hooks/useIsomorphicLayoutEffect";
import { gsap, prefersReducedMotion, ScrollTrigger } from "@/lib/gsap";
import { onHeroIntroDone, pageHasHero } from "@/lib/heroIntro";

const NAV_LINKS = [
  { label: "Services", href: "#services" },
  { label: "About Us", href: "#about" },
  { label: "Work with Us", href: "#careers" },
];

/*
 * panel:   solid white panel, inset to line up with the v2 hero's framed panel
 * outline: frosted glass with a hairline border, close to the viewport
 *          edges, for full-bleed heroes
 */
const VARIANT_STYLES = {
  panel: {
    header:
      "t-[calc(var(--hero-inset)+1rem)] pr-[calc(var(--hero-inset)+1rem)] pl-[calc(var(--hero-inset)+1.5rem)] md:pt-[calc(var(--hero-inset)+2.125rem)] md:pr-[calc(var(--hero-inset)+4.5rem)] md:pl-[calc(var(--hero-inset)+4.625rem)]",
    panel: "bg-trick-white/90 backdrop-blur-[5px]",
    nav: "gap-12.5 text-lg text-trick-primary-800",
    link: "hover:text-trick-primary-500",
  },
  outline: {
    header: "px-4 pt-4 md:px-8 md:pt-6",
    // Frosted glass: a faint tint plus a strong blur keeps the links legible
    // over the hex artwork without hiding it
    panel:
      "bg-linear-to-br from-trick-white/14 to-trick-white/4 backdrop-blur-xl backdrop-saturate-150",
    // Tighter below lg so the panel leaves room for the docked hero logo
    nav: "gap-8 text-base text-trick-white lg:gap-12.5 lg:text-lg",
    link: "hover:text-trick-secondary-200",
  },
};

interface HeaderProps {
  /** Hide the logo on pages whose hero already shows it large */
  showLogo?: boolean;
  /** Slide away while scrolling down, back on scrolling up */
  hideOnScroll?: boolean;
  variant?: keyof typeof VARIANT_STYLES;
}

export function Header({
  showLogo = true,
  hideOnScroll = true,
  variant = "panel",
}: HeaderProps) {
  const headerRef = useRef<HTMLElement>(null);

  useIsomorphicLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const header = headerRef.current;
      if (!header || !hideOnScroll) return;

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

    // Entrance: waits for the Hero's intro so the page builds in one sequence.
    // Children are animated (not the header itself) so it never fights the
    // hide-on-scroll tween above. On pages without a Hero it isn't needed.
    let unsubscribe = () => {};
    if (pageHasHero() && !prefersReducedMotion()) {
      ctx.add(() => {
        // from() tweens render their start state immediately, so everything
        // stays hidden (and unclickable, via autoAlpha) until play()
        const intro = gsap.timeline({
          paused: true,
          defaults: { ease: "power3.out" },
        });
        if (showLogo) {
          intro.from("[data-header-logo]", { autoAlpha: 0, x: -24, duration: 0.6 });
        }
        intro
          .from(
            "[data-header-panel]",
            { autoAlpha: 0, yPercent: -60, duration: 0.7 },
            "<0.1",
          )
          .from(
            "[data-header-link]",
            { autoAlpha: 0, y: -10, duration: 0.4, stagger: 0.07 },
            "-=0.35",
          )
          .from(
            "[data-header-cta]",
            { autoAlpha: 0, scale: 0.9, duration: 0.5, ease: "back.out(2)" },
            "-=0.25",
          );
        unsubscribe = onHeroIntroDone(() => intro.play());
      });
    }

    return () => {
      unsubscribe();
      ctx.revert();
    };
  }, [showLogo, hideOnScroll]);

  const styles = VARIANT_STYLES[variant];

  return (
    <header
      ref={headerRef}
      className={`pointer-events-none fixed inset-x-0 top-0 z-50 ${styles.header}`}
    >
      <div
        className={`flex items-center ${showLogo ? "justify-between" : "justify-end"}`}
      >
        {showLogo && (
          <Logo data-header-logo className="pointer-events-auto h-10 md:h-12.5" />
        )}
        <div
          data-header-panel
          className={`clip-mask pointer-events-auto relative flex h-16.25 items-center gap-7 pr-3 pl-3 [--clip-cut-size:0.875rem] [--clip-round:0.3125rem] [--clip-radius:0.1875rem] md:pl-8 ${styles.panel}`}
        >
          {variant === "outline" && (
            <span
              aria-hidden
              className="clip-mask-outline pointer-events-none absolute inset-0 bg-trick-white/35"
            />
          )}
          <nav
            className={`hidden items-center font-trick-heading font-light tracking-[0.05em] uppercase md:flex ${styles.nav}`}
          >
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                data-header-link
                href={link.href}
                className={`transition-colors ${styles.link}`}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div data-header-cta>
            <Button href="#contact">Contact Us</Button>
          </div>
        </div>
      </div>
    </header>
  );
}
