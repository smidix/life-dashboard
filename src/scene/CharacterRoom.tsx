import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { useLife } from "../state/store.ts";
import { CHARACTER_X } from "./geo.ts";
import { CharacterFigure } from "./Mannequin.tsx";
import { Grass } from "./Grass.tsx";

export function CharacterRoom() {
  const spin = useRef<THREE.Group>(null);
  const yaw = useRef(0);
  const velocity = useRef(0);
  const drag = useRef<{ x: number; t: number } | null>(null);
  const light = useRef<THREE.SpotLight>(null);
  const target = useRef<THREE.Object3D>(null);
  const room = useLife((state) => state.room);
  const traveling = useLife((state) => state.traveling);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    if (light.current && target.current) light.current.target = target.current;
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const current = drag.current;
      if (!current) return;
      const dx = event.clientX - current.x;
      const now = performance.now();
      const dt = Math.max(0.016, (now - current.t) / 1000);
      const delta = dx * 0.01;
      yaw.current += delta;
      velocity.current = delta / dt;
      current.x = event.clientX;
      current.t = now;
      invalidate();
    };
    const onUp = () => {
      drag.current = null;
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
  }, [invalidate]);

  useFrame((_, delta) => {
    if (!drag.current) {
      yaw.current += velocity.current * Math.min(0.033, delta);
      velocity.current *= Math.exp(-3.2 * Math.min(0.033, delta));
    }
    if (spin.current) spin.current.rotation.y = yaw.current;
  });

  return (
    <group position={[CHARACTER_X, 0, 0]}>
      <object3D ref={target} position={[0, 1.15, 0]} />
      <spotLight
        ref={light}
        position={[0.4, 4.6, 2.4]}
        angle={0.48}
        penumbra={0.75}
        intensity={28}
        distance={14}
        color="#f4f4f2"
      />
      <pointLight position={[-1.4, 2.2, 1.6]} intensity={4} color="#9aa0b4" distance={8} />
      <spotLight position={[0.15, 2.15, 2.8]} angle={0.46} penumbra={0.65} intensity={46} distance={10} color="#fff6ee" />
      <pointLight position={[0.35, 1.55, 1.8]} intensity={6} distance={6} color="#ffffff" />
      {[-2.1, -0.7, 0.7, 2.1].map((x, index) => (
        <mesh key={x} position={[x, 2.15, -3.4]}>
          <planeGeometry args={[index % 2 === 0 ? 0.55 : 0.85, 4.4]} />
          <meshStandardMaterial color="#141418" emissive="#2a2a32" emissiveIntensity={0.35} />
        </mesh>
      ))}
      <group
        ref={spin}
        onPointerDown={(event) => {
          if (room !== "character" || traveling) return;
          event.stopPropagation();
          drag.current = { x: event.clientX, t: performance.now() };
          velocity.current = 0;
        }}
      >
        <mesh position={[0, 0.07, 0]}>
          <cylinderGeometry args={[1.46, 1.54, 0.14, 80]} />
          <meshStandardMaterial color="#141418" metalness={0.72} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.142, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.38, 1.46, 80]} />
          <meshBasicMaterial color="#f2f2f4" transparent opacity={0.7} />
        </mesh>
        {Array.from({ length: 36 }, (_, index) => {
          const angle = (index / 36) * Math.PI * 2;
          const long = index % 6 === 0;
          return (
            <mesh
              key={index}
              position={[Math.cos(angle) * 1.4, 0.146, Math.sin(angle) * 1.4]}
              rotation={[0, -angle, 0]}
            >
              <boxGeometry args={[0.012, 0.006, long ? 0.12 : 0.05]} />
              <meshBasicMaterial color="#ffffff" transparent opacity={long ? 0.65 : 0.26} />
            </mesh>
          );
        })}
        <group position={[0, 0.145, 0]}>
          <Grass radius={1.3} inner={0} length={0.42} />
        </group>
        <group position={[0, 0.16, 0]}>
          <CharacterFigure />
        </group>
        <mesh
          rotation={[-Math.PI / 2, 0, 0]}
          position={[0, 0.2, 0]}
          onPointerDown={(event) => {
            if (room !== "character" || traveling) return;
            event.stopPropagation();
            drag.current = { x: event.clientX, t: performance.now() };
            velocity.current = 0;
          }}
        >
          <circleGeometry args={[1.9, 48]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
