import { useAnimations, useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ErrorInfo, ReactNode } from "react";
import * as THREE from "three";

/** How much of each bone's animated forward pitch to remove. 1 returns it to the bind pose; above 1 straightens past the hunch. */
const POSTURE_BONES: { name: string; straighten: number }[] = [
  { name: "mixamorig:Hips", straighten: 1 },
  { name: "mixamorig:Spine", straighten: 1.4 },
  { name: "mixamorig:Spine1", straighten: 1.55 },
  { name: "mixamorig:Spine2", straighten: 1 },
  { name: "mixamorig:Neck", straighten: 1.65 },
  { name: "mixamorig:Head", straighten: 1.2 },
];

const postureDelta = new THREE.Quaternion();
const postureTwist = new THREE.Quaternion();
const postureSwing = new THREE.Quaternion();
const postureCorrected = new THREE.Quaternion();
const restByBone = new WeakMap<THREE.Object3D, THREE.Quaternion>();

function localPitch(delta: THREE.Quaternion): number {
  postureTwist.set(delta.x, 0, 0, delta.w);
  if (postureTwist.lengthSq() < 1e-10) return 0;
  postureTwist.normalize();
  return 2 * Math.atan2(postureTwist.x, postureTwist.w);
}

/** Average forward pitch of a clip, relative to the bone's bind rotation. */
function meanLocalPitch(clip: THREE.AnimationClip, boneName: string, rest: THREE.Quaternion): number {
  const track = clip.tracks.find((item) => item.name === `${boneName}.quaternion`) as
    | (THREE.KeyframeTrack & { createInterpolant: () => { evaluate: (time: number) => ArrayLike<number> } })
    | undefined;
  if (!track) return 0;
  const interpolant = track.createInterpolant();
  const sample = new THREE.Quaternion();
  const steps = 48;
  let sum = 0;
  for (let index = 0; index < steps; index += 1) {
    const time = (clip.duration * index) / (steps - 1);
    const value = interpolant.evaluate(time) as ArrayLike<number>;
    sample.set(value[0] ?? 0, value[1] ?? 0, value[2] ?? 0, value[3] ?? 1).normalize();
    postureDelta.copy(rest).invert().multiply(sample);
    sum += localPitch(postureDelta);
  }
  return sum / steps;
}

function straightenBone(bone: THREE.Bone, rest: THREE.Quaternion, meanPitch: number, straighten: number) {
  postureDelta.copy(rest).invert().multiply(bone.quaternion);
  const angle = localPitch(postureDelta);
  postureTwist.set(postureDelta.x, 0, 0, postureDelta.w);
  if (postureTwist.lengthSq() < 1e-10) postureTwist.identity();
  else postureTwist.normalize();
  postureSwing.copy(postureTwist).invert().multiply(postureDelta);
  const corrected = angle - meanPitch * straighten;
  postureCorrected.set(Math.sin(corrected / 2), 0, 0, Math.cos(corrected / 2));
  bone.quaternion.copy(rest).multiply(postureCorrected.multiply(postureSwing));
}

function MannequinMesh() {
  const white = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#f4f4f2", roughness: 0.45, metalness: 0.04 }),
    [],
  );
  const black = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#17171a", roughness: 0.58, metalness: 0.12 }),
    [],
  );

  return (
    <group>
      <mesh position={[-0.1, 0.3, 0]} material={white}>
        <capsuleGeometry args={[0.055, 0.28, 4, 12]} />
      </mesh>
      <mesh position={[0.1, 0.3, 0]} material={white}>
        <capsuleGeometry args={[0.055, 0.28, 4, 12]} />
      </mesh>
      <mesh position={[-0.1, 0.73, 0]} material={white}>
        <capsuleGeometry args={[0.074, 0.3, 4, 12]} />
      </mesh>
      <mesh position={[0.1, 0.73, 0]} material={white}>
        <capsuleGeometry args={[0.074, 0.3, 4, 12]} />
      </mesh>
      <mesh position={[0, 0.97, 0]} material={black} scale={[1.15, 0.62, 0.82]}>
        <sphereGeometry args={[0.145, 28, 18]} />
      </mesh>
      <mesh position={[0, 1.24, 0]} material={white} scale={[0.9, 1, 0.58]}>
        <capsuleGeometry args={[0.155, 0.26, 6, 16]} />
      </mesh>
      <mesh position={[0, 1.4, 0.015]} material={white} scale={[1.2, 0.86, 0.68]}>
        <sphereGeometry args={[0.125, 28, 18]} />
      </mesh>
      <mesh position={[0, 1.52, 0]} material={white}>
        <cylinderGeometry args={[0.04, 0.048, 0.08, 12]} />
      </mesh>
      <mesh position={[0, 1.68, 0]} material={white} scale={[1, 1.14, 0.98]}>
        <sphereGeometry args={[0.112, 32, 24]} />
      </mesh>
      <mesh position={[-0.25, 1.2, 0]} material={white} rotation={[0, 0, 0.16]}>
        <capsuleGeometry args={[0.042, 0.24, 4, 12]} />
      </mesh>
      <mesh position={[0.25, 1.2, 0]} material={white} rotation={[0, 0, -0.16]}>
        <capsuleGeometry args={[0.042, 0.24, 4, 12]} />
      </mesh>
      <mesh position={[-0.29, 0.92, 0.02]} material={white} rotation={[0.12, 0, 0.08]}>
        <capsuleGeometry args={[0.037, 0.22, 4, 12]} />
      </mesh>
      <mesh position={[0.29, 0.92, 0.02]} material={white} rotation={[0.12, 0, -0.08]}>
        <capsuleGeometry args={[0.037, 0.22, 4, 12]} />
      </mesh>
      <mesh position={[-0.31, 0.76, 0.05]} material={white}>
        <sphereGeometry args={[0.036, 16, 12]} />
      </mesh>
      <mesh position={[0.31, 0.76, 0.05]} material={white}>
        <sphereGeometry args={[0.036, 16, 12]} />
      </mesh>
      <mesh position={[-0.11, 0.045, 0.04]} material={white} scale={[1, 0.5, 1.8]}>
        <sphereGeometry args={[0.048, 16, 12]} />
      </mesh>
      <mesh position={[0.11, 0.045, 0.04]} material={white} scale={[1, 0.5, 1.8]}>
        <sphereGeometry args={[0.048, 16, 12]} />
      </mesh>
    </group>
  );
}

