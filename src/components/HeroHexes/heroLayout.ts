import { type Color, MathUtils } from "three";

import { STAGE_CAMERA_Z, STAGE_VIEW_HEIGHT } from "@/components/WebGLStage";
import { cssColor } from "@/lib/cssColor";
import { HexField, type HexLook } from "@/lib/hex";

/**
 * The hero composition, transcribed from the reference frame. Hexes are
 * placed by where they appear on screen (x/y/h in this frame's px); their
 * depth only drives parallax and draw order, so at rest the scene matches
 * the reference whatever the depths are.
 */
export const FRAME = { width: 1863, height: 1043 };

/**
 * Portrait viewports (height >= width, same as CSS `orientation: portrait`)
 * use their own composition on a phone-sized frame. HeroLockup switches
 * with Tailwind's `portrait:` variant to match.
 */
export const MOBILE_FRAME = { width: 390, height: 844 };
export const isPortrait = (width: number, height: number) => height >= width;

/*
 * On wide portrait screens (tablets) a plain cover-fit lets the width win
 * and blows the phone frame up ~2x, cropping both hex clusters. The scale
 * is capped at this much over the height-fit; the frame then ends up a bit
 * narrower than the screen, and the hexes hanging off its edges fill the
 * sides. Mirrored in HeroLockup's portrait `--fpx`.
 */
const PORTRAIT_MAX_OVERSCALE = 1.25;

/** On-screen px per frame px (same math as HeroLockup's `--fpx`) */
function frameScale(portrait: boolean, width: number, height: number) {
  if (!portrait) return Math.max(width / FRAME.width, height / FRAME.height);
  const fitHeight = height / MOBILE_FRAME.height;
  return Math.max(fitHeight, Math.min(width / MOBILE_FRAME.width, fitHeight * PORTRAIT_MAX_OVERSCALE));
}

// Placeholder art until the real hero images exist: one layer each
export const HERO_IMAGES = [
  "/images/portfolio/port-1.png",
  "/images/portfolio/port-2.png",
  "/images/portfolio/port-3.png",
  "/images/portfolio/port-4.png",
  "/images/case-studies/wolf-among-us-2.png",
  "/images/case-studies/stumble-guys.png",
  "/images/case-studies/monopoly-go.png",
];

type Ramp = "primary" | "secondary" | "accent";
type Shade = 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900;
/** A `--color-trick-*` token */
type Token = `${Ramp}-${Shade}` | "night";

interface Border {
  from: Token;
  to: Token;
  /** Gradient direction in degrees: 0 = from left to right, -90 = top to bottom */
  angle: number;
  alpha: number;
  /** Average thickness in FRAME px */
  width: number;
  /** How far the frame is pushed down-right, FRAME px */
  shift: number;
}

/*
 * Artwork frames are thin on the top-left and thick on the bottom-right,
 * like a hard shadow: on the reference's largest hex the frame is ~7px
 * wide and pushed ~(3, 2.5)px down-right, i.e. a shift of 0.55x the width
 * at -40deg.
 */
const FRAME_SHIFT_RATIO = 0.55;
const FRAME_SHIFT_ANGLE = -40 * MathUtils.DEG2RAD;

export interface HeroHexSpec {
  /** Center of the whole hex (frame included) as seen on screen, FRAME px */
  x: number;
  y: number;
  /** Height of the whole hex (frame included) as seen on screen, FRAME px */
  h: number;
  /** World units: 0 = screen plane, negative = further away */
  z: number;
  /** Index into HERO_IMAGES */
  image?: number;
  imageAlpha?: number;
  /** Edge and image blur, FRAME px */
  blur?: number;
  fill?: [Token, number];
  border?: Border;
  /**
   * Where the hex sits in the next section's composition (FRAME px, as
   * seen on screen, same depth). Hexes without one stay put: they're the
   * shared background.
   */
  to?: Placement;
  /** Portrait hero placement (MOBILE_FRAME px). Background hexes without one are spread automatically. */
  mobile?: Placement;
  /** Portrait placement in the next section's composition */
  mobileTo?: Placement;
  /**
   * Where the hex sits once the user is halfway through the services
   * section ("What We Do"): a second move, from the next section's
   * composition. Needs `to` (and `mobileServices` alongside `mobileTo`).
   */
  services?: Placement;
  mobileServices?: Placement;
}

/**
 * Where a hex sits in one composition. Border, shift and blur scale with
 * `h` relative to the spec's own size unless `blur` is given (px).
 */
interface Placement {
  x: number;
  y: number;
  h: number;
  imageAlpha?: number;
  blur?: number;
  /**
   * What the placement rides with. "top" (default): the frame is laid out
   * from the section's top, like the hero's and the next section's.
   * "bottom": from its bottom, as if the section's bottom met the
   * viewport's, for hexes in a section's lower corner whatever its height.
   */
  anchor?: "top" | "bottom";
}

