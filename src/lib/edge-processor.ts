import {
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
} from "three";
import type {
  EdgeData,
  EdgeWorkerInput,
  EdgeWorkerOutput,
  ProcessEdgesOptions,
} from "./types.ts";
import { sharedMemory } from "./memory.ts";
import { Thread } from "./thread.ts";

const WORKER_NAME_PREFIX = "edge-processor";
const DEFAULT_CPU_CORE_FRACTION = 0.75;
const DEFAULT_THRESHOLD_ANGLE = 1;
const WORKER_FILENAME = "edge-worker.js";

export interface GeometryInput {
  uuid: string
  geometry: BufferGeometry
  matrix?: Matrix4
}

export interface EdgeGeometryResult {
  lineSegments: LineSegments
  edgeData: EdgeData[]
}

function convertIndexBuffer(array: ArrayBufferView): ArrayBuffer {
  if (array instanceof Uint16Array) {
    return new Uint32Array(array).buffer as ArrayBuffer;
  }

  return (array as Uint32Array).buffer as ArrayBuffer;
}

function resolveWorkerUrl(): string {
  return new URL(WORKER_FILENAME, import.meta.url).href;
}

function createEdgeWorker(name: string, workerUrl?: string): Worker {
  const url = workerUrl ?? resolveWorkerUrl();

  return new Worker(url, { name, type: "module" });
}

export async function processGeometryEdges(
  geometries: GeometryInput[],
  options?: ProcessEdgesOptions,
): Promise<Map<string, EdgeGeometryResult>> {
  const cpuCoreFraction =
    options?.cpuCoreFraction ?? DEFAULT_CPU_CORE_FRACTION;
  const thresholdAngle =
    options?.thresholdAngle ?? DEFAULT_THRESHOLD_ANGLE;
  const workerUrl = options?.workerUrl;
  const threadCount = Math.max(
    1,
    Math.floor(
      (navigator.hardwareConcurrency || 4) * cpuCoreFraction,
    ),
  );

  const indexBuffers = new Map<
    string,
    SharedArrayBuffer | ArrayBuffer | null
  >();

  for (const { geometry, uuid } of geometries) {
    const posAttr = geometry.getAttribute("position");

    if (!posAttr) continue;

    const buffer = sharedMemory.allocate(
      posAttr.array.byteLength,
      uuid,
    );

    const view = new Float32Array(buffer);

    view.set(posAttr.array as Float32Array);

    const indexAttr = geometry.getIndex();

    indexBuffers.set(
      uuid,
      indexAttr ? convertIndexBuffer(indexAttr.array) : null,
    );
  }

  const entries = Array.from(sharedMemory.buffers.entries()).filter(
    ([uuid]) => geometries.some((g) => g.uuid === uuid),
  );

  const chunkSize = Math.max(1, Math.ceil(entries.length / threadCount));

  const threads: Thread<EdgeWorkerInput[], EdgeWorkerOutput[]>[] = [];

  for (let i = 0; i < threadCount; i++) {
    const start = i * chunkSize;
    const chunk = entries.slice(start, start + chunkSize);

    if (chunk.length === 0) continue;

    const worker = createEdgeWorker(
      `${WORKER_NAME_PREFIX}-${i + 1}`,
      workerUrl,
    );

    const thread = new Thread<
      EdgeWorkerInput[],
      EdgeWorkerOutput[]
    >(worker);

    threads.push(thread);

    const forkData: EdgeWorkerInput[] = chunk.map(
      ([uuid, { buffer }]) => ({
        uuid,
        positionBuffer: buffer,
        indexBuffer: indexBuffers.get(uuid) ?? null,
        thresholdAngle,
      }),
    );

    thread.write(forkData);
  }

  const results = new Map<string, EdgeGeometryResult>();
  const lineMaterial = new LineBasicMaterial({
    color: new Color("black"),
    side: DoubleSide,
  });

  const threadResults = await Promise.all(
    threads.map((t) =>
      t.read().then((ev) => {
        t.terminate();

        return ev.data;
      }),
    ),
  );

  for (const outputs of threadResults) {
    for (const output of outputs) {
      if (output.edgePositions.length === 0) continue;

      const edgeGeom = new BufferGeometry();

      edgeGeom.setAttribute(
        "position",
        new BufferAttribute(output.edgePositions, 3),
      );

      const lineSegments = new LineSegments(edgeGeom, lineMaterial);
      lineSegments.name = `Edge_Lines_${output.uuid}`;

      const geo = geometries.find((g) => g.uuid === output.uuid);

      if (geo?.matrix) {
        lineSegments.applyMatrix4(geo.matrix);
      }

      results.set(output.uuid, {
        lineSegments,
        edgeData: output.edgeData,
      });
    }
  }

  return results;
}
