import { Grid } from "@react-three/drei";
import { useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { CameraRig } from "./CameraRig.tsx";
import { CharacterRoom } from "./CharacterRoom.tsx";
import { GlobeRoom } from "./GlobeRoom.tsx";
import { LibraryRoom } from "./LibraryRoom.tsx";

function Tone() {
  const gl = useThree((state) => state.gl);
  useLayoutEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1.05;
    gl.setClearColor("#050506");
  }, [gl]);
  return null;
}

function GroundShadow() {
  const texture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 128;
    const context = canvas.getContext("2d");
    if (context) {
      const gradient = context.createRadialGradient(64, 64, 8, 64, 64, 64);
      gradient.addColorStop(0, "rgba(0,0,0,0.55)");
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 128, 128);
    }
    const next = new THREE.CanvasTexture(canvas);
    return next;
  }, []);

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
      <circleGeometry args={[1.7, 48]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} />
    </mesh>
  );
}

export function World() {
  return (
    <>
      <Tone />
      <color attach="background" args={["#050506"]} />
      <fog attach="fog" args={["#050506", 14, 32]} />
      <hemisphereLight args={["#c8c8d0", "#121214", 0.45]} />
      <directionalLight position={[5, 7, 6]} intensity={1.35} />
      <directionalLight position={[-4, 2, -3]} intensity={0.2} />
      <Grid
        position={[0, 0, 0]}
        args={[1, 1]}
        cellSize={0.55}
        cellThickness={0.6}
        cellColor="#6a6a72"
        sectionSize={2.75}
        sectionThickness={1.1}
        sectionColor="#a0a0a8"
        fadeDistance={16}
        fadeStrength={1.6}
        infiniteGrid
        followCamera={false}
      />
      <GroundShadow />
      <GlobeRoom />
      <CharacterRoom />
      <LibraryRoom />
      <CameraRig />
    </>
  );
}
