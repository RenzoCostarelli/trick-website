import { useId } from "react";

import { HEX_WIDTH, hexOutline } from "@/lib/hex";

import type { FrameTone, Service } from "./services";

/*
 * Per tone: the card frame's gradient (Tailwind) and the same two colors
 * as SVG gradient stops for the badge's frame.
 */
const TONES: Record<FrameTone, { frame: string; from: string; to: string }> = {
  violet: {
    frame: "from-trick-primary-500 to-trick-secondary-300",
    from: "[stop-color:var(--color-trick-primary-500)]",
    to: "[stop-color:var(--color-trick-secondary-300)]",
  },
  magenta: {
    frame: "from-trick-accent-300 to-trick-accent-600",
    from: "[stop-color:var(--color-trick-accent-300)]",
    to: "[stop-color:var(--color-trick-accent-600)]",
  },
  cyan: {
    frame: "from-trick-secondary-300 to-trick-primary-500",
    from: "[stop-color:var(--color-trick-secondary-300)]",
    to: "[stop-color:var(--color-trick-primary-500)]",
  },
  sunset: {
    frame: "from-trick-primary-400 to-trick-accent-300",
    from: "[stop-color:var(--color-trick-primary-400)]",
    to: "[stop-color:var(--color-trick-accent-300)]",
  },
};

/*
 * The logo silhouette from lib/hex (the same outline the WebGL hexes are
 * cut to) as an SVG path: 1 unit tall, centered on the origin. Symmetric
 * about the x axis, so SVG's y-down doesn't matter.
 */
const HEX_PATH = `${hexOutline(8)
  .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(4)} ${p.y.toFixed(4)}`)
  .join("")}Z`;

// The WebGL hexes' frame, in shape units: the outline grown by its width
// and pushed down-right (0.55 x the width at -40°), behind the face. A
// badge is small, so the frame is thicker than on the hero's big hexes.
const BADGE_FRAME = 0.05;
const BADGE_SHIFT_X = BADGE_FRAME * 0.55 * Math.cos((40 * Math.PI) / 180);
const BADGE_SHIFT_Y = BADGE_FRAME * 0.55 * Math.sin((40 * Math.PI) / 180);
const BADGE_PAD = BADGE_FRAME + 0.04;
const BADGE_VIEWBOX = [
  -HEX_WIDTH / 2 - BADGE_PAD,
  -0.5 - BADGE_PAD,
  HEX_WIDTH + 2 * BADGE_PAD,
  1 + 2 * BADGE_PAD,
].join(" ");

interface HexBadgeProps {
  service: Service;
}

/** Icon on a logo hex: violet face over a frame in the card's tone */
function HexBadge({ service }: HexBadgeProps) {
  const id = useId();
  const tone = TONES[service.tone];
  const Icon = service.icon;

  return (
    <span
      data-service-badge
      className="relative block aspect-[0.91/1] w-20 shrink-0 self-start md:w-24"
    >
      <svg
        viewBox={BADGE_VIEWBOX}
        aria-hidden="true"
        className="absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <linearGradient id={`${id}-frame`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" className={tone.from} />
            <stop offset="1" className={tone.to} />
          </linearGradient>
          <linearGradient id={`${id}-face`} x1="1" y1="0" x2="0" y2="1">
            <stop offset="0" className="[stop-color:var(--color-trick-primary-400)]" />
            <stop offset="1" className="[stop-color:var(--color-trick-primary-800)]" />
          </linearGradient>
        </defs>
        <path
          d={HEX_PATH}
          fill={`url(#${id}-frame)`}
          transform={`translate(${BADGE_SHIFT_X} ${BADGE_SHIFT_Y}) scale(${1 + 2 * BADGE_FRAME})`}
        />
        <path d={HEX_PATH} fill={`url(#${id}-face)`} />
      </svg>
      <Icon className="absolute inset-0 m-auto size-[46%] text-trick-white" />
    </span>
  );
}

/*
 * Same family as the portfolio cards (HomeWork/WorkCard): cut-corner face
 * in the reel panel's proportions (fillet 0.319 x cut as clip-mask's
 * tangent length, corners 0.154 x cut) over the hexes' hard colored
 * shadow, the shape grown by --frame-w and pushed down-right. Static: the
 * cards aren't clickable, so no hover lift.
 */
const SHAPE =
  "[--clip-cut-size:var(--card-cut)] [--clip-radius:calc(var(--card-cut)*0.154)] [--clip-round:calc(var(--card-cut)*0.319)]";
const FRAME_SHAPE =
  "[--clip-cut-size:calc(var(--card-cut)+var(--frame-w)*0.5858)] [--clip-radius:calc(var(--card-cut)*0.154+var(--frame-w))] [--clip-round:calc((var(--card-cut)*0.77+var(--frame-w))*0.4142)]";

interface ServiceCardProps {
  service: Service;
}

export function ServiceCard({ service }: ServiceCardProps) {
  return (
    <article
      data-service-card
      className="relative flex [--card-cut:1.75rem] [--frame-sx:calc(var(--frame-w)*0.42)] [--frame-sy:calc(var(--frame-w)*0.354)] [--frame-w:0.4375rem] md:[--card-cut:2.25rem]"
    >
      <span
        aria-hidden="true"
        className={`clip-mask absolute -inset-(--frame-w) translate-x-(--frame-sx) translate-y-(--frame-sy) bg-linear-to-br ${TONES[service.tone].frame} ${FRAME_SHAPE}`}
      />

      <div
        className={`clip-mask relative flex flex-1 flex-col gap-6 bg-trick-night p-7 sm:flex-row sm:gap-7 md:p-9 ${SHAPE}`}
      >
        {/* Soft brand glow from the top-left, behind the content */}
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-linear-to-br from-trick-primary-700/35 via-trick-primary-900/10 to-transparent"
        />
        <HexBadge service={service} />
        <div className="relative">
          <h3 className="font-trick-heading text-lg leading-tight font-black tracking-wide text-balance text-trick-sky uppercase md:text-xl">
            {service.title}
          </h3>
          <p className="mt-3 font-trick-sans text-base leading-relaxed text-trick-white md:text-[1.0625rem] [&_strong]:font-extrabold">
            {service.body}
          </p>
        </div>
      </div>
    </article>
  );
}
