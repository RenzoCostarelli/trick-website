import { Vector3, Vector4 } from 'three'

/*
 * The big cut-corner panel (the v2 hero / reel shape) as exact geometry:
 * a rectangle whose top-left and bottom-right corners are cut at 45°, the
 * cut's joints rounded with a wide fillet and the two square corners with
 * a small radius. Proportions measured off `clip-rounded-mask` in
 * index.css (on its reference panel: cut 84px, fillet radius 65px, square
 * corners 13px), but with a true 45° cut at any aspect ratio, as the
 * corner-cut motif is meant to read (see the ui-styles skill).
 *
 * Coordinates are px, origin at the panel's center, y up. One definition,
 * two evaluators: `sdCutPanel` (JS) and CUT_PANEL_GLSL (shaders) read the
 * same edge / corner data, so tile placement and the mask always agree.
 */

/** Cut size relative to the panel; the smaller of the two wins */
const CUT_PER_WIDTH = 0.046
const CUT_PER_HEIGHT = 0.092
/** Fillet radius of the cut's joints, relative to the cut size */
const FILLET = 0.77
/** Radius of the two square corners, relative to the cut size */
const CORNER = 0.154

export interface CutPanel {
  width: number
  height: number
  cut: number
  /** Per edge: outward normal (x, y) and offset, so n·p - d is the signed distance to its line */
  edges: Vector3[]
  /** Per corner: fillet center (x, y) and radius */
  corners: Vector3[]
  /** Per corner: outward normals of its incoming (xy) and outgoing (zw) edge */
  cornerNormals: Vector4[]
}

export function createCutPanel(width: number, height: number): CutPanel {
  const cut = Math.min(width * CUT_PER_WIDTH, height * CUT_PER_HEIGHT)
  const fillet = cut * FILLET
  const corner = cut * CORNER
  const w = width / 2
  const h = height / 2

  // Counter-clockwise (y up), with each vertex's rounding radius
  const vertices: [number, number, number][] = [
    [w, h, corner], // top-right
    [-w + cut, h, fillet], // top cut, top end
    [-w, h - cut, fillet], // top cut, left end
    [-w, -h, corner], // bottom-left
    [w - cut, -h, fillet], // bottom cut, bottom end
    [w, -h + cut, fillet], // bottom cut, right end
  ]

  // Edge i runs from vertex i to vertex i + 1; outward normal is its right side
  const edges = vertices.map(([ax, ay], i) => {
    const [bx, by] = vertices[(i + 1) % vertices.length]
    const length = Math.hypot(bx - ax, by - ay)
    const nx = (by - ay) / length
    const ny = -(bx - ax) / length
    return new Vector3(nx, ny, nx * ax + ny * ay)
  })

  const corners: Vector3[] = []
  const cornerNormals: Vector4[] = []
  vertices.forEach(([vx, vy, radius], i) => {
    const incoming = edges[(i + edges.length - 1) % edges.length]
    const outgoing = edges[i]
    // Fillet center: both edge lines moved inward by the radius, intersected
    const det = incoming.x * outgoing.y - incoming.y * outgoing.x
    const cx = vx + (radius * (incoming.y - outgoing.y)) / det
    const cy = vy + (radius * (outgoing.x - incoming.x)) / det
    corners.push(new Vector3(cx, cy, radius))
    cornerNormals.push(new Vector4(incoming.x, incoming.y, outgoing.x, outgoing.y))
  })

  return { width, height, cut, edges, corners, cornerNormals }
}

/**
 * Signed distance (px, negative inside). Exact for this convex shape: the
 * farthest edge line, unless the point is in a rounded corner's sector,
 * where it's the distance to that corner's arc.
 */
export function sdCutPanel(panel: CutPanel, x: number, y: number): number {
  let d = -Infinity
  for (const edge of panel.edges) d = Math.max(d, edge.x * x + edge.y * y - edge.z)
  panel.corners.forEach((corner, i) => {
    const n = panel.cornerNormals[i]
    const qx = x - corner.x
    const qy = y - corner.y
    if (n.x * qy - n.y * qx >= 0 && qx * n.w - qy * n.z >= 0) d = Math.hypot(qx, qy) - corner.z
  })
  return d
}

/** Uniform declarations + `float sdCutPanel(vec2 p)`, mirroring the JS one */
export const CUT_PANEL_GLSL = /* glsl */ `
uniform vec3 uPanelEdges[6];
uniform vec3 uPanelCorners[6];
uniform vec4 uPanelCornerNormals[6];

float sdCutPanel(vec2 p) {
  float d = -1e20;
  for (int i = 0; i < 6; i++) {
    d = max(d, dot(uPanelEdges[i].xy, p) - uPanelEdges[i].z);
  }
  for (int i = 0; i < 6; i++) {
    vec2 q = p - uPanelCorners[i].xy;
    vec4 n = uPanelCornerNormals[i];
    if (n.x * q.y - n.y * q.x >= 0.0 && q.x * n.w - q.y * n.z >= 0.0) {
      d = length(q) - uPanelCorners[i].z;
    }
  }
  return d;
}
`

export type CutPanelUniforms = {
  uPanelEdges: { value: Vector3[] }
  uPanelCorners: { value: Vector3[] }
  uPanelCornerNormals: { value: Vector4[] }
}

export function createCutPanelUniforms(): CutPanelUniforms {
  const panel = createCutPanel(1, 1)
  return {
    uPanelEdges: { value: panel.edges },
    uPanelCorners: { value: panel.corners },
    uPanelCornerNormals: { value: panel.cornerNormals },
  }
}

export function setCutPanelUniforms(uniforms: CutPanelUniforms, panel: CutPanel): void {
  uniforms.uPanelEdges.value = panel.edges
  uniforms.uPanelCorners.value = panel.corners
  uniforms.uPanelCornerNormals.value = panel.cornerNormals
}
