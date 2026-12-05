import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

const COUNT = 4200;

export function Grass({
  radius = 1.28,
  inner = 0,
  length = 0.38,
}: {
  radius?: number;
  inner?: number;
  length?: number;
}) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => {
    const next = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.86,
      metalness: 0,
      side: THREE.DoubleSide,
      vertexColors: true,
    });
    next.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      shader.vertexShader = shader.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
           uniform float uTime;
           attribute float aPhase;`,
        )
        .replace(
          "#include <begin_vertex>",
          `#include <begin_vertex>
           float tip = uv.y;
           transformed.x += sin(uTime * 1.35 + aPhase) * 0.065 * tip * tip;
           transformed.z += cos(uTime * 1.05 + aPhase * 1.2) * 0.04 * tip * tip;`,
        );
      next.userData.shader = shader;
    };
    next.customProgramCacheKey = () => "grass-wind";
    return next;
  }, []);

  const geometry = useMemo(() => {
    const blade = new THREE.PlaneGeometry(0.036, 0.28, 1, 3);
    blade.translate(0, 0.14, 0);
    const cross = blade.clone();
    cross.rotateY(0.85);
    const merged = mergeGeometries([blade, cross]);
    if (!merged) return blade;
    const colors = new Float32Array(merged.attributes.position.count * 3);
    const uv = merged.attributes.uv;
    for (let index = 0; index < merged.attributes.position.count; index += 1) {
      const tip = uv.getY(index);
      colors[index * 3] = 0.08 + tip * 0.18;
      colors[index * 3 + 1] = 0.16 + tip * 0.34;
      colors[index * 3 + 2] = 0.05 + tip * 0.08;
    }
    merged.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    const phase = new Float32Array(COUNT);
    for (let index = 0; index < COUNT; index += 1) phase[index] = Math.random() * Math.PI * 2;
    merged.setAttribute("aPhase", new THREE.InstancedBufferAttribute(phase, 1));
    return merged;
  }, []);

  useLayoutEffect(() => {
    const current = mesh.current;
    if (!current) return;
    const dummy = new THREE.Object3D();
    const color = new THREE.Color();
    for (let index = 0; index < COUNT; index += 1) {
      const angle = Math.random() * Math.PI * 2;
      const span = Math.max(0.04, radius - inner);
      const distance = inner + Math.sqrt(Math.random()) * span;
      dummy.position.set(Math.cos(angle) * distance, 0, Math.sin(angle) * distance);
      dummy.rotation.set((Math.random() - 0.5) * 0.22, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.22);
      const height = length * (0.72 + Math.random() * 0.55);
      dummy.scale.set(0.75 + Math.random() * 0.5, height, 0.75 + Math.random() * 0.5);
      dummy.updateMatrix();
      current.setMatrixAt(index, dummy.matrix);
      color.setHSL(0.3 + Math.random() * 0.08, 0.42, 0.72 + Math.random() * 0.2);
      current.setColorAt(index, color);
    }
    current.instanceMatrix.needsUpdate = true;
    if (current.instanceColor) current.instanceColor.needsUpdate = true;
  }, [inner, length, radius]);

  useFrame(({ clock }) => {
    const shader = material.userData.shader as { uniforms: { uTime: { value: number } } } | undefined;
    if (shader) shader.uniforms.uTime.value = clock.elapsedTime;
  });

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} receiveShadow renderOrder={2}>
        <circleGeometry args={[radius + 0.02, 64]} />
        <meshStandardMaterial
          color="#14301c"
          roughness={1}
          polygonOffset
          polygonOffsetFactor={-2}
          polygonOffsetUnits={-2}
        />
      </mesh>
      <instancedMesh ref={mesh} args={[geometry, material, COUNT]} />
    </group>
  );
}
