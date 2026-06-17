# AGENTS.md — Project Guide

## Project

**three-js-module** — A TypeScript library that accelerates heavy-compute edge geometry processing using shared memory and web workers, built on Three.js.

## Goal

Allow high-performance geometry chunking and transfer between threads via `SharedArrayBuffer`, with a fallback to `ArrayBuffer` when unsupported. Target use: real-time 3D scenes that push many vertex/normal/index buffers through worker threads.

## Code Design

| Rule | Convention |
|---|---|
| **Comments** | Only JSDoc (`/** ... */`) on exports — no inline or implementation comments |
| **Magic numbers** | Extract every literal to a named `const` (PascalCase or UPPER_SNAKE per scope) |
| **God objects** | Single-responsibility classes; max ~100 lines per file, max ~8 methods per class |
| **Files** | kebab-case — e.g. `geometry-chunk.ts`, `shared-memory.ts` |
| **Objects** | camelCase — e.g. `sharedMemory`, `geometryBuffer` |
| **Classes** | PascalCase — e.g. `SharedMemory`, `Thread`, `GeometryChunk` |
| **Commits** | Conventional Commits — `feat:`, `fix:`, `refactor:`, `chore:`, `docs:`, `perf:`, `test:` |

## Conventions

- **Types over interfaces** — prefer `type` unless declaration merging is needed
- **Explicit returns** — always annotate return types on exported functions/methods
- **No default exports** — use named exports only
- **Imports** — external first, then internal, separated by a blank line
- **State** — prefer immutable patterns; avoid class mutation where reasonable
- **Workers** — wrap in `Thread` class; never use raw `Worker` outside of it
- **Memory** — funnel all `SharedArrayBuffer`/`ArrayBuffer` allocation through `SharedMemory` singleton
