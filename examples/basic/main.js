import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { processGeometryEdges } from "three-bluzzing-edges";

const BENCHMARK_RUNS = 5;
const TORUS_SEGMENTS = 128;
const TORUS_TUBE_SEGMENTS = 64;

const geometry = new THREE.TorusKnotGeometry(
  2,
  0.6,
  TORUS_SEGMENTS,
  TORUS_TUBE_SEGMENTS,
);
const triCount = geometry.index
  ? geometry.index.count / 3
  : geometry.attributes.position.count / 3;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a1a2e);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / (window.innerHeight - 128),
  0.1,
  100,
);
camera.position.set(5, 3, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(
  window.innerWidth,
  window.innerHeight - 128,
);

const viewport = document.getElementById("viewport");
viewport.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.target.set(0, 0, 0);

const ambientLight = new THREE.AmbientLight(0x404060);
scene.add(ambientLight);
const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(5, 10, 7);
scene.add(dirLight);

let currentTab = "native";
let currentLineSegments = null;

const meshMaterial = new THREE.MeshStandardMaterial({
  color: 0x4488ff,
  flatShading: true,
  roughness: 0.5,
  metalness: 0.1,
});
const mesh = new THREE.Mesh(geometry, meshMaterial);
scene.add(mesh);

function formatTime(ms) {
  if (ms < 1) return `${(ms * 1000).toFixed(0)} μs`;
  if (ms < 10) return `${ms.toFixed(2)} ms`;
  if (ms < 100) return `${ms.toFixed(1)} ms`;
  return `${ms.toFixed(0)} ms`;
}

function formatNumber(n) {
  return n.toLocaleString();
}

async function runBenchmark(method) {
  let totalTime = 0;
  let lastResult = null;

  for (let i = 0; i < BENCHMARK_RUNS; i++) {
    const start = performance.now();

    if (method === "native") {
      const edges = new THREE.EdgesGeometry(geometry, 1);
      const mat = new THREE.LineBasicMaterial({ color: 0xe94560 });
      lastResult = new THREE.LineSegments(edges, mat);
    } else {
      const results = await processGeometryEdges(
        [{ uuid: "bench", geometry }],
        { thresholdAngle: 1 },
      );
      lastResult = results.get("bench").lineSegments;
    }

    totalTime += performance.now() - start;
  }

  const avgTime = totalTime / BENCHMARK_RUNS;
  const vertCount = lastResult.geometry.attributes.position.count;

  return { avgTime, vertCount, lineSegments: lastResult };
}

function updateBenchmarkUI(method, avgTime, vertCount) {
  document.getElementById("method-name").textContent =
    method === "native" ? "Native" : "Library (Worker)";
  document.getElementById("computation-time").textContent = formatTime(avgTime);
  document.getElementById("vertex-count").textContent = formatNumber(vertCount);
  document.getElementById("tri-count").textContent = formatNumber(triCount);
}

async function switchTab(tab) {
  if (tab === currentTab) return;
  currentTab = tab;

  document.querySelectorAll(".tab").forEach((btn) => btn.classList.remove("active"));
  document.querySelector(`.tab[data-tab="${tab}"]`).classList.add("active");

  if (currentLineSegments) {
    scene.remove(currentLineSegments);
    currentLineSegments.geometry.dispose();
    currentLineSegments.material.dispose();
    currentLineSegments = null;
  }

  document.getElementById("computation-time").textContent = "⏳";

  const { avgTime, vertCount, lineSegments } = await runBenchmark(tab);

  currentLineSegments = lineSegments;
  scene.add(currentLineSegments);
  updateBenchmarkUI(tab, avgTime, vertCount);
}

document.querySelectorAll(".tab").forEach((btn) => {
  btn.addEventListener("click", () => switchTab(btn.dataset.tab));
});

switchTab("native");

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

animate();

window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight - 128;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
});
