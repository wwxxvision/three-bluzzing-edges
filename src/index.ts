export { SharedMemory, sharedMemory } from "./lib/memory.ts";
export { Thread } from "./lib/thread.ts";
export type { GeometryChunk } from "./lib/geometry-chunk.ts";
export {
  calculateGeometryBufferSize,
  writeGeometryChunk,
} from "./lib/geometry-chunk.ts";
export { EdgesGeometryOverride } from "./lib/edge-detection.ts";
export type {
  EdgeData,
  ProcessEdgesOptions,
  EdgeWorkerInput,
  EdgeWorkerOutput,
} from "./lib/types.ts";
export type {
  GeometryInput,
  EdgeGeometryResult,
} from "./lib/edge-processor.ts";
export { processGeometryEdges } from "./lib/edge-processor.ts";
export { computeEdges } from "./lib/edge-algorithm.ts";
export type { EdgeAlgorithmResult } from "./lib/edge-algorithm.ts";
