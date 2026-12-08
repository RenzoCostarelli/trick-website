import { type Color, ShaderMaterial, type Texture, Vector2, Vector4 } from 'three'

import { cssColor } from '@/lib/cssColor'
import { CUT_PANEL_GLSL, type CutPanelUniforms, createCutPanelUniforms } from '@/lib/cutPanel'
import { HEX_SDF_GLSL, HEX_WIDTH } from '@/lib/hex'

/*
 * Everything here works in "panel px": CSS px of the panel's layout box
 * (before GSAP's entrance scale), origin at the panel's center, y up. The
 * scene scales one group to map them onto the stage, so the shaders never
 * care about the viewport or the entrance transform.
 *
 * Tile lengths are in logo-shape units (shape height = 1, see lib/hex).
 *
 * The whole panel look lives here, not in the DOM: the silhouette
 * (lib/cutPanel), the footage, the darkening gradient and the entrance
 * curtain. That's what lets lifted tiles cross the panel's edge without a
 * DOM layer clipping or tinting half of them.
 */

/** Direction the cap of a lifted tile slides: up-left, like the raised button */
const LIFT_DIR = 'vec2(-0.70710678, 0.70710678)'
/*
 * These are in shape units, so they scale with the tile: at the usual
 * ~70px tile the cap slides ~4px and the shadow falls ~6px away. Retune
 * them together with the tile size in surface.ts to keep it subtle.
 */
/** How far the cap slides at full lift; the brand wall shows in its wake */
const CAP_SHIFT = 0.06
/** The cap grows a touch as it comes closer */
const CAP_GROW = 0.03
/** Soft shadow under a lifted tile: offset down-right, blur, strength */
const SHADOW_SHIFT = 0.09
const SHADOW_BLUR = 0.08
const SHADOW_ALPHA = 0.5

/** How far a tile's drawing can reach past its own outline, in shape units */
export const TILE_REACH = Math.max(CAP_SHIFT + CAP_GROW, SHADOW_SHIFT + SHADOW_BLUR) + 0.03

/*
 * The darkening gradient over the footage, bottom to top (alpha of the
 * night color at 0%, 50%, 100%), and how much of it stays while the panel
 * is hovered or focused. Mixed in sRGB, like the CSS gradient it replaced.
 */
const OVERLAY_BOTTOM = 0.7
const OVERLAY_MIDDLE = 0.2
const OVERLAY_HOVERED = 0.6

/** sRGB-encoded token color, for mixing the way CSS does */
const srgbToken = (token: string) => cssColor(token).convertLinearToSRGB()

export type ReelUniforms = CutPanelUniforms & {
  uVideo: { value: Texture | null }
  uPanelSize: { value: Vector2 }
  /** The <video> element's box in panel px: min x, min y, width, height */
  uVideoRect: { value: Vector4 }
  uVideoSize: { value: Vector2 }
  /** 0 until the first video frame is uploaded */
  uHasVideo: { value: number }
  /** Mirrors the panel's CSS opacity (the entrance fades it in) */
  uOpacity: { value: number }
  /** 0 at rest, 1 while the panel is hovered or focused (lightens the gradient) */
  uLight: { value: number }
  /** Width of the entrance curtain still covering the panel (1 -> 0) */
  uWipe: { value: number }
  /** Tile height in panel px */
  uTile: { value: number }
  // sRGB-encoded, mixed with the footage before it's decoded
  uBlankSrgb: { value: Color }
  uNightSrgb: { value: Color }
  uCurtainFrom: { value: Color }
  uCurtainVia: { value: Color }
  uCurtainTo: { value: Color }
  // Linear
  uShadow: { value: Color }
  uBrandCyan: { value: Color }
  uBrandViolet: { value: Color }
  uBrandMagenta: { value: Color }
}

export function createReelUniforms(): ReelUniforms {
  return {
    ...createCutPanelUniforms(),
    uVideo: { value: null },
    uPanelSize: { value: new Vector2(1, 1) },
    uVideoRect: { value: new Vector4(-0.5, -0.5, 1, 1) },
    uVideoSize: { value: new Vector2(16, 9) },
    uHasVideo: { value: 0 },
    uOpacity: { value: 1 },
    uLight: { value: 0 },
    uWipe: { value: 0 },
    uTile: { value: 40 },
    uBlankSrgb: { value: srgbToken('--color-trick-black') },
    uNightSrgb: { value: srgbToken('--color-trick-night') },
    uCurtainFrom: { value: srgbToken('--color-trick-primary-300') },
    uCurtainVia: { value: srgbToken('--color-trick-primary-600') },
    uCurtainTo: { value: srgbToken('--color-trick-accent-500') },
    uShadow: { value: cssColor('--color-trick-night') },
    uBrandCyan: { value: cssColor('--color-trick-secondary-300') },
    uBrandViolet: { value: cssColor('--color-trick-primary-500') },
    uBrandMagenta: { value: cssColor('--color-trick-accent-400') },
  }
}

