import {
  BufferAttribute,
  BufferGeometry,
} from "three";
import { computeEdges } from "./edge-algorithm.ts";
import type { EdgeData } from "./types.ts";

export class EdgesGeometryOverride extends BufferGeometry {
  public parameters: {
    geometry: BufferGeometry | null
    thresholdAngle: number
  }

  public edgeData: EdgeData[] = []

  constructor(
    geometry: BufferGeometry | null = null,
    thresholdAngle = 1,
  ) {
    super();

    (this as Record<string, unknown>).type = "EdgesGeometry";
    this.parameters = {
      geometry,
      thresholdAngle,
    };

    if (geometry === null) return;

    const positionAttr = geometry.getAttribute("position");

    if (!positionAttr) return;

    const positions = positionAttr.array as Float32Array;
    const indexAttr = geometry.getIndex();
    const index = indexAttr ? (indexAttr.array as Uint32Array) : null;

    const result = computeEdges(positions, index, thresholdAngle);

    const buffer = geometry.attributes.position.array.buffer;
    const floatView = new Float32Array(buffer);
    floatView.set(result.edgePositions);

    this.setAttribute(
      "position",
      new BufferAttribute(floatView, 3),
    );

    this.edgeData = result.edgeData;
  }

  get edgeMap() {
    return this.edgeData;
  }
}
