import { type RefObject, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Edges } from "@react-three/drei";
import * as THREE from "three";

import { prefersReducedMotion } from "@/lib/gsap";

export type PointerState = { x: number; y: number };

/**
 * Resolves a `--color-trick-*` CSS custom property to a THREE.Color, so
 * lighting stays driven by the same tokens as the rest of the site instead
 * of duplicating hex values here. The tokens are declared in oklch(), which
 * THREE.Color's string parser doesn't understand (it silently falls back to
 * white) — routing through a 1x1 canvas's 2D fillStyle lets the browser do
 * the oklch -> sRGB conversion instead.
 */
function resolveCssColor(variable: string, fallback: string): THREE.Color {
  const raw =
    getComputedStyle(document.documentElement)
      .getPropertyValue(variable)
      .trim() || fallback;
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Color(fallback);
  ctx.fillStyle = raw;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b] = ctx.getImageData(0, 0, 1, 1).data;
  return new THREE.Color(r / 255, g / 255, b / 255);
}

// Rotates on its own, independent of the cursor. When this is swapped for
// the 3D logo model, only what's inside this group changes.
function RotatingSubject() {
  const groupRef = useRef<THREE.Group>(null);
  const reducedMotion = useMemo(() => prefersReducedMotion(), []);

  const colors = useMemo(
    () => ({
      black: resolveCssColor("--color-trick-black", "#0a0a0f"),
      purple: resolveCssColor("--color-trick-primary-500", "#9516e1"),
    }),
    [],
  );

  useFrame((_state, delta) => {
    if (!groupRef.current || reducedMotion) return;
    groupRef.current.rotation.x += delta * 0.25;
    groupRef.current.rotation.y += delta * 0.35;
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <boxGeometry args={[1.6, 1.6, 1.6]} />
        <meshStandardMaterial
          color={colors.black}
          metalness={0.2}
          roughness={0.7}
        />
        <Edges threshold={15} color={colors.purple} />
      </mesh>
    </group>
  );
}

// Sits near the camera, like a flash mounted on the viewer's own position,
// and only slides in x/y with the cursor — it is NOT attached to the
// rotating subject above and never moves on its own. Two earlier attempts
// got this wrong: (1) a light fixed in world space but close to the cube
// caught each face at a steeply different angle as the cube spun, so the
// highlight crawled across the surface with no cursor input at all; (2) a
// light attached to the rotating group stayed fixed *relative to the cube*,
// but that means it only ever lights one local face — as that face rotates
// away from the camera the visible side goes dark on its own, cursor or
// not. Keeping the light near the camera axis sidesteps both: whichever
// face currently faces the viewer is, by construction, also the one
// closest to facing the light, regardless of the cube's rotation phase.
function CursorLight({ pointer }: { pointer: RefObject<PointerState> }) {
  const lightRef = useRef<THREE.PointLight>(null);

  const purple = useMemo(
    () => resolveCssColor("--color-trick-primary-500", "#9516e1"),
    [],
  );

  useFrame(() => {
    const light = lightRef.current;
    if (!light) return;
    light.position.x = THREE.MathUtils.lerp(
      light.position.x,
      pointer.current.x * 1.6,
      0.08,
    );
    light.position.y = THREE.MathUtils.lerp(
      light.position.y,
      pointer.current.y * 1.6,
      0.08,
    );
  });

  return (
    <pointLight
      ref={lightRef}
      position={[0, 0, 5]}
      intensity={55}
      color={purple}
      distance={10}
      decay={2}
    />
  );
}

export function HeroCube({ pointer }: { pointer: RefObject<PointerState> }) {
  const white = useMemo(
    () => resolveCssColor("--color-trick-white", "#fdfdfd"),
    [],
  );

  return (
    <Canvas
      className="h-full w-full"
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{ position: [0, 0, 6], fov: 40 }}
    >
      <ambientLight intensity={0.3} color={white} />
      <CursorLight pointer={pointer} />
      <RotatingSubject />
    </Canvas>
  );
}