/*
 * The footage at a panel position, darkened by the gradient, in linear
 * color. Video textures are uploaded as plain RGBA8 (an sRGB internal
 * format would push browsers off their GPU-to-GPU video copy), so the
 * sample is still sRGB-encoded: the gradient is mixed there, like CSS
 * does, and then decoded.
 */
const footageChunk = /* glsl */ `
uniform sampler2D uVideo;
uniform vec2 uPanelSize;
uniform vec4 uVideoRect;
uniform vec2 uVideoSize;
uniform float uHasVideo;
uniform float uLight;
uniform vec3 uBlankSrgb;
uniform vec3 uNightSrgb;

vec3 footageAt(vec2 p) {
  // CSS object-fit: cover of the video inside its element's box
  vec2 uv = (p - uVideoRect.xy) / uVideoRect.zw;
  float boxRatio = uVideoRect.z / uVideoRect.w;
  float mediaRatio = uVideoSize.x / uVideoSize.y;
  vec2 scale = boxRatio > mediaRatio
    ? vec2(1.0, mediaRatio / boxRatio)
    : vec2(boxRatio / mediaRatio, 1.0);
  uv = (uv - 0.5) * scale + 0.5;
  vec3 color = mix(uBlankSrgb, texture2D(uVideo, uv).rgb, uHasVideo);

  float t = clamp(p.y / uPanelSize.y + 0.5, 0.0, 1.0);
  float shade = t < 0.5
    ? mix(${OVERLAY_BOTTOM.toFixed(3)}, ${OVERLAY_MIDDLE.toFixed(3)}, t * 2.0)
    : mix(${OVERLAY_MIDDLE.toFixed(3)}, 0.0, t * 2.0 - 1.0);
  color = mix(color, uNightSrgb, shade * mix(1.0, ${OVERLAY_HOVERED.toFixed(3)}, uLight));

  return sRGBTransferEOTF(vec4(color, 1.0)).rgb;
}
`

const planeVertex = /* glsl */ `
uniform vec2 uPanelSize;
varying vec2 vPanel;

void main() {
  // A couple of px past the panel, for the antialiased edge
  vPanel = position.xy * (uPanelSize + 4.0);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPanel, 0.0, 1.0);
}
`

/*
 * The entrance curtain: a brand gradient pinned to the panel's right edge
 * whose width shrinks to nothing (it was a DOM span scaled from the right;
 * GSAP still tweens that span, hidden, and its scaleX lands in uWipe).
 */
const planeFragment = /* glsl */ `
uniform float uOpacity;
uniform float uWipe;
uniform vec3 uCurtainFrom;
uniform vec3 uCurtainVia;
uniform vec3 uCurtainTo;
varying vec2 vPanel;

${CUT_PANEL_GLSL}
${footageChunk}

void main() {
  float d = sdCutPanel(vPanel);
  float aa = max(fwidth(d) * 0.75, 1e-4);
  float alpha = (1.0 - smoothstep(-aa, aa, d)) * uOpacity;
  if (alpha < 0.002) discard;

  vec3 color = footageAt(vPanel);

  if (uWipe > 0.0) {
    float x = vPanel.x / uPanelSize.x + 0.5;
    float start = 1.0 - uWipe;
    float edge = max(fwidth(x), 1e-5);
    float covered = smoothstep(start - edge, start + edge, x);
    float t = clamp((x - start) / uWipe, 0.0, 1.0);
    vec3 curtain = t < 0.5
      ? mix(uCurtainFrom, uCurtainVia, t * 2.0)
      : mix(uCurtainVia, uCurtainTo, t * 2.0 - 1.0);
    color = mix(color, sRGBTransferEOTF(vec4(curtain, 1.0)).rgb, covered);
  }

  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`

/*
 * One quad per tile (instanced). Flat tiles are collapsed off-screen: the
 * plane already shows those pixels, so only the few lifted around the
 * cursor cost any fill. None show while the entrance curtain is up.
 */
const tileVertex = /* glsl */ `
attribute vec3 aTile;
attribute float aLift;
uniform float uTile;
uniform float uWipe;

varying vec2 vShape;
flat varying vec2 vCenter;
flat varying float vLift;
flat varying float vEdge;

void main() {
  vCenter = aTile.xy;
  vEdge = aTile.z;
  vLift = aLift;
  if (aLift < 0.002 || uWipe > 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 extent = vec2(${HEX_WIDTH.toFixed(6)}, 1.0) + 2.0 * ${TILE_REACH.toFixed(6)};
  vShape = position.xy * extent;
  vec2 panel = aTile.xy + vShape * uTile;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(panel, 0.0, 1.0);
}
`

/*
 * A lifted tile, seen from the top-left like every raised thing on the
 * site: the cap (carrying the exact footage of its footprint) slides
 * up-left and grows a little, the outline swept between footprint and cap
 * reads as a wall in the brand gradient, and a soft shadow falls
 * down-right. On the panel's edge the footprint is a piece (hex ∩ panel),
 * and once lifted it may reach past the edge. All analytic on the SDFs,
 * so edges stay antialiased.
 */
