import * as THREE from "three";
import type { GlobePoint } from "../data/types.ts";

export const GLOBE_RADIUS = 1.28;
export const CHARACTER_X = 11;
export const LIBRARY_X = -11;
/** Yaw that turns the eastern hemisphere toward the camera. */
export const EUROPE_YAW = 4.45;

export const GLOBE_LIFT = 1.42;

export const ROOM_POSE = {
  globe: {
    position: [0, 1.72, 5.65] as [number, number, number],
    target: [0, GLOBE_LIFT, 0] as [number, number, number],
  },
  character: {
    position: [CHARACTER_X, 1.46, 5.15] as [number, number, number],
    target: [CHARACTER_X, 1.24, 0] as [number, number, number],
  },
  library: {
    position: [LIBRARY_X - 0.35, 1.9, 6.15] as [number, number, number],
    target: [LIBRARY_X + 0.15, 1.05, -1.15] as [number, number, number],
  },
};

export function latLonToVec3(lat: number, lon: number, radius: number): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  const sinPhi = Math.sin(phi);
  return [
    -radius * sinPhi * Math.cos(theta),
    radius * Math.cos(phi),
    radius * sinPhi * Math.sin(theta),
  ];
}

export function vec3ToLatLon(x: number, y: number, z: number): [number, number] {
  const radius = Math.hypot(x, y, z) || 1;
  const lat = (Math.asin(Math.min(1, Math.max(-1, y / radius))) * 180) / Math.PI;
  let theta = Math.atan2(z, -x);
  let lon = (theta * 180) / Math.PI - 180;
  if (lon < -180) lon += 360;
  if (lon > 180) lon -= 360;
  return [lat, lon];
}

export interface PlacedPoint {
  point: GlobePoint;
  position: [number, number, number];
}

/** Fan out markers that would otherwise sit on the same city. */
export function placeMarkers(points: GlobePoint[], radius: number): PlacedPoint[] {
  const placed: THREE.Vector3[] = [];
  return points.map((point) => {
    let lat = point.lat;
    let lon = point.lon;
    let vector = new THREE.Vector3(...latLonToVec3(lat, lon, radius));
    let guard = 0;
    while (placed.some((other) => other.distanceTo(vector) < 0.16) && guard < 6) {
      lon += 4.8;
      lat += guard % 2 === 0 ? 1.6 : -1.2;
      vector = new THREE.Vector3(...latLonToVec3(lat, lon, radius));
      guard += 1;
    }
    placed.push(vector);
    return { point, position: [vector.x, vector.y, vector.z] };
  });
}
