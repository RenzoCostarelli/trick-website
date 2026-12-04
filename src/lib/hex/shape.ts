import { Shape, Vector2 } from 'three'

/**
 * The Trick logo silhouette: a pointy-top regular hexagon with heavily
 * rounded corners. Measured off the brand iso and the hex-cut portfolio art
 * (both have a 0.91 width/height bounding box): the corner radius is ~0.49x
 * the circumradius of the underlying sharp hexagon.
 *
 * Everything is normalized so the bounding box is exactly 1 unit tall and
 * centered on the origin. The SDF used by the instanced shader, outline
 * geometry and (later) physics colliders all derive from these numbers, so
 * the shape can only ever change here.
 */
const CORNER_TO_CIRCUMRADIUS = 0.492

/** Circumradius of the sharp hexagon the rounded shape is built around */
export const HEX_CIRCUMRADIUS = 0.5 / (1 + CORNER_TO_CIRCUMRADIUS)
export const HEX_CORNER_RADIUS = HEX_CIRCUMRADIUS * CORNER_TO_CIRCUMRADIUS
/** Distance from the center to the flat (vertical) sides of the sharp hexagon */
const HEX_APOTHEM = (HEX_CIRCUMRADIUS * Math.sqrt(3)) / 2

export const HEX_HEIGHT = 1
export const HEX_WIDTH = 2 * (HEX_APOTHEM + HEX_CORNER_RADIUS)
export const HEX_ASPECT = HEX_WIDTH / HEX_HEIGHT

/**
 * Closed outline, counter-clockwise, starting at the top corner. Each
 * rounded corner is an arc of HEX_CORNER_RADIUS around a vertex of the
 * sharp hexagon; the straight sides connect consecutive arcs. The polygon
 * is convex, so these points can feed a convex-hull collider directly.
 */
export function hexOutline(segmentsPerCorner = 8): Vector2[] {
  const points: Vector2[] = []
  const halfTurn = Math.PI / 6

  for (let corner = 0; corner < 6; corner++) {
    const vertexAngle = Math.PI / 2 + (corner * Math.PI) / 3
    const cx = Math.cos(vertexAngle) * HEX_CIRCUMRADIUS
    const cy = Math.sin(vertexAngle) * HEX_CIRCUMRADIUS

    for (let s = 0; s <= segmentsPerCorner; s++) {
      const angle = vertexAngle - halfTurn + (2 * halfTurn * s) / segmentsPerCorner
      points.push(
        new Vector2(
          cx + Math.cos(angle) * HEX_CORNER_RADIUS,
          cy + Math.sin(angle) * HEX_CORNER_RADIUS,
        ),
      )
    }
  }

  return points
}

/** THREE.Shape of the outline, for ShapeGeometry / ExtrudeGeometry */
export function createHexShape(segmentsPerCorner = 8): Shape {
  return new Shape(hexOutline(segmentsPerCorner))
}

/**
 * Exact signed distance to the same shape, in shape units (negative inside).
 * It's the sharp hexagon's SDF (iq's, axes swapped for pointy-top) minus
 * the corner radius, which is precisely the rounded outline above.
 */
export const HEX_SDF_GLSL = /* glsl */ `
float sdLogoHex(vec2 p) {
  const vec3 k = vec3(-0.866025404, 0.5, 0.577350269);
  const float apothem = ${HEX_APOTHEM.toFixed(6)};
  p = abs(p.yx);
  p -= 2.0 * min(dot(k.xy, p), 0.0) * k.xy;
  p -= vec2(clamp(p.x, -k.z * apothem, k.z * apothem), apothem);
  return length(p) * sign(p.y) - ${HEX_CORNER_RADIUS.toFixed(6)};
}
`