/** hero, next = the section after the hero (about), services = the one after that */
export type Composition = "hero" | "next" | "services";

const frame = (
  from: Token,
  to: Token,
  angle: number,
  alpha: number,
  width: number,
): Border => ({
  from,
  to,
  angle,
  alpha,
  width,
  shift: width * FRAME_SHIFT_RATIO,
});

// Background outlines: an even ring, no shadow offset
const ring = (alpha: number, width: number): Border => ({
  ...frame("primary-900", "primary-700", -90, alpha, width),
  shift: 0,
});

/**
 * A placement measures the whole hex as seen; the shape (image area) is
 * that minus the frame. The frame's box is the shape's grown by its width
 * and moved by its shift, so the shape sits up-left of the visual center.
 * The frame keeps its proportion to the hex at any size. (Frame px have y
 * pointing down, hence the sign on y.)
 */
function shapeOf(spec: HeroHexSpec, placement: Placement = spec) {
  const ratio = placement.h / spec.h;
  const width = (spec.border?.width ?? 0) * ratio;
  const shift = (spec.border?.shift ?? 0) * ratio;
  return {
    x: placement.x - Math.cos(FRAME_SHIFT_ANGLE) * shift,
    y: placement.y + Math.sin(FRAME_SHIFT_ANGLE) * shift,
    h: placement.h - 2 * width,
  };
}

function placementOf(spec: HeroHexSpec, composition: Composition, portrait: boolean): Placement {
  if (portrait) {
    if (composition === "services" && spec.mobileServices) return spec.mobileServices;
    if (composition !== "hero" && spec.mobileTo) return spec.mobileTo;
    if (spec.mobile) return spec.mobile;
    // Background: spread the desktop backdrop over the portrait frame,
    // smaller so the soft shapes still overlap into a haze
    return {
      x: (spec.x / FRAME.width) * MOBILE_FRAME.width,
      y: (spec.y / FRAME.height) * MOBILE_FRAME.height,
      h: spec.h * 0.45,
    };
  }
  if (composition === "services" && spec.services) return spec.services;
  if (composition !== "hero" && spec.to) return spec.to;
  return spec;
}

/*
 * What We Do: every artwork hex lines up along the bottom of the section,
 * riding with its bottom edge. Desktop: one row of ten across the frame,
 * the end ones cut by the viewport's sides, each nudged up or down off
 * the line (`dy`, FRAME px) so it doesn't read as a ruler. Portrait: a 3-4-3 honeycomb
 * like the about section's, the middle row half a step over and cut too.
 * Slots are given to hexes roughly in the order they sit in the about
 * composition, so the move doesn't cross them over.
 */
const LINE_Y = 893;
const LINE_H = 200;
const HONEYCOMB_H = 124;
const line = (x: number, dy: number): Placement => ({
  x,
  y: LINE_Y + dy,
  h: LINE_H,
  imageAlpha: 1,
  blur: 0,
  anchor: "bottom",
});
const honeycomb = (x: number, y: number): Placement => ({
  x,
  y,
  h: HONEYCOMB_H,
  imageAlpha: 1,
  blur: 0,
  anchor: "bottom",
});

