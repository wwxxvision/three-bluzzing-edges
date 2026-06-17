export class Thread<InputData = unknown, OutputData = unknown> {
  private worker: Worker;

  constructor(worker: Worker) {
    this.worker = worker;
  }

  write(data: InputData, transfer?: Transferable[]) {
    if (transfer) {
      this.worker.postMessage(data, transfer);
    } else {
      this.worker.postMessage(data);
    }
  }

  read(): Promise<MessageEvent<OutputData>> {
    return new Promise((resolve) => {
      this.worker.onmessage = (ev) => resolve(ev);
    });
  }

  terminate() {
    this.worker.terminate();
  }
}
