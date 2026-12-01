"use client";

import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { DISEASE_COLORS } from "@/lib/colors";
import type { DiseaseId } from "@/lib/ids";
import { BODY_HEIGHT, CAMERA_Z, FOV, ORGANS } from "./bodyLayout";

const MODEL_URL = "/models/body.glb";
useGLTF.preload(MODEL_URL, false);

export interface PointerState {
  x: number;
  y: number;
}

function makeGlowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.28, "rgba(255,255,255,0.6)");
    g.addColorStop(0.62, "rgba(255,255,255,0.14)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeDust(count: number): THREE.BufferGeometry {
  const positions = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const radius = 1.0 + Math.random() * 2.1;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = -2.1 + Math.random() * 4.2;
    positions[i * 3 + 2] = Math.sin(angle) * radius - 0.35;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  return geometry;
}

interface RigProps {
  pointer: MutableRefObject<PointerState>;
  reduce: boolean;
  onPick: (disease: DiseaseId) => void;
}

function Rig({ pointer, reduce, onPick }: RigProps) {
  const { scene } = useGLTF(MODEL_URL, false);
  const root = useRef<THREE.Group>(null);
  const glows = useRef<Array<THREE.Group | null>>([]);
  const scan = useRef<THREE.Mesh>(null);
  const dust = useRef<THREE.Points>(null);
  const par = useRef({ x: 0, y: 0 });
  const glowTex = useMemo(() => makeGlowTexture(), []);
  const dustGeo = useMemo(() => makeDust(420), []);

  const materials = useMemo(() => {
    const shell = new THREE.MeshPhysicalMaterial({
      color: "#2F6FDE",
      roughness: 0.4,
      metalness: 0.05,
      clearcoat: 0.6,
      clearcoatRoughness: 0.32,
      transparent: true,
      opacity: 0.26,
      side: THREE.FrontSide,
      depthWrite: false,
      emissive: new THREE.Color("#1D4ED8"),
      emissiveIntensity: 0.3,
    });
    shell.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        `#include <emissivemap_fragment>
        float rim = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
        totalEmissiveRadiance += vec3(0.18, 0.52, 1.0) * rim * 1.25;`,
      );
    };
    shell.customProgramCacheKey = () => "medibayes-hero-shell";
    const wire = new THREE.MeshBasicMaterial({
      color: "#60A5FA",
      wireframe: true,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const aura = new THREE.MeshBasicMaterial({
      color: "#2563EB",
      transparent: true,
      opacity: 0.06,
      side: THREE.BackSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    return { shell, wire, aura };
  }, []);

  const prepared = useMemo(() => {
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = BODY_HEIGHT / size.y;

    const layer = (material: THREE.Material, order: number): THREE.Object3D => {
      const copy = cloneSkinned(scene);
      copy.traverse((o) => {
        if (o instanceof THREE.Mesh) {
          o.material = material;
          o.renderOrder = order;
          o.frustumCulled = false;
        }
      });
      return copy;
    };

    return {
      scale,
      offset: center.clone().multiplyScalar(-scale),
      shell: layer(materials.shell, 1),
      wire: layer(materials.wire, 2),
      aura: layer(materials.aura, 0),
    };
  }, [scene, materials]);

  useEffect(
    () => () => {
      glowTex.dispose();
      dustGeo.dispose();
      materials.shell.dispose();
      materials.wire.dispose();
      materials.aura.dispose();
    },
    [glowTex, dustGeo, materials],
  );

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const g = root.current;
    if (!g) return;

    if (!reduce) {
      const k = 1 - Math.exp(-3.2 * dt);
      par.current.x += (pointer.current.x - par.current.x) * k;
      par.current.y += (pointer.current.y - par.current.y) * k;
    }

    const sway = reduce ? 0 : Math.sin(t * 0.26) * 0.2;
    g.rotation.y = Math.PI + sway + par.current.x * 0.36;
    g.rotation.x = -par.current.y * 0.06;
    g.position.y = reduce ? 0 : Math.sin(t * 0.8) * 0.03;
    g.position.x = par.current.x * 0.08;
    g.scale.setScalar(reduce ? 1 : 1 + Math.sin(t * 1.1) * 0.004);

    if (scan.current) {
      const cycle = (t * 0.2) % 1;
      scan.current.position.y = -1.9 + cycle * 3.1;
      const mat = scan.current.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.06 + Math.sin(cycle * Math.PI) * 0.36;
    }

    if (dust.current) {
      dust.current.rotation.y = t * 0.025;
    }

    glows.current.forEach((m, i) => {
      const pulse = reduce ? 1 : 1 + 0.16 * Math.sin(t * 1.7 + i * 0.9);
      m?.scale.setScalar(pulse);
    });
  });

  const { scale, offset } = prepared;

  return (
    <group>
      <group ref={root} rotation={[0, Math.PI, 0]}>
        <group scale={scale} position={offset}>
          <primitive object={prepared.shell} />
          <primitive object={prepared.wire} />
        </group>
        <group scale={1.05}>
          <group scale={scale} position={offset}>
            <primitive object={prepared.aura} />
          </group>
        </group>

        {ORGANS.map((o, i) => {
          const c = DISEASE_COLORS[o.disease].base;
          const halo = Math.max(o.size[0], o.size[1], o.size[2]) * BODY_HEIGHT * 2.6;
          const core: [number, number, number] = [o.size[0] * BODY_HEIGHT * 0.38, o.size[1] * BODY_HEIGHT * 0.38, o.size[2] * BODY_HEIGHT * 0.38];
          return (
            <group
              key={o.disease}
              ref={(el) => {
                glows.current[i] = el;
              }}
              position={[o.pos[0] * BODY_HEIGHT, (o.pos[1] - 0.5) * BODY_HEIGHT, o.pos[2] * BODY_HEIGHT]}
              onClick={(e) => {
                e.stopPropagation();
                onPick(o.disease);
              }}
              onPointerOver={() => {
                document.body.style.cursor = "pointer";
              }}
              onPointerOut={() => {
                document.body.style.cursor = "auto";
              }}
            >
              <sprite scale={[halo, halo, 1]} renderOrder={4}>
                <spriteMaterial map={glowTex} color={c} transparent opacity={0.38} depthTest={false} depthWrite={false} />
              </sprite>
              <mesh scale={core} renderOrder={5}>
                <sphereGeometry args={[1, 28, 28]} />
                <meshBasicMaterial color={c} transparent opacity={0.8} depthTest={false} depthWrite={false} />
              </mesh>
            </group>
          );
        })}
      </group>

      <group position={[0, -1.82, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={0}>
          <circleGeometry args={[2.4, 64]} />
          <meshBasicMaterial map={glowTex} color="#2563EB" transparent opacity={0.32} depthWrite={false} blending={THREE.AdditiveBlending} />
        </mesh>
        {[0.82, 1.12, 1.46].map((r, i) => (
          <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
            <ringGeometry args={[r, r + 0.007, 96]} />
            <meshBasicMaterial color="#93C5FD" transparent opacity={0.3 - i * 0.07} depthWrite={false} blending={THREE.AdditiveBlending} />
          </mesh>
        ))}
      </group>

      <mesh ref={scan} rotation={[Math.PI / 2, 0, 0]} renderOrder={3}>
        <torusGeometry args={[1.08, 0.006, 8, 128]} />
        <meshBasicMaterial color="#7DD3FC" transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>

      <points ref={dust} geometry={dustGeo} renderOrder={1}>
        <pointsMaterial map={glowTex} color="#93C5FD" size={0.05} transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} sizeAttenuation />
      </points>
    </group>
  );
}

interface Props {
  pointer: MutableRefObject<PointerState>;
  reduce: boolean;
  onPick: (disease: DiseaseId) => void;
}

/** Transparent holographic body scan: glass shell, organ glows, floor rings, scan sweep and drifting dust. */
export default function BodyScene({ pointer, reduce, onPick }: Props) {
  return (
    <Canvas
      style={{ background: "transparent" }}
      dpr={[1, 1.8]}
      flat
      frameloop={reduce ? "demand" : "always"}
      camera={{ position: [0, 0.08, CAMERA_Z], fov: FOV, near: 0.1, far: 60 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <ambientLight intensity={0.45} />
      <hemisphereLight args={["#ffffff", "#cfe0ff", 0.55]} />
      <directionalLight position={[4, 6, 6]} intensity={1.2} />
      <directionalLight position={[-5, 2, -3]} intensity={0.4} color="#9cc2ff" />
      <pointLight position={[0, 0.8, 4.5]} intensity={4.5} distance={16} color="#60a5fa" />
      <Suspense fallback={null}>
        <Rig pointer={pointer} reduce={reduce} onPick={onPick} />
      </Suspense>
    </Canvas>
  );
}
