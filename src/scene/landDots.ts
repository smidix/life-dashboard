import { geoEquirectangular, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import landAtlas from "world-atlas/land-110m.json";
import { latLonToVec3, vec3ToLatLon } from "./geo.ts";

export interface LandDots {
  positions: Float32Array;
  colors: Float32Array;
}

let mask: { sample: (lon: number, lat: number) => boolean } | null = null;

function landMask(): { sample: (lon: number, lat: number) => boolean } {
  if (mask) return mask;
  const width = 1024;
  const height = 512;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) {
    return { sample: () => false };
  }
  const topology = landAtlas as unknown as Topology;
  const land = feature(topology, topology.objects.land as GeometryCollection);
  const projection = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2]);
  const path = geoPath(projection, context);
  context.fillStyle = "#fff";
  context.beginPath();
  path(land as GeoPermissibleObjects);
  context.fill();
  const pixels = context.getImageData(0, 0, width, height).data;
  mask = {
    sample(lon: number, lat: number) {
      const projected = projection([lon, lat]);
      if (!projected) return false;
      const x = Math.max(0, Math.min(width - 1, Math.floor(projected[0])));
      const y = Math.max(0, Math.min(height - 1, Math.floor(projected[1])));
      return pixels[(y * width + x) * 4] > 200;
    },
  };
  return mask;
}

export function buildLandDots(radius: number, count: number): LandDots {
  const isLand = landMask();
  const positions: number[] = [];
  const colors: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  const samples = count * 4;
  for (let index = 0; index < samples && positions.length / 3 < count; index += 1) {
    const y = 1 - (index / (samples - 1)) * 2;
    const ring = Math.sqrt(Math.max(0, 1 - y * y));
    const theta = golden * index;
    const x = Math.cos(theta) * ring;
    const z = Math.sin(theta) * ring;
    const [lat, lon] = vec3ToLatLon(x, y, z);
    if (!isLand.sample(lon, lat)) continue;
    const [px, py, pz] = latLonToVec3(lat, lon, radius);
    positions.push(px, py, pz);
    const shade = 0.62 + Math.random() * 0.38;
    colors.push(shade, shade, shade);
  }
  return {
    positions: new Float32Array(positions),
    colors: new Float32Array(colors),
  };
}
