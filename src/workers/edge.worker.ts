import { computeEdges } from "../lib/edge-algorithm.ts";
import type { EdgeWorkerInput, EdgeWorkerOutput } from "../lib/types.ts";

self.onmessage = (ev: MessageEvent<EdgeWorkerInput[]>) => {
  const receivedData = ev.data;
  const sendData: EdgeWorkerOutput[] = [];

  for (const item of receivedData) {
    const { uuid, positionBuffer, indexBuffer, thresholdAngle } = item;

    const positions = new Float32Array(positionBuffer);
    const index = indexBuffer ? new Uint32Array(indexBuffer) : null;

    const result = computeEdges(positions, index, thresholdAngle);

    sendData.push({
      uuid,
      edgePositions: result.edgePositions,
      edgeData: result.edgeData,
    });
  }

  postMessage(sendData);
};