const tileFragment = /* glsl */ `
uniform float uTile;
uniform float uOpacity;
uniform vec3 uShadow;
uniform vec3 uBrandCyan;
uniform vec3 uBrandViolet;
uniform vec3 uBrandMagenta;

varying vec2 vShape;
flat varying vec2 vCenter;
flat varying float vLift;
flat varying float vEdge;

${CUT_PANEL_GLSL}
${footageChunk}
${HEX_SDF_GLSL}

const vec2 LIFT_DIR = ${LIFT_DIR};

// Same cyan -> violet -> magenta sweep as the hero headline
vec3 brandGradient(vec2 uv) {
  float t = clamp(uv.x * 0.7 + uv.y * 0.3, 0.0, 1.0);
  vec3 color = mix(uBrandCyan, uBrandViolet, smoothstep(0.0, 0.55, t));
  return mix(color, uBrandMagenta, smoothstep(0.55, 1.0, t));
}

// The tile's footprint, in shape units around its center: the hex, cut by
// the panel's outline on edge tiles (interior ones skip that distance)
float sdPiece(vec2 p) {
  float d = sdLogoHex(p);
  if (vEdge > 0.5) d = max(d, sdCutPanel(vCenter + p * uTile) / uTile);
  return d;
}

// Distance to the cap at a fraction t of its way up
float sdCapAt(vec2 p, float t) {
  float scale = 1.0 + ${CAP_GROW.toFixed(4)} * vLift * t;
  return sdPiece((p - LIFT_DIR * ${CAP_SHIFT.toFixed(4)} * vLift * t) / scale) * scale;
}

// Straight-alpha "over"
vec4 over(vec4 top, vec4 bottom) {
  float a = top.a + bottom.a * (1.0 - top.a);
  vec3 rgb = (top.rgb * top.a + bottom.rgb * bottom.a * (1.0 - top.a)) / max(a, 1e-4);
  return vec4(rgb, a);
}

void main() {
  float l = vLift;
  float dCap = sdCapAt(vShape, 1.0);
  // The wall: the footprint swept from where it was to the cap
  float dWall = min(min(sdCapAt(vShape, 0.0), sdCapAt(vShape, 0.25)),
                    min(sdCapAt(vShape, 0.5), sdCapAt(vShape, 0.75)));
  dWall = min(dWall, dCap);
  float dShadow = sdPiece(vShape + LIFT_DIR * ${SHADOW_SHIFT.toFixed(4)} * l);

  float aa = max(fwidth(dWall) * 0.75, 1e-4);
  float cap = 1.0 - smoothstep(-aa, aa, dCap);
  float wall = 1.0 - smoothstep(-aa, aa, dWall);
  float blur = ${SHADOW_BLUR.toFixed(4)};
  float shadow = (1.0 - smoothstep(-blur, blur, dShadow)) * ${SHADOW_ALPHA.toFixed(4)} * l;
  if (max(wall, shadow) < 0.002) discard;

  // Cap: the footprint's own pixels, a touch brighter, with a rim catching
  // the light on its top-left edge and falling off on the bottom-right
  float capScale = 1.0 + ${CAP_GROW.toFixed(4)} * l;
  vec2 q = (vShape - LIFT_DIR * ${CAP_SHIFT.toFixed(4)} * l) / capScale;
  vec3 capColor = footageAt(vCenter + q * uTile);
  float rim = 1.0 - smoothstep(0.0, 0.06, -sdPiece(q));
  float facing = dot(normalize(q + 1e-5), LIFT_DIR);
  capColor *= 1.0 + l * (0.08 + rim * facing * 0.3);

  // Wall: mostly brand color with a hint of the footage, in shade. Edge
  // tiles' centers can sit outside the footage, so it's sampled inside
  vec2 inside = clamp(vCenter, -uPanelSize * 0.5 + 2.0, uPanelSize * 0.5 - 2.0);
  vec3 wallColor = mix(footageAt(inside), brandGradient(inside / uPanelSize + 0.5), 0.7) * 0.72;

  vec4 color = vec4(uShadow, shadow);
  color = over(vec4(wallColor, wall), color);
  color = over(vec4(capColor, cap), color);
  color.a *= uOpacity;

  gl_FragColor = color;
  #include <colorspace_fragment>
}
`

/** Both materials share one uniforms object, so every value is set once */
export function createReelMaterials(uniforms: ReelUniforms) {
  const plane = new ShaderMaterial({
    uniforms,
    vertexShader: planeVertex,
    fragmentShader: planeFragment,
    transparent: true,
    depthWrite: false,
  })
  const tiles = new ShaderMaterial({
    uniforms,
    vertexShader: tileVertex,
    fragmentShader: tileFragment,
    transparent: true,
    depthWrite: false,
  })
  return { plane, tiles }
}
