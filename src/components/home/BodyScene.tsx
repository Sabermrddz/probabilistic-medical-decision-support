"use client";

import { useGLTF } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { DISEASE_COLORS } from "@/lib/colors";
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
    g.addColorStop(0.35, "rgba(255,255,255,0.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function Rig({ pointer, reduce }: { pointer: MutableRefObject<PointerState>; reduce: boolean }) {
  const { scene } = useGLTF(MODEL_URL, false);
  const root = useRef<THREE.Group>(null);
  const glows = useRef<Array<THREE.Group | null>>([]);
  const spin = useRef(0);
  const par = useRef({ x: 0, y: 0 });
  const glowTex = useMemo(makeGlowTexture, []);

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

    const shell = layer(
      new THREE.MeshPhysicalMaterial({ color: "#D3E6FF", roughness: 0.32, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.25, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false }),
      1,
    );
    const wire = layer(new THREE.MeshBasicMaterial({ color: "#2563EB", wireframe: true, transparent: true, opacity: 0.16, depthWrite: false }), 2);
    const aura = layer(new THREE.MeshBasicMaterial({ color: DISEASE_COLORS.influenza.base, transparent: true, opacity: 0.2, side: THREE.BackSide, depthWrite: false }), 0);
    return { scale, offset: center.clone().multiplyScalar(-scale), shell, wire, aura };
  }, [scene]);

  useEffect(
    () => () => {
      glowTex.dispose();
    },
    [glowTex],
  );

  useFrame((state, dt) => {
    const g = root.current;
    if (!g) return;
    const t = state.clock.elapsedTime;
    if (!reduce) {
      spin.current += dt * 0.2;
      const k = 1 - Math.exp(-4 * dt);
      par.current.x += (pointer.current.x - par.current.x) * k;
      par.current.y += (pointer.current.y - par.current.y) * k;
    }
    g.rotation.y = Math.PI + spin.current + par.current.x * 0.4;
    g.rotation.x = -par.current.y * 0.07;
    g.position.y = reduce ? 0 : Math.sin(t * 0.9) * 0.05;
    g.position.x = par.current.x * 0.12;
    g.scale.setScalar(reduce ? 1 : 1 + Math.sin(t * 1.5) * 0.007);
    glows.current.forEach((m, i) => m?.scale.setScalar(reduce ? 1 : 1 + 0.14 * Math.sin(t * 1.9 + i * 1.1)));
  });

  const { scale, offset } = prepared;
  return (
    <group ref={root} rotation={[0, Math.PI, 0]}>
      <group scale={scale} position={offset}>
        <primitive object={prepared.shell} />
        <primitive object={prepared.wire} />
      </group>
      <group scale={1.045}>
        <group scale={scale} position={offset}>
          <primitive object={prepared.aura} />
        </group>
      </group>
      {ORGANS.map((o, i) => {
        const c = DISEASE_COLORS[o.disease].base;
        const halo = Math.max(o.size[0], o.size[1], o.size[2]) * BODY_HEIGHT * 7;
        return (
          <group
            key={o.disease}
            ref={(el) => {
              glows.current[i] = el;
            }}
            position={[o.pos[0] * BODY_HEIGHT, (o.pos[1] - 0.5) * BODY_HEIGHT, o.pos[2] * BODY_HEIGHT]}
          >
            <sprite scale={[halo, halo, 1]} renderOrder={4}>
              <spriteMaterial map={glowTex} color={c} transparent opacity={0.6} depthTest={false} depthWrite={false} />
            </sprite>
            <mesh scale={[o.size[0] * BODY_HEIGHT, o.size[1] * BODY_HEIGHT, o.size[2] * BODY_HEIGHT]} renderOrder={5}>
              <sphereGeometry args={[1, 28, 28]} />
              <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.9} roughness={0.35} transparent opacity={0.92} depthTest={false} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

interface Props {
  pointer: MutableRefObject<PointerState>;
  reduce: boolean;
  active: boolean;
}

/** Transparent canvas: bright studio lighting, glassy body, organ glows in disease colors. Never captures pointer events. */
export default function BodyScene({ pointer, reduce, active }: Props) {
  return (
    <Canvas
      className="!pointer-events-none"
      style={{ background: "transparent" }}
      flat
      dpr={[1, 1.5]}
      frameloop={active && !reduce ? "always" : "demand"}
      camera={{ position: [0, 0, CAMERA_Z], fov: FOV, near: 0.1, far: 60 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
      onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
    >
      <ambientLight intensity={1.0} />
      <hemisphereLight args={["#ffffff", "#cfe0ff", 1.2]} />
      <directionalLight position={[3, 5, 6]} intensity={2.4} />
      <directionalLight position={[-4, 2, -3]} intensity={1.2} color="#9cc2ff" />
      <pointLight position={[0, 1, 5]} intensity={14} distance={16} />
      <Rig pointer={pointer} reduce={reduce} />
    </Canvas>
  );
}