export const HERO_HEXES: HeroHexSpec[] = [
  // Deep haze: big, very soft tints that give the background its depth
  { x: 960, y: 560, h: 640, z: -14, blur: 110, fill: ["primary-800", 0.1] },
  { x: 640, y: 600, h: 320, z: -12, blur: 70, fill: ["primary-800", 0.1] },
  { x: 1700, y: 610, h: 400, z: -11, blur: 60, fill: ["primary-800", 0.18] },
  { x: 1480, y: 975, h: 360, z: -10, blur: 55, fill: ["accent-900", 0.22] },
  { x: 1820, y: 1010, h: 260, z: -9, blur: 45, fill: ["primary-800", 0.12] },
  { x: 1250, y: 330, h: 340, z: -9, blur: 50, fill: ["accent-900", 0.2] },

  // Outlined ghosts
  {
    x: 1360,
    y: 590,
    h: 300,
    z: -10,
    blur: 36,
    fill: ["primary-800", 0.06],
    border: ring(0.4, 12),
  },
  {
    x: 1605,
    y: 360,
    h: 330,
    z: -7,
    blur: 14,
    fill: ["primary-800", 0.06],
    border: ring(0.45, 11),
  },
  {
    x: 1750,
    y: 40,
    h: 240,
    z: -8,
    blur: 16,
    fill: ["primary-800", 0.05],
    border: ring(0.4, 10),
  },

  // Out-of-focus artwork
  {
    x: 1320,
    y: 40,
    h: 340,
    z: -8,
    blur: 12,
    image: 5,
    imageAlpha: 0.1,
    fill: ["primary-900", 0.12],
  },

  // Bokeh: small hexes blurred until they read as round lights
  { x: 1760, y: 185, h: 60, z: -9, blur: 22, fill: ["secondary-800", 0.5] },
  { x: 1838, y: 150, h: 70, z: -10, blur: 24, fill: ["accent-700", 0.4] },
  { x: 1690, y: 118, h: 50, z: -9, blur: 7, border: ring(0.35, 5) },
  { x: 1660, y: 150, h: 40, z: -9, blur: 6, border: ring(0.3, 4) },
  { x: 1815, y: 258, h: 75, z: -9, blur: 9, border: ring(0.35, 6) },

  // Artwork, back row: dimmer, thinner frames
  {
    x: 1072,
    y: 1000,
    h: 192,
    z: -3.5,
    blur: 2,
    image: 3,
    imageAlpha: 0.55,
    fill: ["night", 1],
    border: frame("primary-700", "primary-500", 0, 0.5, 4),
    to: { x: 1353, y: 878, h: 135, imageAlpha: 1, blur: 0 },
    mobile: { x: 240, y: 590, h: 60 },
    mobileTo: { x: -15, y: 560, h: 60, imageAlpha: 1, blur: 0 },
    services: line(630, -30),
    mobileServices: honeycomb(70, 548),
  },
  {
    x: 918,
    y: 246,
    h: 137,
    z: -3,
    blur: 1.5,
    image: 0,
    imageAlpha: 0.6,
    fill: ["night", 1],
    border: frame("primary-700", "primary-500", 90, 0.55, 3),
    to: { x: 1788, y: 748, h: 135, imageAlpha: 1, blur: 0 },
    mobile: { x: 215, y: 264, h: 56 },
    mobileTo: { x: 180, y: 945, h: 60, imageAlpha: 1, blur: 0 },
    services: line(1836, -15),
    mobileServices: honeycomb(320, 754),
  },
  {
    x: 1050,
    y: 115,
    h: 210,
    z: -1.8,
    image: 6,
    imageAlpha: 0.8,
    fill: ["night", 1],
    border: frame("primary-600", "primary-400", -45, 0.7, 4),
    to: { x: 1553, y: 735, h: 320, imageAlpha: 1 },
    mobile: { x: 310, y: 870, h: 160 },
    mobileTo: { x: 180, y: 785, h: 150, imageAlpha: 1 },
    services: line(1233, 10),
    mobileServices: honeycomb(320, 548),
  },
  {
    x: 841,
    y: 948,
    h: 262,
    z: -1.5,
    image: 4,
    imageAlpha: 0.85,
    fill: ["night", 1],
    border: frame("secondary-700", "primary-600", 0, 0.75, 4),
    to: { x: 1733, y: 958, h: 230, imageAlpha: 1 },
    mobile: { x: -20, y: 590, h: 120 },
    mobileTo: { x: 395, y: 600, h: 90, imageAlpha: 1 },
    services: line(1635, 30),
    mobileServices: honeycomb(382.5, 651),
  },
  {
    x: 808,
    y: 82,
    h: 232,
    z: -1.2,
    image: 3,
    imageAlpha: 0.92,
    fill: ["night", 1],
    border: frame("primary-500", "accent-600", -45, 0.85, 4),
    to: { x: 1150, y: 150, h: 290, imageAlpha: 1 },
    mobile: { x: 300, y: 40, h: 130 },
    mobileTo: { x: 70, y: 920, h: 110, imageAlpha: 1 },
    services: line(228, -50),
    mobileServices: honeycomb(70, 754),
  },

  // Artwork, front cluster
  {
    x: 103,
    y: 175,
    h: 290,
    z: 0.2,
    image: 1,
    fill: ["night", 1],
    border: frame("primary-500", "secondary-300", -45, 1, 5.5),
    to: { x: 1247, y: 705, h: 240 },
    mobile: { x: 20, y: 255, h: 120 },
    mobileTo: { x: 15, y: 800, h: 110 },
    services: line(429, 20),
    mobileServices: honeycomb(7.5, 651),
  },
  {
    x: 86,
    y: 892,
    h: 322,
    z: 0.15,
    image: 2,
    fill: ["night", 1],
    border: frame("accent-300", "accent-600", -90, 1, 5.5),
    to: { x: 1693, y: 378, h: 250 },
    mobile: { x: 330, y: 690, h: 170 },
    mobileTo: { x: 290, y: 940, h: 120 },
    services: line(1434, -60),
    mobileServices: honeycomb(195, 754),
  },
  {
    x: 471,
    y: 153,
    h: 465,
    z: 0,
    image: 4,
    fill: ["night", 1],
    border: frame("primary-500", "accent-300", -45, 1, 7),
    to: { x: 1381, y: 425, h: 350 },
    mobile: { x: 130, y: 115, h: 220 },
    mobileTo: { x: 265, y: 625, h: 160 },
    services: line(831, 45),
    mobileServices: honeycomb(195, 548),
  },
  {
    x: 482,
    y: 922,
    h: 469,
    z: 0.1,
    image: 5,
    fill: ["night", 1],
    border: frame("primary-400", "secondary-300", 0, 1, 7),
    to: { x: 1478, y: 118, h: 270 },
    mobile: { x: 120, y: 730, h: 230 },
    mobileTo: { x: 345, y: 800, h: 140 },
    services: line(1032, -40),
    mobileServices: honeycomb(257.5, 651),
  },
  {
    x: 240,
    y: 525,
    h: 464,
    z: 0.35,
    image: 0,
    fill: ["night", 1],
    border: frame("accent-300", "accent-600", 0, 1, 7),
    to: { x: 1033, y: 478, h: 330 },
    mobile: { x: 335, y: 215, h: 200 },
    mobileTo: { x: 95, y: 640, h: 150 },
    services: line(27, 35),
    mobileServices: honeycomb(132.5, 651),
  },
];