function FittedGlb() {
  const gltf = useGLTF("/models/character.glb", false, true);
  const { actions } = useAnimations(gltf.animations, gltf.scene);
  const posture = useRef<{ bone: THREE.Bone; rest: THREE.Quaternion; meanPitch: number; straighten: number }[]>([]);

  useLayoutEffect(() => {
    const scene = gltf.scene;
    scene.scale.set(1, 1, 1);
    scene.position.set(0, 0, 0);
    scene.rotation.set(0, 0, 0);
    scene.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(scene);
    const size = box.getSize(new THREE.Vector3());
    const scale = 1.78 / Math.max(0.001, size.y);
    scene.scale.setScalar(scale);
    scene.position.y = -box.min.y * scale;
    scene.traverse((object) => {
      const mesh = object as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.castShadow = true;
      mesh.frustumCulled = false;
    });

    const clip = gltf.animations.find((item) => item.name === "Idle_3") ?? gltf.animations[0];
    posture.current = POSTURE_BONES.flatMap(({ name, straighten }) => {
      const bone = scene.getObjectByName(name) as THREE.Bone | undefined;
      if (!bone?.isBone) return [];
      const saved = restByBone.get(bone);
      const rest = saved ?? bone.quaternion.clone();
      if (!saved) restByBone.set(bone, rest);
      return [{ bone, rest, straighten, meanPitch: clip ? meanLocalPitch(clip, name, rest) : 0 }];
    });
  }, [gltf]);

  useFrame(() => {
    for (const item of posture.current) straightenBone(item.bone, item.rest, item.meanPitch, item.straighten);
  }, -10);

  useEffect(() => {
    const idle = actions.Idle_3 ?? actions.Idle ?? Object.values(actions).find((clip) => clip != null);
    if (!idle) return;
    idle.reset();
    idle.setLoop(THREE.LoopRepeat, Infinity);
    idle.clampWhenFinished = false;
    idle.fadeIn(0.3).play();
    return () => {
      idle.fadeOut(0.2);
    };
  }, [actions]);

  return <primitive object={gltf.scene} />;
}

class FigureBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(error, info.componentStack);
  }

  render() {
    if (this.state.failed) return <MannequinMesh />;
    return this.props.children;
  }
}

export function CharacterFigure({ children }: { children?: ReactNode }) {
  const [hasGlb, setHasGlb] = useState(false);

  useEffect(() => {
    let cancel = false;
    void fetch("/models/character.glb")
      .then((response) => {
        const type = response.headers.get("content-type") ?? "";
        if (!cancel) setHasGlb(response.ok && !type.includes("text/html"));
      })
      .catch(() => {
        if (!cancel) setHasGlb(false);
      });
    return () => {
      cancel = true;
    };
  }, []);

  return (
    <group>
      {hasGlb ? (
        <FigureBoundary>
          <Suspense fallback={<MannequinMesh />}>
            <FittedGlb />
          </Suspense>
        </FigureBoundary>
      ) : (
        <MannequinMesh />
      )}
      {children}
    </group>
  );
}
