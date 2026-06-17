# Changelog

All notable changes to this project will be documented in this file. See [standard-version](https://github.com/conventional-changelog/standard-version) for commit guidelines.

### 0.1.0 (2026-06-17)

### Features

- initial release — edge geometry processing with shared memory and web workers
- `EdgesGeometryOverride` — drop-in replacement for Three.js `EdgesGeometry`
- `processGeometryEdges` — multi-threaded edge processing across CPU cores
- `SharedMemory` — singleton with automatic `SharedArrayBuffer` / `ArrayBuffer` fallback
- `Thread` — typed wrapper around native `Worker`
- `computeEdges` — pure edge-detection algorithm with zero Three.js dependency
- `calculateGeometryBufferSize`, `writeGeometryChunk` — geometry serialization helpers
