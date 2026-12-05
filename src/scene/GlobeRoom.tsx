import { Html } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import type { PointKind } from "../data/types.ts";
import { useLife } from "../state/store.ts";
import { EUROPE_YAW, GLOBE_RADIUS, latLonToVec3, placeMarkers, type PlacedPoint } from "./geo.ts";
import { buildLandDots, type LandDots } from "./landDots.ts";

const POINT_COLOR: Record<PointKind, string> = {
  bild: "#ffffff",
  resa: "#f0f0f4",
  sagt: "#b4b4ba",
  koppling: "#d2d2d8",
};

const POINT_LABEL: Record<PointKind, string> = {
  bild: "Bild",
  resa: "Resa",
  sagt: "Sagt",
  koppling: "Koppling",
};

function glowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext("2d");
  if (context) {
    const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32);
    gradient.addColorStop(0, "rgba(255,255,255,1)");
    gradient.addColorStop(0.18, "rgba(255,255,255,.85)");
    gradient.addColorStop(0.4, "rgba(255,255,255,.25)");
    gradient.addColorStop(1, "rgba(255,255,255,0)");
    context.fillStyle = gradient;
    context.fillRect(0, 0, 64, 64);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function phaseOf(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) hash = (hash * 33 + id.charCodeAt(index)) % 997;
  return (hash / 997) * Math.PI * 2;
}

function MemoryMarker({
  marker,
  texture,
  selected,
  onSelect,
  onHot,
}: {
  marker: PlacedPoint;
  texture: THREE.Texture;
  selected: boolean;
  onSelect: () => void;
  onHot: (delta: number) => void;
}) {
  const ring = useRef<THREE.Mesh>(null);
  const sprite = useRef<THREE.Sprite>(null);
  const hotRef = useRef(false);
  const [hot, setHot] = useState(false);
  const radial = useMemo(() => new THREE.Vector3(...marker.position).normalize(), [marker.position]);
  const align = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), radial), [radial]);
  const pin = useMemo(() => {
    const geometry = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      radial.clone().multiplyScalar(0.1),
    ]);
    const material = new THREE.LineBasicMaterial({
      color: POINT_COLOR[marker.point.kind],
      transparent: true,
      opacity: 0.6,
    });
    return new THREE.Line(geometry, material);
  }, [marker.point.kind, radial]);
  const phase = useMemo(() => phaseOf(marker.point.id), [marker.point.id]);

  useEffect(
    () => () => {
      pin.geometry.dispose();
      (pin.material as THREE.Material).dispose();
    },
    [pin],
  );

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const wave = (time * 0.6 + phase) % 1;
    const ringMesh = ring.current;
    if (ringMesh) {
      const scale = 1 + wave * 1.6;
      ringMesh.scale.setScalar(scale);
      const material = ringMesh.material as THREE.MeshBasicMaterial;
      material.opacity = 0.8 * (1 - wave);
    }
    const glow = sprite.current;
    if (glow) {
      const scale = hot || selected ? 0.24 : 0.13 + Math.sin(time * 2 + phase) * 0.015;
      glow.scale.setScalar(scale);
    }
  });

  return (
    <group
      position={marker.position}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerOver={(event) => {
        event.stopPropagation();
        if (!hotRef.current) {
          hotRef.current = true;
          setHot(true);
          onHot(1);
        }
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        if (hotRef.current) {
          hotRef.current = false;
          setHot(false);
          onHot(-1);
        }
        document.body.style.cursor = "";
      }}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
    >
      <sprite ref={sprite} scale={0.13}>
        <spriteMaterial
          map={texture}
          color={POINT_COLOR[marker.point.kind]}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          transparent
          toneMapped={false}
        />
      </sprite>
      <mesh ref={ring} quaternion={align}>
        <ringGeometry args={[0.05, 0.058, 40]} />
        <meshBasicMaterial
          color={POINT_COLOR[marker.point.kind]}
          transparent
          opacity={0.8}
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </mesh>
      <primitive object={pin} />
      {(hot || selected) && (
        <Html position={radial.clone().multiplyScalar(0.18)} center zIndexRange={[40, 0]} style={{ pointerEvents: "none" }}>
          <div className="mem-label">
            {marker.point.title}
            <small>{POINT_LABEL[marker.point.kind]}</small>
          </div>
        </Html>
      )}
      <mesh>
        <sphereGeometry args={[0.08, 10, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

function MemoryArcs({ markers, texture }: { markers: PlacedPoint[]; texture: THREE.Texture }) {
  const pulses = useRef<Array<THREE.Sprite | null>>([]);
  const curves = useMemo(() => {
    const home = new THREE.Vector3(...latLonToVec3(59.33, 18.07, GLOBE_RADIUS * 1.012));
    return markers.flatMap((marker) => {
      if (marker.point.kind !== "resa" && marker.point.kind !== "koppling") return [];
      const end = new THREE.Vector3(...marker.position);
      if (home.distanceTo(end) < 0.45) return [];
      const mid = home.clone().add(end).multiplyScalar(0.5);
      mid.setLength(GLOBE_RADIUS * (1.02 + home.distanceTo(end) * 0.28));
      return [new THREE.QuadraticBezierCurve3(home, mid, end)];
    });
  }, [markers]);
  const lines = useMemo(
    () =>
      curves.map(
        (curve) =>
          new THREE.Line(
            new THREE.BufferGeometry().setFromPoints(curve.getPoints(64)),
            new THREE.LineBasicMaterial({ color: "#f4f4f6", transparent: true, opacity: 0.34, depthWrite: false }),
          ),
      ),
    [curves],
  );

  useEffect(
    () => () => {
      for (const line of lines) {
        line.geometry.dispose();
        (line.material as THREE.Material).dispose();
      }
    },
    [lines],
  );

  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    curves.forEach((curve, index) => {
      const sprite = pulses.current[index];
      if (!sprite) return;
      sprite.position.copy(curve.getPoint((time * 0.18 + index * 0.37) % 1));
    });
  });

  return (
    <>
      {lines.map((line, index) => (
        <group key={index}>
          <primitive object={line} />
          <sprite
            ref={(node) => {
              pulses.current[index] = node;
            }}
            scale={0.06}
          >
            <spriteMaterial
              map={texture}
              color="#ffffff"
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              transparent
              toneMapped={false}
            />
          </sprite>
        </group>
      ))}
    </>
  );
}

const scratch = new THREE.Vector3();
const right = new THREE.Vector3();
const up = new THREE.Vector3();
const yawAxis = new THREE.Vector3(0, 1, 0);
const spin = new THREE.Quaternion();

function Atmosphere() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.FrontSide,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
        vertexShader: `
          varying vec3 vNormal;
          varying vec3 vWorld;
          void main() {
            vNormal = normalize(normalMatrix * normal);
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorld = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          varying vec3 vNormal;
          varying vec3 vWorld;
          void main() {
            vec3 viewDir = normalize(cameraPosition - vWorld);
            float fresnel = pow(1.0 - max(dot(normalize(vNormal), viewDir), 0.0), 2.5);
            gl_FragColor = vec4(vec3(0.9), fresnel * 0.72);
          }
        `,
      }),
    [],
  );

  return (
    <mesh material={material} scale={1.045} renderOrder={2}>
      <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
    </mesh>
  );
}

