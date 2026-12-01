import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, useVideoTexture } from "@react-three/drei";
import * as THREE from "three";

import {
  videoFragmentShader,
  videoVertexShader,
  voxelFragmentShader,
  voxelVertexShader,
} from "./shaders";

interface VideoCanvasProps {
  src: string;
  /** Defaults to filling the nearest positioned ancestor */
  className?: string;
  paused?: boolean;
  /** Voxels rise in a pixelated circle around the cursor while the mouse moves */
  voxels?: boolean;
}

// Diameter (CSS px) of the circle of voxels that rise around the cursor
const VOXEL_AREA_DIAMETER = 200;
const VOXEL_SIZE = 30;
const VOXEL_MAX_HEIGHT = 50;
// Cursor speed (CSS px/s) at which voxels reach full height
const VOXEL_FULL_SPEED = 600;
const CAMERA_FOV = 50;
// Share of brand color vs. video color on the voxels' side faces (0-1)
const BRAND_SIDE_MIX = 0.75;

// Per-frame fractions at 60fps, converted to frame-rate independent factors below
const FOLLOW_EASE = 0.12;
const LIFT_EASE = 0.3;
const SETTLE_EASE = 0.05;

const ease = (factor: number, delta: number) =>
  1 - Math.pow(1 - factor, delta * 60);

// Reads a brand token from the @theme block so the shader stays in sync with
// the palette. The brand ramps are hex, which THREE.Color parses (and converts
// to the linear working space the shader blends in).
const themeColor = (name: string) =>
  new THREE.Color(
    getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
  );

function createVoxelGeometry(cols: number, rows: number) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const count = cols * rows;
  const offsets = new Float32Array(count * 2);
  const randoms = new Float32Array(count);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const i = row * cols + col;
      // Centered grid so it overflows the canvas evenly on both sides
      offsets[i * 2] = (col - cols / 2 + 0.5) * VOXEL_SIZE;
      offsets[i * 2 + 1] = (row - rows / 2 + 0.5) * VOXEL_SIZE;
      randoms[i] = Math.random();
    }
  }

  geometry.setAttribute(
    "aOffset",
    new THREE.InstancedBufferAttribute(offsets, 2),
  );
  geometry.setAttribute(
    "aRandom",
    new THREE.InstancedBufferAttribute(randoms, 1),
  );
  return { geometry, count };
}

interface VideoSceneProps {
  src: string;
  paused: boolean;
  voxels: boolean;
}

