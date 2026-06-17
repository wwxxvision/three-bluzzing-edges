import type { EdgeData } from "./types.ts";

const DEG2RAD = Math.PI / 180;

function getNormal(
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  cx: number, cy: number, cz: number,
): [number, number, number] {
  const ex = bx - ax, ey = by - ay, ez = bz - az;
  const fx = cx - ax, fy = cy - ay, fz = cz - az;

  const nx = ey * fz - ez * fy;
  const ny = ez * fx - ex * fz;
  const nz = ex * fy - ey * fx;

  const len = Math.sqrt(nx * nx + ny * ny + nz * nz);

  return len === 0
    ? [0, 0, 0]
    : [nx / len, ny / len, nz / len];
}

function dot(a: [number, number, number], b: [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

export type EdgeAlgorithmResult = {
  edgePositions: Float32Array
  edgeData: EdgeData[]
}

export function computeEdges(
  positions: Float32Array,
  index: Uint32Array | null,
  thresholdAngle = 1,
): EdgeAlgorithmResult {
  const precisionPoints = 4;
  const precision = Math.pow(10, precisionPoints);
  const thresholdDot = Math.cos(DEG2RAD * thresholdAngle);

  const indexCount = index ? index.length : positions.length / 3;

  const idx = [0, 0, 0];

  const edgeMap = new Map<
    string,
    {
      index0: number
      index1: number
      nx: number; ny: number; nz: number
      faces: number[]
    }
  >();

  const verts: number[] = [];
  const edgeDataResult: EdgeData[] = [];

  function getVertex(i: number): [number, number, number] {
    const off = i * 3;
    return [positions[off], positions[off + 1], positions[off + 2]];
  }

  for (let i = 0; i < indexCount; i += 3) {
    if (index) {
      idx[0] = index[i];
      idx[1] = index[i + 1];
      idx[2] = index[i + 2];
    } else {
      idx[0] = i;
      idx[1] = i + 1;
      idx[2] = i + 2;
    }

    const [ax, ay, az] = getVertex(idx[0]);
    const [bx, by, bz] = getVertex(idx[1]);
    const [cx, cy, cz] = getVertex(idx[2]);

    const triNormal = getNormal(ax, ay, az, bx, by, bz, cx, cy, cz);

    const hash = (val: number) => Math.round(val * precision);

    const ha = `${hash(ax)},${hash(ay)},${hash(az)}`;
    const hb = `${hash(bx)},${hash(by)},${hash(bz)}`;
    const hc = `${hash(cx)},${hash(cy)},${hash(cz)}`;

    if (ha === hb || hb === hc || hc === ha) {
      continue;
    }

    const hashes = [ha, hb, hc];
    const vertKeys: [number, number, number][] = [
      [idx[0], idx[1], idx[2]],
      [idx[1], idx[2], idx[0]],
      [idx[2], idx[0], idx[1]],
    ];

    const vertPos: [number, number, number][] = [
      [ax, ay, az], [bx, by, bz], [cx, cy, cz],
    ];

    for (let j = 0; j < 3; j++) {
      const jNext = (j + 1) % 3;
      const vecHash0 = hashes[j];
      const vecHash1 = hashes[jNext];
      const [v0x, v0y, v0z] = vertPos[j];
      const [v1x, v1y, v1z] = vertPos[jNext];

      const fwd = `${vecHash0}_${vecHash1}`;
      const rev = `${vecHash1}_${vecHash0}`;

      if (edgeMap.has(rev)) {
        const edge = edgeMap.get(rev)!;

        if (dot([triNormal[0], triNormal[1], triNormal[2]], [edge.nx, edge.ny, edge.nz]) <= thresholdDot) {
          verts.push(v0x, v0y, v0z, v1x, v1y, v1z);
          edge.faces.push(i / 3);
        } else {
          edgeMap.delete(rev);
        }
      } else if (!edgeMap.has(fwd)) {
        edgeMap.set(fwd, {
          index0: vertKeys[j][0],
          index1: vertKeys[j][1],
          nx: triNormal[0],
          ny: triNormal[1],
          nz: triNormal[2],
          faces: [i / 3],
        });
      } else {
        edgeMap.get(fwd)!.faces.push(i / 3);
      }
    }
  }

  for (const edge of edgeMap.values()) {
    const [v0x, v0y, v0z] = getVertex(edge.index0);
    const [v1x, v1y, v1z] = getVertex(edge.index1);

    verts.push(v0x, v0y, v0z, v1x, v1y, v1z);

    edgeDataResult.push({
      vertices: [edge.index0, edge.index1],
      triangles: [...edge.faces],
    });
  }

  return {
    edgePositions: new Float32Array(verts),
    edgeData: edgeDataResult,
  };
}