function Orbit({
  rx,
  ry,
  rotation,
  opacity,
}: {
  rx: number;
  ry: number;
  rotation: [number, number, number];
  opacity: number;
}) {
  const geometry = useMemo(() => {
    const curve = new THREE.EllipseCurve(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
    const points = curve.getPoints(220).map((point) => new THREE.Vector3(point.x, point.y, 0));
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [rx, ry]);
  const material = useMemo(
    () => new THREE.LineBasicMaterial({ color: "#ffffff", transparent: true, opacity, toneMapped: false }),
    [opacity],
  );
  const line = useMemo(() => new THREE.Line(geometry, material), [geometry, material]);

  return (
    <group rotation={rotation}>
      <primitive object={line} />
    </group>
  );
}

export function GlobeRoom() {
  const group = useRef<THREE.Group>(null);
  const quat = useRef(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), EUROPE_YAW));
  const angVel = useRef(new THREE.Vector3());
  const drag = useRef<{ x: number; y: number; moved: boolean; t: number; travel: number } | null>(null);
  const moved = useRef(false);
  const hot = useRef(0);
  const idle = useRef(0);
  const auto = useRef(0);
  const glow = useMemo(() => glowTexture(), []);
  const camera = useThree((state) => state.camera);
  const points = useLife((state) => state.data.globePoints);
  const legend = useLife((state) => state.legend);
  const selectedId = useLife((state) => state.selectedPointId);
  const selectPoint = useLife((state) => state.selectPoint);
  const traveling = useLife((state) => state.traveling);
  const [dots, setDots] = useState<LandDots | null>(null);

  const visiblePoints = useMemo(
    () => points.filter((point) => legend[point.kind]),
    [legend, points],
  );
  const markers = useMemo(() => placeMarkers(visiblePoints, GLOBE_RADIUS + 0.045), [visiblePoints]);

  useEffect(() => {
    let cancel = false;
    const handle = window.setTimeout(() => {
      const built = buildLandDots(GLOBE_RADIUS + 0.012, 6500);
      if (!cancel) setDots(built);
    }, 30);
    return () => {
      cancel = true;
      window.clearTimeout(handle);
    };
  }, []);

  useEffect(() => {
    if (selectedId && !visiblePoints.some((point) => point.id === selectedId)) {
      selectPoint(null);
    }
  }, [selectPoint, selectedId, visiblePoints]);

  const landGeometry = useMemo(() => {
    if (!dots) return null;
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.BufferAttribute(dots.positions, 3));
    geometry.setAttribute("color", new THREE.BufferAttribute(dots.colors, 3));
    return geometry;
  }, [dots]);

  useEffect(() => () => glow.dispose(), [glow]);

  useLayoutEffect(() => {
    group.current?.quaternion.copy(quat.current);
  }, []);

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const current = drag.current;
      if (!current || traveling) return;
      const dx = event.clientX - current.x;
      const dy = event.clientY - current.y;
      current.travel += Math.hypot(dx, dy);
      if (current.travel > 5) {
        current.moved = true;
        moved.current = true;
      }
      right.set(1, 0, 0).applyQuaternion(camera.quaternion);
      up.set(0, 1, 0).applyQuaternion(camera.quaternion);
      scratch.set(0, 0, 0).addScaledVector(up, dx * 0.0055).addScaledVector(right, dy * 0.0055);
      const angle = scratch.length();
      if (angle > 0) {
        spin.setFromAxisAngle(scratch.normalize(), angle);
        quat.current.premultiply(spin);
        const now = performance.now();
        const dt = Math.max(0.016, (now - current.t) / 1000);
        angVel.current.copy(scratch).multiplyScalar(angle / dt);
        if (angVel.current.length() > 2.6) angVel.current.multiplyScalar(2.6 / angVel.current.length());
        current.t = now;
      }
      current.x = event.clientX;
      current.y = event.clientY;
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
  }, [camera, traveling]);

  useFrame((_, delta) => {
    const dt = Math.min(0.033, delta);
    if (drag.current || traveling || hot.current > 0) {
      idle.current = 0;
      auto.current = 0;
    } else {
      idle.current += dt;
      if (idle.current > 3) auto.current = THREE.MathUtils.damp(auto.current, 0.16, 1.15, dt);
      else auto.current = 0;
    }
    if (!drag.current && angVel.current.lengthSq() > 0.00004) {
      const angle = angVel.current.length() * dt;
      scratch.copy(angVel.current).normalize();
      spin.setFromAxisAngle(scratch, angle);
      quat.current.premultiply(spin);
      angVel.current.multiplyScalar(Math.exp(-2.5 * dt));
    }
    if (auto.current > 0.0008) {
      spin.setFromAxisAngle(yawAxis, auto.current * dt);
      quat.current.premultiply(spin);
    }
    group.current?.quaternion.copy(quat.current);
  });

  return (
    <group
      ref={group}
      position={[0, 1.42, 0]}
      onPointerDown={(event) => {
        if (traveling) return;
        event.stopPropagation();
        drag.current = { x: event.clientX, y: event.clientY, moved: false, t: performance.now(), travel: 0 };
        moved.current = false;
        angVel.current.set(0, 0, 0);
        idle.current = 0;
        auto.current = 0;
      }}
    >
      <mesh renderOrder={0}>
        <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
        <meshStandardMaterial color="#121316" roughness={0.48} metalness={0.22} />
      </mesh>
      {landGeometry && (
        <points geometry={landGeometry} renderOrder={3}>
          <pointsMaterial
            size={0.02}
            vertexColors
            transparent
            opacity={0.92}
            depthWrite={false}
            toneMapped={false}
            sizeAttenuation
          />
        </points>
      )}
      <Atmosphere />
      <Orbit rx={2.15} ry={2.15} rotation={[1.2, 0.42, 0.18]} opacity={0.2} />
      <Orbit rx={2.45} ry={2.45} rotation={[0.92, -0.55, 0.4]} opacity={0.12} />
      <Orbit rx={2.7} ry={2.7} rotation={[1.38, 0.85, -0.2]} opacity={0.09} />
      <MemoryArcs markers={markers} texture={glow} />
      {markers.map((marker) => (
        <MemoryMarker
          key={marker.point.id}
          marker={marker}
          texture={glow}
          selected={marker.point.id === selectedId}
          onHot={(delta) => {
            hot.current = Math.max(0, hot.current + delta);
          }}
          onSelect={() => selectPoint(marker.point.id === selectedId ? null : marker.point.id)}
        />
      ))}
    </group>
  );
}
