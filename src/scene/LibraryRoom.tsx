import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useLife } from "../state/store.ts";
import { LIBRARY_X } from "./geo.ts";
import { CASE_PITCH, SHELF_COUNT, SHELF_PITCH, SHELF_WIDTH, caseCount, layoutBooks } from "./libraryLayout.ts";

function spineTexture(title: string, paper: string, ink: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 400;
  const context = canvas.getContext("2d");
  if (context) {
    context.fillStyle = paper;
    context.fillRect(0, 0, 640, 400);
    context.fillStyle = ink;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.font = "600 52px Geist, sans-serif";
    const words = title.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (context.measureText(next).width > 560 && line) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    const shown = lines.slice(0, 4);
    shown.forEach((text, index) => {
      context.fillText(text, 320, 200 + (index - (shown.length - 1) / 2) * 62);
    });
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function BookMesh({
  title,
  paper,
  ink,
  position,
  size,
  selected,
  dim,
  fresh,
  onSelect,
}: {
  title: string;
  paper: string;
  ink: string;
  position: [number, number, number];
  size: [number, number, number];
  selected: boolean;
  dim: boolean;
  fresh: boolean;
  onSelect: () => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const [hover, setHover] = useState(false);
  const scale = useRef(fresh ? 0.15 : 1);
  const texture = useMemo(() => spineTexture(title, paper, ink), [ink, paper, title]);

  useEffect(() => () => texture.dispose(), [texture]);

  useFrame((_, delta) => {
    const group = ref.current;
    if (!group) return;
    scale.current = THREE.MathUtils.damp(scale.current, 1, 5, delta);
    const lift = hover || selected ? 0.055 : 0;
    group.position.y = THREE.MathUtils.damp(group.position.y, position[1] + lift, 8, delta);
    group.position.z = THREE.MathUtils.damp(group.position.z, position[2] + (selected ? 0.08 : 0), 8, delta);
    group.scale.setScalar(scale.current);
  });

  return (
    <group
      ref={ref}
      position={position}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onPointerOver={(event) => {
        event.stopPropagation();
        setHover(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHover(false);
        document.body.style.cursor = "";
      }}
    >
      <mesh>
        <boxGeometry args={size} />
        <meshStandardMaterial
          color={paper}
          roughness={0.72}
          emissive={selected ? "#ffffff" : "#000000"}
          emissiveIntensity={selected ? 0.18 : 0}
          transparent
          opacity={dim ? 0.22 : 1}
        />
      </mesh>
      <mesh position={[0, 0, size[2] / 2 + 0.001]}>
        <planeGeometry args={[size[0] * 0.92, size[1] * 0.9]} />
        <meshBasicMaterial map={texture} toneMapped={false} transparent opacity={dim ? 0.35 : 1} />
      </mesh>
      {(hover || selected) && (
        <Html position={[0, size[1] / 2 + 0.16, size[2] / 2]} center zIndexRange={[30, 0]} style={{ pointerEvents: "none" }}>
          <div className="book-tag">{title}</div>
        </Html>
      )}
    </group>
  );
}

function Bookcase({ x }: { x: number }) {
  const height = 0.2 + SHELF_COUNT * SHELF_PITCH;
  return (
    <group position={[x, 0, 0]}>
      <mesh position={[0, height / 2, -0.16]} raycast={() => null}>
        <boxGeometry args={[SHELF_WIDTH + 0.28, height, 0.04]} />
        <meshStandardMaterial color="#16161a" roughness={0.8} metalness={0.35} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} raycast={() => null} position={[(SHELF_WIDTH / 2 + 0.04) * side, height / 2, 0]}>
          <boxGeometry args={[0.045, height, 0.32]} />
          <meshStandardMaterial color="#3a3a40" metalness={0.7} roughness={0.28} />
        </mesh>
      ))}
      {Array.from({ length: SHELF_COUNT + 1 }, (_, index) => (
        <mesh key={index} raycast={() => null} position={[0, 0.08 + index * SHELF_PITCH, -0.02]}>
          <boxGeometry args={[SHELF_WIDTH + 0.08, 0.028, 0.32]} />
          <meshStandardMaterial color="#4a4a52" metalness={0.78} roughness={0.22} />
        </mesh>
      ))}
    </group>
  );
}

function Dust() {
  const ref = useRef<THREE.Points>(null);
  const geometry = useMemo(() => {
    const positions = new Float32Array(70 * 3);
    for (let index = 0; index < 70; index += 1) {
      positions[index * 3] = (Math.random() - 0.5) * 7;
      positions[index * 3 + 1] = 0.3 + Math.random() * 2.2;
      positions[index * 3 + 2] = -0.4 + Math.random() * 1.6;
    }
    const next = new THREE.BufferGeometry();
    next.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return next;
  }, []);

  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.03;
  });

  return (
    <points ref={ref} geometry={geometry}>
      <pointsMaterial color="#ffffff" size={0.012} transparent opacity={0.28} depthWrite={false} toneMapped={false} />
    </points>
  );
}

export function LibraryRoom() {
  const entries = useLife((state) => state.data.library);
  const filter = useLife((state) => state.libraryFilter);
  const selectedId = useLife((state) => state.selectedEntryId);
  const selectEntry = useLife((state) => state.selectEntry);
  const freshId = useLife((state) => state.freshEntryId);
  const clearFresh = useLife((state) => state.clearFresh);
  const light = useRef<THREE.SpotLight>(null);
  const target = useRef<THREE.Object3D>(null);
  const placed = useMemo(() => layoutBooks(entries), [entries]);
  const cases = caseCount(entries) + 1;

  useLayoutEffect(() => {
    if (light.current && target.current) light.current.target = target.current;
  }, []);

  useEffect(() => {
    if (!freshId) return;
    const timer = window.setTimeout(() => clearFresh(), 1200);
    return () => window.clearTimeout(timer);
  }, [clearFresh, freshId]);

  return (
    <group position={[LIBRARY_X, 0, 0]}>
      <object3D ref={target} position={[0, 1.2, -1]} />
      <spotLight ref={light} position={[0.2, 3.6, 2.4]} angle={0.62} penumbra={0.7} intensity={36} distance={14} color="#f7f7f8" />
      <pointLight position={[0, 1.8, 1.4]} intensity={6} distance={8} color="#f4f4f6" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -0.4]}>
        <circleGeometry args={[3.2, 48]} />
        <meshBasicMaterial color="#000000" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <group position={[0, 0, -1.15]}>
        {Array.from({ length: cases }, (_, index) => (
          <Bookcase key={index} x={index * CASE_PITCH} />
        ))}
        {placed.map((book) => (
          <BookMesh
            key={book.entry.id}
            title={book.entry.title}
            paper={book.paper}
            ink={book.ink}
            position={book.position}
            size={book.size}
            selected={book.entry.id === selectedId}
            dim={filter !== "alla" && book.entry.kind !== filter}
            fresh={book.entry.id === freshId}
            onSelect={() => selectEntry(book.entry.id === selectedId ? null : book.entry.id)}
          />
        ))}
      </group>
      <Dust />
    </group>
  );
}
