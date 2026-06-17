export class SharedMemory {
  buffers = new Map<string, { buffer: SharedArrayBuffer | ArrayBuffer }>();

  allocate(bufferSize: number, meta: string) {
    const buffer = window.SharedArrayBuffer
      ? new SharedArrayBuffer(bufferSize)
      : new ArrayBuffer(bufferSize);

    if (!window.SharedArrayBuffer) {
      console.warn(
        "SharedArrayBuffer not supported. Falling back to ArrayBuffer.",
      );
    }

    this.buffers.set(meta, { buffer });
    return buffer;
  }

  get(meta: string) {
    return this.buffers.get(meta);
  }

  has(meta: string) {
    return this.buffers.has(meta);
  }

  delete(meta: string) {
    return this.buffers.delete(meta);
  }

  clear() {
    this.buffers.clear();
  }

  get size() {
    return this.buffers.size;
  }
}

export const sharedMemory = new SharedMemory();
