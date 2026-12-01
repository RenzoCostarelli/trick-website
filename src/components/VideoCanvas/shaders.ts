// Same behaviour as CSS object-fit: cover
const coverUv = /* glsl */ `
  vec2 coverUv(vec2 uv, vec2 canvas, vec2 media) {
    float canvasRatio = canvas.x / canvas.y;
    float mediaRatio = media.x / media.y;
    vec2 scale = canvasRatio > mediaRatio
      ? vec2(1.0, mediaRatio / canvasRatio)
      : vec2(canvasRatio / mediaRatio, 1.0);
    return (uv - 0.5) * scale + 0.5;
  }
`

// Fullscreen quad: positions are written straight to clip space, so the
// camera is irrelevant and the plane always covers the whole canvas.
export const videoVertexShader = /* glsl */ `
  varying vec2 vUv;

  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

// Effects go here. uTime, uPointer (0-1 UV, y up) and both resolutions are wired up.
export const videoFragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uVideoResolution;
  uniform float uTime;
  uniform vec2 uPointer;

  varying vec2 vUv;

  ${coverUv}

  void main() {
    vec2 uv = coverUv(vUv, uResolution, uVideoResolution);
    gl_FragColor = texture2D(uTexture, uv);
    #include <colorspace_fragment>
  }
`

// One unit box per grid cell (instanced). World units are CSS px with the
// origin at the canvas center, matching the camera set up in VideoCanvas,
// so a flat voxel lines up exactly with the video pixels underneath it.
export const voxelVertexShader = /* glsl */ `
  attribute vec2 aOffset;
  attribute float aRandom;

  uniform vec2 uResolution;
  uniform vec2 uPointerPx;
  uniform float uDiameter;
  uniform float uCellSize;
  uniform float uMaxHeight;
  uniform float uIntensity;
  uniform float uTime;

  varying vec2 vCellUv;
  varying vec2 vFaceUv;
  varying vec3 vNormal;
  varying float vLift;

  void main() {
    // Hard cutoff on each cell's center rasterizes the circle onto the grid:
    // a pixelated circle whose outline shifts as the cursor moves between cells.
    float dist = length(aOffset - uPointerPx);
    float radius = uDiameter * 0.5;
    float inside = step(dist, radius);
    // Dome profile: tallest at the center, lower toward the edge
    float dome = 1.0 - 0.6 * smoothstep(0.0, radius, dist);
    float wobble = 0.5 + 0.5 * sin(uTime * 6.0 + aRandom * 6.2831);
    float height = uMaxHeight * uIntensity * inside * dome * mix(0.35, 1.0, wobble);

    vCellUv = aOffset / uResolution + 0.5;
    vFaceUv = uv;
    vNormal = normal;
    vLift = height / uMaxHeight;

    // Flat voxels are skipped entirely; the video plane already shows them
    if (height < 0.5) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }

    vec3 world = vec3(aOffset + position.xy * uCellSize, (position.z + 0.5) * height);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);
  }
`

export const voxelFragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  uniform vec2 uResolution;
  uniform vec2 uVideoResolution;
  uniform float uCellSize;
  uniform vec3 uBrandCyan;
  uniform vec3 uBrandViolet;
  uniform vec3 uBrandMagenta;
  uniform float uBrandMix;

  varying vec2 vCellUv;
  varying vec2 vFaceUv;
  varying vec3 vNormal;
  varying float vLift;

  ${coverUv}

  // Brand gradient (cyan -> violet -> magenta) running bottom-left to
  // top-right across the canvas, like the hero headline
  vec3 brandGradient(vec2 uv) {
    float t = clamp(uv.x * 0.7 + uv.y * 0.3, 0.0, 1.0);
    vec3 color = mix(uBrandCyan, uBrandViolet, smoothstep(0.0, 0.55, t));
    return mix(color, uBrandMagenta, smoothstep(0.55, 1.0, t));
  }

  void main() {
    bool isTop = vNormal.z > 0.5;
    // Top face shows exactly the video pixels under the cell; sides take
    // the cell's center color so they read as solid extruded material.
    vec2 canvasUv = isTop
      ? vCellUv + (vFaceUv - 0.5) * (uCellSize / uResolution)
      : vCellUv;
    vec3 color = texture2D(uTexture, coverUv(canvasUv, uResolution, uVideoResolution)).rgb;

    vec3 brand = brandGradient(vCellUv);

    if (isTop) {
      vec2 edge = min(vFaceUv, 1.0 - vFaceUv);
      float bevel = smoothstep(0.0, 0.08, min(edge.x, edge.y));
      color *= mix(0.75, 1.0 + 0.2 * vLift, bevel);
    } else {
      // Sides are mostly brand color with a hint of the video, then lit by a
      // fake light from the top-left
      float shade = 0.45 + 0.25 * dot(vNormal.xy, normalize(vec2(-1.0, 1.0)));
      color = mix(color, brand, uBrandMix) * (shade + 0.3);
    }

    gl_FragColor = vec4(color, 1.0);
    #include <colorspace_fragment>
  }
`
