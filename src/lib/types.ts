/**
 * Edge data for a single edge: vertex indices and associated triangle indices.
 */
export type EdgeData = {
  vertices: [number, number]
  triangles: number[]
}

/**
 * Options for processGeometryEdges.
 */
export type ProcessEdgesOptions = {
  cpuCoreFraction?: number
  thresholdAngle?: number
  workerUrl?: string
}

/**
 * Internal worker input: geometry buffer to process.
 */
export type EdgeWorkerInput = {
  uuid: string
  positionBuffer: SharedArrayBuffer | ArrayBuffer
  indexBuffer: SharedArrayBuffer | ArrayBuffer | null
  thresholdAngle?: number
}

/**
 * Internal worker output: computed edge data from a geometry.
 */
export type EdgeWorkerOutput = {
  uuid: string
  edgePositions: Float32Array
  edgeData: EdgeData[]
}
