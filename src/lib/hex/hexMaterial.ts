import { type DataArrayTexture, ShaderMaterial, Vector2 } from 'three'

import { HEX_SDF_GLSL, HEX_WIDTH } from './shape'

export type HexUniforms = {
  /** One image per layer; instances pick theirs with `look.layer` */
  uImages: { value: DataArrayTexture | null }
  /** Layer size in texels, to turn edge blur into a mip level */
  uLayerSize: { value: Vector2 }
  /** Global image fade (0 while the texture array is still loading) */
  uImageMix: { value: number }
}

/*
 * Per-instance attributes (see HexField):
 *   aImage       x: image layer (-1 = none), y: image alpha, z: softness, w: opacity
 *   aFill        rgb: fill color (linear), a: fill alpha
 *   aBorderFrom  rgb: frame gradient start (linear), a: frame alpha
 *   aBorderTo    rgb: frame gradient end (linear), a: frame width
 *   aBorderGeom  x: gradient direction (radians), yz: frame shift
 *
 * The shape itself (SDF < 0) holds the fill/image. The frame is the same
 * shape grown by the frame width and shifted (by default down and to the
 * right), drawn behind it: thin on one side, thick on the other, like a
 * hard shadow in the frame's colors.
 *
 * Every length is in shape units (shape height = 1), so it scales with the
 * instance. Edge blur is analytic (a wider smoothstep on the SDF) and image
 * blur samples a lower mip: depth of field without a post-processing pass.
 */
const vertexShader = /* glsl */ `
attribute vec4 aImage;
attribute vec4 aFill;
attribute vec4 aBorderFrom;
attribute vec4 aBorderTo;
attribute vec3 aBorderGeom;

varying vec2 vLocal;
flat varying vec4 vImage;
flat varying vec4 vFill;
flat varying vec4 vBorderFrom;
flat varying vec4 vBorderTo;
flat varying vec2 vBorderDir;
flat varying vec2 vBorderShift;

// Room around the shape for antialiasing, in shape units
const float EDGE_MARGIN = 0.03;

void main() {
  // The quad is a unit square; grow it to the shape's box plus the frame
  // plus however far the blurred edge spreads, so soft instances aren't
  // clipped and sharp ones don't pay for empty overdraw.
  float frameReach = aBorderTo.a + max(abs(aBorderGeom.y), abs(aBorderGeom.z));
  vec2 extent = vec2(${HEX_WIDTH.toFixed(6)}, 1.0) + 2.0 * (aImage.z + frameReach + EDGE_MARGIN);
  vLocal = position.xy * extent;

  vImage = aImage;
  vFill = aFill;
  vBorderFrom = aBorderFrom;
  vBorderTo = aBorderTo;
  vBorderDir = vec2(cos(aBorderGeom.x), sin(aBorderGeom.x));
  vBorderShift = aBorderGeom.yz;

  vec4 local = vec4(vLocal, 0.0, 1.0);
  #ifdef USE_INSTANCING
    local = instanceMatrix * local;
  #endif
  gl_Position = projectionMatrix * modelViewMatrix * local;
}
`

const fragmentShader = /* glsl */ `
uniform sampler2DArray uImages;
uniform vec2 uLayerSize;
uniform float uImageMix;

varying vec2 vLocal;
flat varying vec4 vImage;
flat varying vec4 vFill;
flat varying vec4 vBorderFrom;
flat varying vec4 vBorderTo;
flat varying vec2 vBorderDir;
flat varying vec2 vBorderShift;

${HEX_SDF_GLSL}

void main() {
  float d = sdLogoHex(vLocal);
  float dFrame = sdLogoHex(vLocal - vBorderShift) - vBorderTo.a;
  float dOuter = min(d, dFrame);
  float softness = vImage.z;
  float edge = max(fwidth(dOuter) * 0.75, softness);

  // Image covers the shape's bounding box, row 0 at the top. Derivatives
  // are taken before any branch or discard so they stay well-defined.
  vec2 uv = vec2(vLocal.x / ${HEX_WIDTH.toFixed(6)} + 0.5, 0.5 - vLocal.y);
  vec2 texel = uv * uLayerSize;
  vec2 dx = dFdx(texel);
  vec2 dy = dFdy(texel);
  float screenLod = 0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8));
  // Blur radius in texels -> the mip level whose texels are about that big
  float blurLod = min(log2(max(softness * uLayerSize.y * 0.75, 1.0)), 5.0);

  float outer = 1.0 - smoothstep(-edge, edge, dOuter);
  if (outer <= 0.0) discard;
  float inner = 1.0 - smoothstep(-edge, edge, d);
  float ring = max(outer - inner, 0.0);

  vec3 fill = vFill.rgb;
  float fillAlpha = vFill.a;

  float imageAmount = vImage.y * uImageMix;
  if (vImage.x >= 0.0 && imageAmount > 0.0) {
    float lod = max(screenLod, blurLod);
    vec4 image;
    if (blurLod > screenLod) {
      // A single tap of a low mip looks blocky under bilinear filtering;
      // averaging four taps half a mip-texel apart smooths it into a blur
      vec2 o = exp2(lod) * 0.5 / uLayerSize;
      image = 0.25 * (
        textureLod(uImages, vec3(uv + vec2(-o.x, -o.y), vImage.x), lod) +
        textureLod(uImages, vec3(uv + vec2(o.x, -o.y), vImage.x), lod) +
        textureLod(uImages, vec3(uv + vec2(-o.x, o.y), vImage.x), lod) +
        textureLod(uImages, vec3(uv + vec2(o.x, o.y), vImage.x), lod)
      );
    } else {
      image = textureLod(uImages, vec3(uv, vImage.x), lod);
    }
    float k = image.a * imageAmount;
    fill = mix(fill, image.rgb, k);
    fillAlpha = mix(fillAlpha, 1.0, k);
  }

  float t = clamp(dot(vLocal, vBorderDir) + 0.5, 0.0, 1.0);
  vec3 border = mix(vBorderFrom.rgb, vBorderTo.rgb, t);

  // inner and ring partition the silhouette, so straight-alpha compositing
  // of the two is just a weighted average
  float fillCoverage = fillAlpha * inner;
  float borderCoverage = vBorderFrom.a * ring;
  float alpha = fillCoverage + borderCoverage;
  vec3 color = (fill * fillCoverage + border * borderCoverage) / max(alpha, 1e-4);

  alpha *= vImage.w;
  if (alpha < 0.002) discard;

  gl_FragColor = vec4(color, alpha);
  #include <colorspace_fragment>
}
`

export function createHexMaterial(): { material: ShaderMaterial; uniforms: HexUniforms } {
  const uniforms: HexUniforms = {
    uImages: { value: null },
    uLayerSize: { value: new Vector2(1, 1) },
    uImageMix: { value: 0 },
  }

  const material = new ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    // Instances are drawn back-to-front by HexField, so blending is correct
    // without depth writes; depth testing stays on so future opaque meshes
    // (a 3D logo, physics props) still occlude them.
    depthWrite: false,
  })

  return { material, uniforms }
}
