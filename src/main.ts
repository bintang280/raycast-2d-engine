import './style.css';
import { vec2 } from './engine/vec2';
import {
  computeVisibilityPolygon,
  createBoxSegments,
  type Segment,
} from './engine/raycast';
import { CanvasRenderer, type LightSource } from './render/canvas';
import { RenderLoop } from './render/loop';

const ACCENT_PALETTE = ['#f43f5e', '#a855f7', '#10b981', '#f59e0b', '#38bdf8'];

const buildDefaultScene = (w: number, h: number): Segment[] => {
  const segments: Segment[] = [
    // Batas luar viewport agar setiap sinar memiliki titik henti tertutup
    ...createBoxSegments(0, 0, w, h),
    // Rintangan arsitektural utama
    ...createBoxSegments(w * 0.28, h * 0.2, 110, 110),
    ...createBoxSegments(w * 0.62, h * 0.22, 140, 75),
    ...createBoxSegments(w * 0.45, h * 0.56, 95, 140),
    ...createBoxSegments(w * 0.72, h * 0.62, 120, 120),
    // Dinding diagonal untuk menguji refleksi sudut non-ortogonal
    { a: vec2(w * 0.24, h * 0.65), b: vec2(w * 0.36, h * 0.78) },
    { a: vec2(w * 0.52, h * 0.34), b: vec2(w * 0.6, h * 0.43) },
  ];
  return segments;
};

const buildRandomScene = (w: number, h: number): Segment[] => {
  const segments: Segment[] = [...createBoxSegments(0, 0, w, h)];
  const boxCount = 7;

  for (let i = 0; i < boxCount; i++) {
    const bw = 60 + Math.random() * 90;
    const bh = 60 + Math.random() * 90;
    const bx = 310 + Math.random() * Math.max(120, w - 360 - bw);
    const by = 40 + Math.random() * Math.max(120, h - 80 - bh);
    segments.push(...createBoxSegments(bx, by, bw, bh));
  }

  for (let i = 0; i < 3; i++) {
    const x1 = 310 + Math.random() * Math.max(120, w - 420);
    const y1 = 60 + Math.random() * Math.max(120, h - 180);
    segments.push({
      a: vec2(x1, y1),
      b: vec2(x1 + (Math.random() - 0.5) * 160, y1 + (Math.random() - 0.5) * 160),
    });
  }

  return segments;
};

const canvas = document.querySelector<HTMLCanvasElement>('#scene');
if (!canvas) throw new Error('Elemen #scene tidak ditemukan.');

const renderer = new CanvasRenderer(canvas);
let { width, height } = renderer.getSize();
let segments: Segment[] = buildDefaultScene(width, height);

const cursorLight: LightSource = {
  id: 'cursor',
  position: vec2(width * 0.48, height * 0.45),
  radius: 420,
  color: '#38bdf8',
  intensity: 1,
};

const pinnedLights: LightSource[] = [
  {
    id: 'ambient-1',
    position: vec2(width * 0.68, height * 0.42),
    radius: 360,
    color: '#f43f5e',
    intensity: 0.85,
  },
];

// Referensi elemen UI & telemetri
const statFps = document.querySelector<HTMLElement>('#stat-fps')!;
const statCompute = document.querySelector<HTMLElement>('#stat-compute')!;
const statRays = document.querySelector<HTMLElement>('#stat-rays')!;
const statSegments = document.querySelector<HTMLElement>('#stat-segments')!;
const toggleDebug = document.querySelector<HTMLInputElement>('#toggle-debug')!;
const toggleGrid = document.querySelector<HTMLInputElement>('#toggle-grid')!;
const inputRadius = document.querySelector<HTMLInputElement>('#input-radius')!;
const valRadius = document.querySelector<HTMLElement>('#val-radius')!;
const inputColor = document.querySelector<HTMLInputElement>('#input-color')!;
const btnAddLight = document.querySelector<HTMLButtonElement>('#btn-add-light')!;
const btnClearLights = document.querySelector<HTMLButtonElement>('#btn-clear-lights')!;
const btnRandomize = document.querySelector<HTMLButtonElement>('#btn-randomize')!;

const addPinnedLight = (x: number, y: number): void => {
  const color = ACCENT_PALETTE[pinnedLights.length % ACCENT_PALETTE.length];
  pinnedLights.push({
    id: `pin-${Date.now()}-${Math.random()}`,
    position: vec2(x, y),
    radius: cursorLight.radius * 0.9,
    color,
    intensity: 0.9,
  });
};

// Event listeners interaktif
canvas.addEventListener('pointermove', (e: PointerEvent) => {
  cursorLight.position = vec2(e.clientX, e.clientY);
});

canvas.addEventListener('click', (e: MouseEvent) => {
  addPinnedLight(e.clientX, e.clientY);
});

inputRadius.addEventListener('input', () => {
  const r = Number(inputRadius.value);
  cursorLight.radius = r;
  valRadius.textContent = `${r} px`;
});

inputColor.addEventListener('input', () => {
  cursorLight.color = inputColor.value;
});

btnAddLight.addEventListener('click', () => {
  addPinnedLight(cursorLight.position.x, cursorLight.position.y);
});

btnClearLights.addEventListener('click', () => {
  pinnedLights.length = 0;
});

btnRandomize.addEventListener('click', () => {
  segments = buildRandomScene(width, height);
});

window.addEventListener('resize', () => {
  renderer.resize();
  const size = renderer.getSize();
  width = size.width;
  height = size.height;
  segments = buildDefaultScene(width, height);
});

let lastHudUpdate = 0;

const loop = new RenderLoop(({ fps, elapsedTime }) => {
  const showDebugRays = toggleDebug.checked;
  const showGrid = toggleGrid.checked;

  renderer.clear(showGrid);

  const allLights = [...pinnedLights, cursorLight];
  let totalRays = 0;
  let totalComputeMs = 0;

  for (let i = 0; i < allLights.length; i++) {
    const light = allLights[i];
    const vis = computeVisibilityPolygon(light.position, segments, light.radius * 2);
    totalRays += vis.rayCount;
    totalComputeMs += vis.computeTimeMs;
    renderer.renderLight(light, vis, { showDebugRays, showGrid });
  }

  renderer.renderSegments(segments, showDebugRays);

  // Perbarui angka telemetri setiap 120ms agar mudah dibaca
  if (elapsedTime - lastHudUpdate >= 0.12) {
    lastHudUpdate = elapsedTime;
    statFps.textContent = String(fps);
    statCompute.textContent = `${totalComputeMs.toFixed(2)} ms`;
    statRays.textContent = String(totalRays);
    statSegments.textContent = String(segments.length);
  }
});

loop.start();
