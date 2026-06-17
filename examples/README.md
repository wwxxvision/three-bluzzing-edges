# Examples

## Basic Benchmark Demo

[`basic/`](./basic/) — A side-by-side performance comparison between Three.js native `EdgesGeometry` and the library's worker-based `processGeometryEdges`.

Opens a 3D scene with a TorusKnot geometry (~130K triangles). Two tabs let you switch between the methods and see real-time benchmarks:

- **Native** — Three.js `EdgesGeometry` (main thread, single-core)
- **Library (Worker)** — `processGeometryEdges` (multi-threaded via web workers)

Benchmark metrics: computation time (ms, averaged over 5 runs), edge vertex count, mesh triangle count.

### How to run

```bash
# From the project root
pnpm build
pnpm exec vite --config examples/basic/vite.config.js
```

Then open `http://localhost:5173` in your browser.