function VideoScene({ src, paused, voxels }: VideoSceneProps) {
  // Suspends until the video's metadata is loaded, so its size is known below
  const texture = useVideoTexture(src, {
    muted: true,
    loop: true,
    playsInline: true,
    crossOrigin: "anonymous",
    start: !paused,
  });
  const canvas = useThree((state) => state.gl.domElement);
  const size = useThree((state) => state.size);

  useEffect(() => {
    const video = texture.image;
    if (paused) video.pause();
    else void video.play();
  }, [texture, paused]);

  const videoResolution = useMemo(
    () =>
      new THREE.Vector2(texture.image.videoWidth, texture.image.videoHeight),
    [texture],
  );

  const videoUniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uVideoResolution: { value: videoResolution },
      uTime: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
    }),
    [texture, videoResolution],
  );

  const voxelUniforms = useMemo(
    () => ({
      uTexture: { value: texture },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uVideoResolution: { value: videoResolution },
      uPointerPx: { value: new THREE.Vector2(0, 0) },
      uDiameter: { value: VOXEL_AREA_DIAMETER },
      uCellSize: { value: VOXEL_SIZE },
      uMaxHeight: { value: VOXEL_MAX_HEIGHT },
      uIntensity: { value: 0 },
      uTime: { value: 0 },
      uBrandCyan: { value: themeColor("--color-trick-secondary-300") },
      uBrandViolet: { value: themeColor("--color-trick-primary-500") },
      uBrandMagenta: { value: themeColor("--color-trick-accent-400") },
      uBrandMix: { value: BRAND_SIDE_MIX },
    }),
    [texture, videoResolution],
  );

  const cols = Math.ceil(size.width / VOXEL_SIZE) + 1;
  const rows = Math.ceil(size.height / VOXEL_SIZE) + 1;
  const voxelGrid = useMemo(
    () => createVoxelGeometry(cols, rows),
    [cols, rows],
  );
  useEffect(() => () => voxelGrid.geometry.dispose(), [voxelGrid]);

  // Camera distance at which 1 world unit = 1 CSS px on the z = 0 plane
  const cameraZ =
    size.height / 2 / Math.tan(THREE.MathUtils.degToRad(CAMERA_FOV / 2));

  const videoMaterialRef = useRef<THREE.ShaderMaterial>(null);
  const voxelMaterialRef = useRef<THREE.ShaderMaterial>(null);
  // Raw cursor state written by the listener; uniforms ease toward it
  const pointerTarget = useRef({ x: 0.5, y: 0.5, inside: false });
  const lastTargetPx = useRef<{ x: number; y: number } | null>(null);

  // The canvas usually sits under page content with pointer-events: none,
  // so track the cursor on window and map it into the canvas' own box.
  useEffect(() => {
    const handleMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width;
      const y = 1 - (event.clientY - rect.top) / rect.height;
      pointerTarget.current = {
        x,
        y,
        inside: x >= 0 && x <= 1 && y >= 0 && y <= 1,
      };
    };
    const handleLeave = () => {
      pointerTarget.current = { ...pointerTarget.current, inside: false };
    };
    window.addEventListener("pointermove", handleMove);
    document.documentElement.addEventListener("pointerleave", handleLeave);
    return () => {
      window.removeEventListener("pointermove", handleMove);
      document.documentElement.removeEventListener("pointerleave", handleLeave);
    };
  }, [canvas]);

  useFrame(({ clock, size: { width, height } }, delta) => {
    const video = videoMaterialRef.current;
    if (!video) return;
    const target = pointerTarget.current;
    const v = video.uniforms;

    v.uTime.value = clock.elapsedTime;
    v.uResolution.value.set(width, height);
    v.uPointer.value.lerp(
      { x: target.x, y: target.y },
      ease(FOLLOW_EASE, delta),
    );

    const voxel = voxelMaterialRef.current;
    if (!voxel) return;
    const vx = voxel.uniforms;

    // Cursor speed drives the lift: rises fast while moving, settles slowly
    const targetPx = { x: target.x * width, y: target.y * height };
    const last = lastTargetPx.current;
    const speed = last
      ? Math.hypot(targetPx.x - last.x, targetPx.y - last.y) /
        Math.max(delta, 1e-3)
      : 0;
    lastTargetPx.current = targetPx;
    const lift = target.inside ? Math.min(speed / VOXEL_FULL_SPEED, 1) : 0;
    const current = vx.uIntensity.value as number;
    vx.uIntensity.value = THREE.MathUtils.lerp(
      current,
      lift,
      ease(lift > current ? LIFT_EASE : SETTLE_EASE, delta),
    );

    vx.uTime.value = clock.elapsedTime;
    vx.uResolution.value.set(width, height);
    vx.uPointerPx.value.set(
      (v.uPointer.value.x - 0.5) * width,
      (v.uPointer.value.y - 0.5) * height,
    );
  });

  return (
    <>
      <PerspectiveCamera
        makeDefault
        fov={CAMERA_FOV}
        position={[0, 0, cameraZ]}
        near={1}
        far={cameraZ * 2}
      />
      <mesh frustumCulled={false} renderOrder={-1}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          ref={videoMaterialRef}
          vertexShader={videoVertexShader}
          fragmentShader={videoFragmentShader}
          uniforms={videoUniforms}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {voxels && (
        <instancedMesh
          key={voxelGrid.count}
          args={[voxelGrid.geometry, undefined, voxelGrid.count]}
          frustumCulled={false}
        >
          <shaderMaterial
            ref={voxelMaterialRef}
            vertexShader={voxelVertexShader}
            fragmentShader={voxelFragmentShader}
            uniforms={voxelUniforms}
            toneMapped={false}
          />
        </instancedMesh>
      )}
    </>
  );
}

/**
 * Renders a video as a WebGL texture through a custom shader, sized to its
 * container. Drop it inside any positioned element; the shaders in
 * ./shaders.ts are where effects get added.
 */
export function VideoCanvas({
  src,
  className = "pointer-events-none absolute inset-0",
  paused = false,
  voxels = false,
}: VideoCanvasProps) {
  return (
    <div aria-hidden="true" className={className}>
      <Canvas dpr={[1, 2]} gl={{ antialias: false }}>
        <Suspense fallback={null}>
          <VideoScene src={src} paused={paused} voxels={voxels} />
        </Suspense>
      </Canvas>
    </div>
  );
}