/** Creates one instance per HERO_HEXES entry, in the same order */
export function createHeroField(): HexField {
  const field = new HexField(HERO_HEXES.length);
  const palette = new Map<Token, Color>();
  const color = (token: Token) => {
    let resolved = palette.get(token);
    if (!resolved) {
      resolved = cssColor(`--color-trick-${token}`);
      palette.set(token, resolved);
    }
    return resolved.clone();
  };

  for (const spec of HERO_HEXES) {
    // Lengths in shape units are relative to the shape's height
    const { h } = shapeOf(spec);
    const look: Partial<HexLook> = {
      layer: spec.image ?? -1,
      imageAlpha: spec.imageAlpha ?? 1,
      softness: (spec.blur ?? 0) / h,
    };
    if (spec.fill) {
      look.fill = color(spec.fill[0]);
      look.fillAlpha = spec.fill[1];
    }
    if (spec.border) {
      look.borderFrom = color(spec.border.from);
      look.borderTo = color(spec.border.to);
      look.borderAlpha = spec.border.alpha;
      look.borderWidth = spec.border.width / h;
      look.borderShiftX = (Math.cos(FRAME_SHIFT_ANGLE) * spec.border.shift) / h;
      look.borderShiftY = (Math.sin(FRAME_SHIFT_ANGLE) * spec.border.shift) / h;
      look.borderAngle = spec.border.angle * MathUtils.DEG2RAD;
    }
    field.add(look);
  }

  return field;
}

/** A hex's layout pose plus the look values that change between compositions */
export interface HexState {
  x: number;
  y: number;
  z: number;
  scale: number;
  imageAlpha: number;
  softness: number;
  /** What it rides with in this composition (see Placement) */
  anchor: "top" | "bottom";
}

/**
 * Every hex's state in one composition (see Composition) for the current
 * viewport, on the desktop or portrait frame.
 * The frame is cover-fit (like background-size: cover; capped on wide
 * portrait screens) around the viewport center, and deeper hexes are pushed
 * out along the camera ray, so each one lands exactly on its reference
 * position and size.
 */
export function heroStates(
  composition: Composition,
  viewportWidth: number,
  viewportHeight: number,
): HexState[] {
  const portrait = isPortrait(viewportWidth, viewportHeight);
  const frame = portrait ? MOBILE_FRAME : FRAME;
  const scale = frameScale(portrait, viewportWidth, viewportHeight);
  const unitsPerFramePx = (scale * STAGE_VIEW_HEIGHT) / viewportHeight;

  return HERO_HEXES.map((spec) => {
    const placement = placementOf(spec, composition, portrait);
    const shape = shapeOf(spec, placement);
    // Blur keeps its proportion to the hex unless the placement sets it
    const blur = placement.blur ?? ((spec.blur ?? 0) * placement.h) / spec.h;
    const k = (unitsPerFramePx * (STAGE_CAMERA_Z - spec.z)) / STAGE_CAMERA_Z;
    return {
      x: (shape.x - frame.width / 2) * k,
      y: (frame.height / 2 - shape.y) * k,
      z: spec.z,
      scale: shape.h * k,
      imageAlpha: placement.imageAlpha ?? spec.imageAlpha ?? 1,
      softness: blur / shape.h,
      anchor: placement.anchor ?? "top",
    };
  });
}
