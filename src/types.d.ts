declare module "world-atlas/land-110m.json" {
  const data: {
    type: "Topology";
    objects: {
      land: {
        type: "GeometryCollection";
        geometries: unknown[];
      };
    };
    arcs: number[][][] | number[][];
    bbox?: number[];
    transform?: {
      scale: [number, number];
      translate: [number, number];
    };
  };
  export default data;
}
