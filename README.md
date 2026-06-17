# three-bluzzing-edges

[![npm](https://img.shields.io/npm/v/three-bluzzing-edges)](https://www.npmjs.com/package/three-bluzzing-edges)
[![License](https://img.shields.io/npm/l/three-bluzzing-edges)](LICENSE)

**Blazing-fast edge geometry processing with shared memory and web workers for Three.js.**

Computing edges on large `BufferGeometry` objects with Three.js's built-in `EdgesGeometry` is single-threaded and blocks the main thread — a bottleneck for scenes with many detailed meshes.

`three-bluzzing-edges` solves this by offloading edge detection to web workers and sharing geometry data between threads via `SharedArrayBuffer`. The result: true parallel computation that keeps your render loop smooth, with an automatic fallback to `ArrayBuffer` when shared memory isn't available.

Questions, ideas, or feedback? Contact **Rustam Batrshin** at [f256f128f64f32@gmail.com](mailto:f256f128f64f32@gmail.com).

## Features

- **Multi-threaded edge processing** — distributes work across CPU cores using web workers
- **SharedArrayBuffer by default** — zero-copy data transfer between threads; falls back to `ArrayBuffer` automatically
- **Drop-in EdgesGeometryOverride** — works like Three.js `EdgesGeometry` on the main thread, no workers needed
- **processGeometryEdges** — one async call to process many geometries across all available cores
- **Pure edge algorithm** — `computeEdges` has zero Three.js dependency; works with raw `Float32Array` data anywhere
- **TypeScript first** — full type declarations, strict types, no `any`
- **Dual ESM / CJS** — works with both `import` and `require`
- **Worker built separately** — the worker bundle ships in `dist/`, no extra bundler config needed

## Installation

```bash
npm install three-bluzzing-edges
```

Peer dependency: [`three`](https://www.npmjs.com/package/three) `^0.176.0`.

## Quick Start

The simplest way to get edge geometry on a single mesh — runs on the main thread, no workers:

```ts
import { EdgesGeometryOverride } from "three-bluzzing-edges";
import { BoxGeometry } from "three";

const geometry = new BoxGeometry(1, 1, 1);
const edges = new EdgesGeometryOverride(geometry, 15);
// edges is a BufferGeometry — use it like EdgesGeometry:
const lineSegments = new THREE.LineSegments(
  edges,
  new THREE.LineBasicMaterial({ color: 0x000000 }),
);
```

## Worker Mode — Process Many Geometries

For scenes with multiple meshes, dispatch the work across all CPU cores:

```ts
import { processGeometryEdges } from "three-bluzzing-edges";
import { BoxGeometry, SphereGeometry } from "three";

const geometries = [
  { uuid: "box", geometry: new BoxGeometry(1, 1, 1) },
  { uuid: "sphere", geometry: new SphereGeometry(1, 32, 32) },
];

const results = await processGeometryEdges(geometries, {
  cpuCoreFraction: 0.75,   // use 75% of available cores
  thresholdAngle: 15,       // edges where face angle > 15°
});

for (const [uuid, result] of results) {
  scene.add(result.lineSegments);
}
```

## Manual Buffer Management

Fine-grained control over shared memory allocation:

```ts
import {
  sharedMemory,
  calculateGeometryBufferSize,
  writeGeometryChunk,
  computeEdges,
} from "three-bluzzing-edges";

const size = calculateGeometryBufferSize(myGeometry);
const buffer = sharedMemory.allocate(size, "unique-geo-id");

const chunk = writeGeometryChunk(myGeometry, buffer, 0, "unique-geo-id");
if (chunk) {
  // Reconstruct arrays from the shared buffer
  const positions = new Float32Array(buffer, 0, chunk.vertexCount * 3);
  const result = computeEdges(positions, null, 15);
}
```

## Low-Level Algorithm

The core edge detection has no dependency on Three.js — you can use it anywhere:

```ts
import { computeEdges } from "three-bluzzing-edges";

const positions = new Float32Array([/* ... x,y,z triplets ... */]);
const index = new Uint32Array([/* ... triangle indices ... */]);

const { edgePositions, edgeData } = computeEdges(positions, index, 15);
// edgePositions: Float32Array of line segment vertex pairs
// edgeData: metadata per edge (connected vertices & faces)
```

## How It Works

```
Geometries
    │
    ▼
writeGeometryChunk ──► SharedMemory buffer
    │
    ▼
EdgeProcessor distributes N geometries across M workers
    │                    │                    │
    ▼                    ▼                    ▼
Thread 1              Thread 2          Thread N (workers)
computeEdges          computeEdges      computeEdges
    │                    │                    │
    └────────────────────┼────────────────────┘
                         ▼
               LineSegments[] ← results.map()
```

1. Each geometry's position, normal, and index data is serialized into a shared buffer via `writeGeometryChunk`
2. `processGeometryEdges` determines thread count: `max(1, floor((hardwareConcurrency || 4) * cpuCoreFraction))`
3. Geometries are split into chunks and dispatched to workers via the `Thread` wrapper
4. Each worker runs `computeEdges` — it computes face normals from triangle vertices, compares normals of adjacent faces sharing an edge, and collects the edge pairs where the angle between normals exceeds the threshold
5. Edge vertex pairs are transferred back as `Float32Array` arrays
6. The orchestrator constructs `LineSegments` objects from the results

## API

| Export | Kind | Description |
|---|---|---|
| `processGeometryEdges` | function | Multi-threaded edge processing across workers |
| `EdgesGeometryOverride` | class | Main-thread edge geometry (like `EdgesGeometry`) |
| `SharedMemory` | class | Singleton `SharedArrayBuffer`/`ArrayBuffer` allocator |
| `sharedMemory` | instance | Pre-instantiated `SharedMemory` singleton |
| `Thread` | class | Typed wrapper around native `Worker` |
| `computeEdges` | function | Pure edge-detection algorithm (no Three.js dep) |
| `calculateGeometryBufferSize` | function | Calculate byte size for geometry serialization |
| `writeGeometryChunk` | function | Serialize geometry into a raw buffer |
| `GeometryChunk` | type | Geometry serialization descriptor |
| `EdgeData` | type | Edge metadata (vertex indices, face indices) |
| `ProcessEdgesOptions` | type | Options for worker-based processing |
| `EdgeWorkerInput` | type | Worker input message shape |
| `EdgeWorkerOutput` | type | Worker output message shape |
| `GeometryInput` | type | Input geometry descriptor for batch processing |
| `EdgeGeometryResult` | type | Processed edge result with `LineSegments` |

## Examples

[![Live Demo](https://img.shields.io/badge/demo-live-brightgreen)](https://wwxxvision.github.io/three-bluzzing-edges/)

Check out the [basic benchmark demo](examples/basic/) to see the performance difference between native `EdgesGeometry` and the library's worker-based processing in a live 3D scene.

```bash
pnpm build
pnpm examples
```

Opens at `http://localhost:5173` — switch between **Native** and **Library (Worker)** tabs to compare computation time and results.

More examples in the [`examples/`](examples/) directory.

## Scripts

| Command | Description |
|---|---|
| `pnpm build` | Build library (ESM + CJS) and worker bundle |
| `pnpm dev` | Watch-mode rebuild of the library |
| `pnpm examples` | Launch the benchmark demo |
| `pnpm test` | Run tests (vitest) |
| `pnpm lint` | ESLint check |
| `pnpm format` | Prettier auto-format source files |
| `pnpm format:check` | Check formatting without writing |

## Contributing

We welcome contributions. Here's how to get started.

### Setup

```bash
git clone https://github.com/wwxxvision/three-bluzzing-edges
cd three-bluzzing-edges
pnpm install
```

### Development

- `pnpm dev` — watch-mode rebuild as you edit
- `pnpm test` — run the test suite
- `pnpm lint` + `pnpm format` — keep the codebase clean

### Conventions

- **Named exports only** — no `export default`
- **Types over interfaces** — prefer `type` unless declaration merging is required
- **Explicit return types** on all exported functions and methods
- **JSDoc** on public exports only — no inline or implementation comments
- **No magic numbers** — extract literals to named constants (`PascalCase` or `UPPER_SNAKE`)
- **File names** — kebab-case: `geometry-chunk.ts`, `edge-algorithm.ts`
- **Class names** — `PascalCase`
- **Variables / properties** — `camelCase`
- **Single responsibility** — max ~100 lines per file, ~8 methods per class
- **Workers** — wrap all raw `Worker` instances in the `Thread` class
- **Memory** — funnel all buffer allocation through the `SharedMemory` singleton
- **Imports** — external first, then internal, separated by a blank line
- **Immutable patterns** preferred where reasonable

### Commit Messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add support for custom worker URLs
fix: handle degenerate triangles in computeEdges
refactor: extract buffer size calculation
chore: update dependencies
```

### Pull Requests

1. Fork the repository
2. Create a feature branch (`git checkout -b feat/my-feature`)
3. Commit with conventional commit messages
4. Run `pnpm lint` and `pnpm test` to verify
5. Open a pull request

### Worker Changes

If you modify the worker source at `src/workers/edge.worker.ts`, rebuild the worker bundle:

```bash
pnpm build
```

This runs both the library build and the separate worker Vite build.

## Release Process

This project uses [Conventional Commits](https://www.conventionalcommits.org/) and [standard-version](https://github.com/conventional-changelog/standard-version) for versioning and changelog generation.

### Creating a release

```bash
# Bump version, update CHANGELOG.md, create git tag
pnpm run release

# Or specify the bump explicitly:
pnpm run release:patch   # 0.1.0 → 0.1.1
pnpm run release:minor   # 0.1.0 → 0.2.0
pnpm run release:major   # 0.1.0 → 1.0.0
```

After running, `postrelease` pushes the commit and tags to GitHub automatically.

### How publishing works

1. A PR is merged into `main`
2. GitHub Actions runs the **Publish to npm** workflow
3. The workflow: installs → lints → builds → tests → publishes to npm
4. Publishing requires the `NPM_TOKEN` secret to be set in the GitHub repository

> **Note:** Run `pnpm run release` **before** merging to main. The workflow publishes whatever version is in `package.json`.

## License

MIT — see [LICENSE](LICENSE).
