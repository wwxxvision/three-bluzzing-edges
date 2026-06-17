import { BufferGeometry } from "three";

export interface GeometryChunk {
  uuid: string;
  byteOffset: number;
  byteLength: number;
  vertexCount: number;
  hasNormals: boolean;
  hasIndex: boolean;
}

export function calculateGeometryBufferSize(
  geometry: BufferGeometry,
  growFactor = 1,
) {
  const positionAttr = geometry.getAttribute("position");
  if (!positionAttr) return 0;

  const posBytes = positionAttr.array.byteLength * growFactor;

  const normalAttr = geometry.getAttribute("normal");
  const normBytes = normalAttr ? normalAttr.array.byteLength * growFactor : 0;

  const indexAttr = geometry.getIndex();
  const indexBytes = indexAttr ? indexAttr.array.byteLength * growFactor : 0;

  return posBytes + normBytes + indexBytes;
}

export function writeGeometryChunk(
  geometry: BufferGeometry,
  buffer: SharedArrayBuffer | ArrayBuffer,
  byteOffset: number,
  uuid: string,
): GeometryChunk | null {
  const positionAttr = geometry.getAttribute("position");

  if (!positionAttr) {
    console.warn("No position attribute on geometry");

    return null;
  }

  const posArray = positionAttr.array as Float32Array;
  const posView = new Float32Array(buffer, byteOffset, posArray.length);
  posView.set(posArray);
  let offset = byteOffset + posArray.byteLength;

  let hasNormals = false;
  const normalAttr = geometry.getAttribute("normal");
  if (normalAttr) {
    hasNormals = true;
    const normArray = normalAttr.array as Float32Array;
    const normView = new Float32Array(buffer, offset, normArray.length);
    normView.set(normArray);
    offset += normArray.byteLength;
  }

  let hasIndex = false;
  const indexAttr = geometry.getIndex();
  if (indexAttr) {
    hasIndex = true;
    const idxArray = indexAttr.array as Uint32Array;
    const idxView = new Uint32Array(buffer, offset, idxArray.length);
    idxView.set(idxArray);
    offset += idxArray.byteLength;
  }

  return {
    uuid,
    byteOffset,
    byteLength: offset - byteOffset,
    vertexCount: positionAttr.count,
    hasNormals,
    hasIndex,
  };
}
