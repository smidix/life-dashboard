import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import type { RoomId } from "../data/types.ts";
import { useLife } from "../state/store.ts";
import { ROOM_POSE } from "./geo.ts";

const ZOOM_MIN = 0.58;
const ZOOM_MAX = 1.65;

function ease(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

function poseFor(room: RoomId, aspect: number): { position: THREE.Vector3; target: THREE.Vector3 } {
  const base = ROOM_POSE[room];
  const extra = Math.max(0, (1.45 - aspect) * 3.4);
  return {
    position: new THREE.Vector3(base.position[0], base.position[1], base.position[2] + extra),
    target: new THREE.Vector3(base.target[0], base.target[1], base.target[2]),
  };
}

export function CameraRig() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const room = useLife((state) => state.room);
  const setTraveling = useLife((state) => state.setTraveling);
  const look = useRef(new THREE.Vector3());
  const fromPos = useRef(new THREE.Vector3());
  const toPos = useRef(new THREE.Vector3());
  const fromLook = useRef(new THREE.Vector3());
  const toLook = useRef(new THREE.Vector3());
  const side = useRef(new THREE.Vector3());
  const bow = useRef(new THREE.Vector3());
  const progress = useRef(1);
  const started = useRef(0);
  const roomRef = useRef(room);
  const zoom = useRef(1);
  const zoomTarget = useRef(1);
  const zoomOffset = useRef(new THREE.Vector3());
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    const aspect = size.width / Math.max(1, size.height);
    const next = poseFor(room, aspect);
    const changed = roomRef.current !== room;
    roomRef.current = room;
    toPos.current.copy(next.position);
    toLook.current.copy(next.target);
    if (!changed) {
      if (progress.current >= 1) {
        camera.position.copy(next.position);
        look.current.copy(next.target);
        camera.lookAt(look.current);
        setTraveling(false);
      }
      return;
    }
    fromPos.current.copy(camera.position);
    fromLook.current.copy(look.current);
    progress.current = 0;
    started.current = performance.now();
    setTraveling(true);
  }, [camera, room, setTraveling, size.height, size.width]);

  useEffect(() => {
    const element = gl.domElement;
    const onWheel = (event: WheelEvent) => {
      const state = useLife.getState();
      if (state.room !== "globe" || state.traveling) return;
      event.preventDefault();
      zoomTarget.current = THREE.MathUtils.clamp(
        zoomTarget.current * Math.exp(event.deltaY * 0.00135),
        ZOOM_MIN,
        ZOOM_MAX,
      );
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [gl]);

  useFrame((_, delta) => {
    if (progress.current >= 1) {
      if (room !== "globe") {
        zoom.current = 1;
        zoomTarget.current = 1;
        return;
      }
      zoom.current = THREE.MathUtils.damp(zoom.current, zoomTarget.current, 5.5, Math.min(0.05, delta));
      const pose = poseFor("globe", size.width / Math.max(1, size.height));
      zoomOffset.current.subVectors(pose.position, pose.target).multiplyScalar(zoom.current);
      camera.position.copy(pose.target).add(zoomOffset.current);
      look.current.copy(pose.target);
      camera.lookAt(look.current);
      return;
    }
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = reduce ? 0.01 : 2.2;
    progress.current = Math.min(1, (performance.now() - started.current) / 1000 / duration);
    const t = ease(progress.current);
    camera.position.lerpVectors(fromPos.current, toPos.current, t);
    side.current.subVectors(toPos.current, fromPos.current);
    side.current.y = 0;
    if (side.current.lengthSq() > 0.001) {
      bow.current.set(-side.current.z, 0, side.current.x).normalize();
      const lift = Math.sin(Math.PI * t);
      camera.position.addScaledVector(bow.current, lift * 1.55);
      camera.position.y += lift * 0.58;
    }
    look.current.lerpVectors(fromLook.current, toLook.current, t);
    camera.lookAt(look.current);
    if (progress.current >= 1) {
      camera.position.copy(toPos.current);
      look.current.copy(toLook.current);
      camera.lookAt(look.current);
      setTraveling(false);
    }
  });

  return null;
}
