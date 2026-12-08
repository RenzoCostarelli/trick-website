import { type Color, ShaderMaterial, type Texture, Vector2, Vector4 } from 'three'

import { cssColor } from '@/lib/cssColor'
import { HEX_SDF_GLSL, HEX_WIDTH } from '@/lib/hex'

/*
 * Everything here works in "panel px": CSS px of the panel's layout box
 * (before GSAP's entrance scale), origin at the panel's center, y up. The
 * scene scales one group to map them onto the stage, so the shaders never
 * care about the viewport or the entrance transform.
 *
 * Tile lengths are in logo-shape units (shape height = 1, see lib/hex).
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

export type ReelUniforms = {
  uVideo: { value: Texture | null }
  /** Panel silhouette (the DOM clip-path) as alpha, stretched over the panel */
  uMask: { value: Texture | null }
  uPanelSize: { value: Vector2 }
  /** The <video> element's box in panel px: min x, min y, width, height */
  uVideoRect: { value: Vector4 }
  uVideoSize: { value: Vector2 }
  /** 0 until the first video frame is uploaded */
  uHasVideo: { value: number }
  /** Mirrors the panel's CSS opacity (the entrance fades it in) */
  uOpacity: { value: number }
  /** Tile height in panel px */
  uTile: { value: number }
  uBlank: { value: Color }
  uShadow: { value: Color }
  uBrandCyan: { value: Color }
  uBrandViolet: { value: Color }
  uBrandMagenta: { value: Color }
}

export function createReelUniforms(): ReelUniforms {
  return {
    uVideo: { value: null },
    uMask: { value: null },
    uPanelSize: { value: new Vector2(1, 1) },
    uVideoRect: { value: new Vector4(-0.5, -0.5, 1, 1) },
    uVideoSize: { value: new Vector2(16, 9) },
    uHasVideo: { value: 0 },
    uOpacity: { value: 1 },
    uTile: { value: 40 },
    uBlank: { value: cssColor('--color-trick-black') },
    uShadow: { value: cssColor('--color-trick-night') },
    uBrandCyan: { value: cssColor('--color-trick-secondary-300') },
    uBrandViolet: { value: cssColor('--color-trick-primary-500') },
    uBrandMagenta: { value: cssColor('--color-trick-accent-400') },
  }
}

const videoChunk = /* glsl */ `
uniform sampler2D uVideo;
uniform vec4 uVideoRect;
uniform vec2 uVideoSize;
uniform float uHasVideo;
uniform vec3 uBlank;

// CSS object-fit: cover of the video inside its element's box. Video
// textures are uploaded as plain RGBA8 (an sRGB internal format would push
// browsers off their GPU-to-GPU video copy), so the decode happens here.
vec3 videoAt(vec2 p) {
  vec2 uv = (p - uVideoRect.xy) / uVideoRect.zw;
  float boxRatio = uVideoRect.z / uVideoRect.w;
  float mediaRatio = uVideoSize.x / uVideoSize.y;
  vec2 scale = boxRatio > mediaRatio
    ? vec2(1.0, mediaRatio / boxRatio)
    : vec2(boxRatio / mediaRatio, 1.0);
  uv = (uv - 0.5) * scale + 0.5;
  vec3 footage = sRGBTransferEOTF(texture2D(uVideo, uv)).rgb;
  return mix(uBlank, footage, uHasVideo);
}
`

const planeVertex = /* glsl */ `
uniform vec2 uPanelSize;
varying vec2 vPanel;

void main() {
  vPanel = position.xy * uPanelSize;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(vPanel, 0.0, 1.0);
}
`

const planeFragment = /* glsl */ `
uniform sampler2D uMask;
uniform vec2 uPanelSize;
uniform float uOpacity;
varying vec2 vPanel;

${videoChunk}

void main() {
  float alpha = texture2D(uMask, vPanel / uPanelSize + 0.5).a * uOpacity;
  if (alpha < 0.002) discard;
  gl_FragColor = vec4(videoAt(vPanel), alpha);
  #include <colorspace_fragment>
}
`

/*
 * One quad per tile (instanced). Flat tiles are collapsed off-screen: the
 * plane already shows those pixels, so only the few lifted around the
 * cursor cost any fill.
 */
const tileVertex = /* glsl */ `
attribute vec2 aCenter;
attribute float aLift;
uniform float uTile;

varying vec2 vShape;
flat varying vec2 vCenter;
flat varying float vLift;

void main() {
  vCenter = aCenter;
  vLift = aLift;
  if (aLift < 0.002) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 extent = vec2(${HEX_WIDTH.toFixed(6)}, 1.0) + 2.0 * ${TILE_REACH.toFixed(6)};
  vShape = position.xy * extent;
  vec2 panel = aCenter + vShape * uTile;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(panel, 0.0, 1.0);
}
`

/*
 * A lifted tile, seen from the top-left like every raised thing on the
 * site: the cap (carrying the exact video pixels of its footprint) slides
 * up-left and grows a little, the outline swept between footprint and cap
 * reads as a wall in the brand gradient, and a soft shadow falls
 * down-right. All analytic on the logo SDF, so edges stay antialiased.
 */
const tileFragment = /* glsl */ `
uniform float uTile;
uniform float uOpacity;
uniform vec2 uPanelSize;
uniform vec3 uShadow;
uniform vec3 uBrandCyan;
uniform vec3 uBrandViolet;
uniform vec3 uBrandMagenta;

varying vec2 vShape;
flat varying vec2 vCenter;
flat varying float vLift;

${videoChunk}
${HEX_SDF_GLSL}

const vec2 LIFT_DIR = ${LIFT_DIR};

// Same cyan -> violet -> magenta sweep as the hero headline
vec3 brandGradient(vec2 uv) {
  float t = clamp(uv.x * 0.7 + uv.y * 0.3, 0.0, 1.0);
  vec3 color = mix(uBrandCyan, uBrandViolet, smoothstep(0.0, 0.55, t));
  return mix(color, uBrandMagenta, smoothstep(0.55, 1.0, t));
}

// Distance to the cap at a fraction t of its way up
float sdCapAt(vec2 p, float t) {
  float scale = 1.0 + ${CAP_GROW.toFixed(4)} * vLift * t;
  return sdLogoHex((p - LIFT_DIR * ${CAP_SHIFT.toFixed(4)} * vLift * t) / scale) * scale;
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
  // The wall: the outline swept from the footprint to the cap
  float dWall = min(min(sdCapAt(vShape, 0.0), sdCapAt(vShape, 0.25)),
                    min(sdCapAt(vShape, 0.5), sdCapAt(vShape, 0.75)));
  dWall = min(dWall, dCap);
  float dShadow = sdLogoHex(vShape + LIFT_DIR * ${SHADOW_SHIFT.toFixed(4)} * l);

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
  vec3 capColor = videoAt(vCenter + q * uTile);
  float rim = 1.0 - smoothstep(0.0, 0.06, -sdLogoHex(q));
  float facing = dot(normalize(q + 1e-5), LIFT_DIR);
  capColor *= 1.0 + l * (0.08 + rim * facing * 0.3);

  // Wall: mostly brand color with a hint of the footage, in shade
  vec3 wallColor = mix(videoAt(vCenter), brandGradient(vCenter / uPanelSize + 0.5), 0.7) * 0.72;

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
