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
}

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
 * The spec measures the whole hex as seen; the shape (image area) is that
 * minus the frame. The frame's box is the shape's grown by its width and
 * moved by its shift, so the shape sits up-left of the visual center.
 * (FRAME px have y pointing down, hence the sign on y.)
 */
function shapeOf(spec: HeroHexSpec) {
  const width = spec.border?.width ?? 0;
  const shift = spec.border?.shift ?? 0;
  return {
    x: spec.x - Math.cos(FRAME_SHIFT_ANGLE) * shift,
    y: spec.y + Math.sin(FRAME_SHIFT_ANGLE) * shift,
    h: spec.h - 2 * width,
  };
}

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
  },
  {
    x: 86,
    y: 892,
    h: 322,
    z: 0.15,
    image: 2,
    fill: ["night", 1],
    border: frame("accent-300", "accent-600", -90, 1, 5.5),
  },
  {
    x: 471,
    y: 153,
    h: 465,
    z: 0,
    image: 4,
    fill: ["night", 1],
    border: frame("primary-500", "accent-300", -45, 1, 7),
  },
  {
    x: 482,
    y: 922,
    h: 469,
    z: 0.1,
    image: 5,
    fill: ["night", 1],
    border: frame("primary-400", "secondary-300", 0, 1, 7),
  },
  {
    x: 240,
    y: 525,
    h: 464,
    z: 0.35,
    image: 0,
    fill: ["night", 1],
    border: frame("accent-300", "accent-600", 0, 1, 7),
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

/**
 * Writes every instance's `base` pose for the current viewport. The frame
 * is cover-fit (like background-size: cover) around the viewport center,
 * and deeper hexes are pushed out along the camera ray, so each one lands
 * exactly on its reference position and size.
 */
export function layoutHeroField(
  field: HexField,
  viewportWidth: number,
  viewportHeight: number,
): void {
  const cover = Math.max(
    viewportWidth / FRAME.width,
    viewportHeight / FRAME.height,
  );
  const unitsPerFramePx = (cover * STAGE_VIEW_HEIGHT) / viewportHeight;

  HERO_HEXES.forEach((spec, i) => {
    const shape = shapeOf(spec);
    const k = (unitsPerFramePx * (STAGE_CAMERA_Z - spec.z)) / STAGE_CAMERA_Z;
    const { base } = field.instances[i];
    base.x = (shape.x - FRAME.width / 2) * k;
    base.y = (FRAME.height / 2 - shape.y) * k;
    base.z = spec.z;
    base.scale = shape.h * k;
  });
}
