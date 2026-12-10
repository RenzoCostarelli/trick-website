import type { Work, WorkCategory } from "./works";

/** Frame gradient per category, from the hero hexes' frame palette */
const FRAME_GRADIENT: Record<WorkCategory, string> = {
  "Mobile Game Development": "from-trick-primary-500 to-trick-secondary-300",
  "PC/Console Game Development": "from-trick-accent-300 to-trick-accent-600",
  "Web Game Development": "from-trick-primary-400 to-trick-accent-300",
};

/*
 * The reel panel's silhouette (lib/cutPanel.ts), stood up: cut-corner mask
 * with the cut at 9.2% of the short side (the card's width, via `cqw` on
 * the slide's container), wide fillets on the cut's joints and small radii
 * on the square corners, in the panel's proportions. clip-mask's
 * --clip-round is a tangent length: fillet radius 0.77 x cut at a 45° turn
 * gives 0.77 * tan(22.5°) = 0.319 x cut.
 *
 * Frame: the hexes' hard colored shadow. The same shape grown by
 * --frame-w and pushed down-right (0.55 x the width at -40°, as in
 * heroLayout.ts), behind the face: thin on the top-left, thick on the
 * bottom-right. Growing the shape by w grows the cut by w * (2 - √2) and
 * every radius by w. It gets its own clip-mask, so it can stick out of the
 * face's (see the ui-styles skill).
 *
 * Hover lifts the face up-left off its frame (the reel tiles' idiom): the
 * frame reads thicker on the bottom-right.
 */
const SHAPE =
  "[--clip-cut-size:var(--card-cut)] [--clip-radius:calc(var(--card-cut)*0.154)] [--clip-round:calc(var(--card-cut)*0.319)]";
const FRAME_SHAPE =
  "[--clip-cut-size:calc(var(--card-cut)+var(--frame-w)*0.5858)] [--clip-radius:calc(var(--card-cut)*0.154+var(--frame-w))] [--clip-round:calc((var(--card-cut)*0.77+var(--frame-w))*0.4142)]";

interface WorkCardProps {
  work: Work;
}

/** Must sit inside a size container (`@container`): the cut scales with its width */
export function WorkCard({ work }: WorkCardProps) {
  return (
    <article
      data-work-card
      className="group relative aspect-3/4 [--card-cut:9.2cqw] [--frame-sx:calc(var(--frame-w)*0.42)] [--frame-sy:calc(var(--frame-w)*0.354)] [--frame-w:0.5rem] [--lift:0.3125rem]"
    >
      <span
        aria-hidden="true"
        className={`clip-mask absolute -inset-(--frame-w) translate-x-(--frame-sx) translate-y-(--frame-sy) bg-linear-to-br ${FRAME_GRADIENT[work.category]} ${FRAME_SHAPE}`}
      />

      <div
        className={`clip-mask absolute inset-0 overflow-hidden bg-trick-dark transition-transform duration-500 ease-premium group-hover:-translate-x-(--lift) group-hover:-translate-y-(--lift) ${SHAPE}`}
      >
        <img
          src={work.image}
          alt=""
          loading="lazy"
          draggable={false}
          className="absolute inset-0 size-full object-cover transition-transform duration-1000 ease-premium group-hover:scale-105"
        />
        <span
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-trick-night via-trick-night/60 to-transparent"
        />

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-[7cqw] pr-[12cqw]">
          <h3 className="order-2 font-trick-heading text-[clamp(1.25rem,7.5cqw,2rem)] leading-[1.05] font-black text-trick-white">
            {work.title}
          </h3>
          <p className="order-1 font-trick-heading text-[clamp(0.6875rem,3.4cqw,0.875rem)] font-semibold tracking-[0.14em] text-trick-sky uppercase">
            {work.category}
          </p>
        </div>
      </div>
    </article>
  );
}
