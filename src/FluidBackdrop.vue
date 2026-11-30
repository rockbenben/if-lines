<script setup lang="ts">
import { onMounted, onUnmounted, ref, watch } from 'vue';
import gsap from 'gsap/gsap-core';
import type { SceneAtmosphere } from './sceneVisuals.ts';

const props = withDefaults(defineProps<{
  atmosphere: SceneAtmosphere;
  surgeKey: number;
  subtle?: boolean;
  active?: boolean;
}>(), {
  active: true,
});

const canvasRef = ref<HTMLCanvasElement>();

interface RGB {
  r: number;
  g: number;
  b: number;
}

interface Mote {
  x: number;
  y: number;
  radius: number;
  speed: number;
  drift: number;
  alpha: number;
  phase: number;
}

function parseHex(hex: string): RGB {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function rgba(c: RGB, alpha: number): string {
  return `rgba(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)}, ${alpha})`;
}

const initial = props.atmosphere.fluidColors;
const livePalette = {
  bgTop: parseHex(initial.bgTop),
  bgBottom: parseHex(initial.bgBottom),
  waveA: parseHex(initial.waveA),
  waveB: parseHex(initial.waveB),
  waveC: parseHex(initial.waveC),
  orbA: parseHex(initial.orbA),
  orbB: parseHex(initial.orbB),
  accent: parseHex(initial.accent),
  particle: parseHex(initial.particle),
};

const flowSpeed = { value: 1.0 };
const motes: Mote[] = Array.from({ length: 24 }, (_, i) => ({
  x: ((i * 73) % 100) / 100,
  y: 0.12 + (((i * 41) % 76) / 100),
  radius: 1.1 + ((i * 19) % 22) / 10,
  speed: 0.012 + ((i * 13) % 18) / 1000,
  drift: 0.4 + ((i * 29) % 10) / 10,
  alpha: 0.16 + ((i * 17) % 34) / 100,
  phase: i * 0.72,
}));

let rafId = 0;
let resizeObserver: ResizeObserver | undefined;
let intersectionObserver: IntersectionObserver | undefined;
let reducedMotionQuery: MediaQueryList | undefined;
let width = 0;
let height = 0;
let dpr = 1;
let time = 0;
let lastTs = 0;
let reducedMotion = false;
let hovering = false;
let isDocumentVisible = typeof document === 'undefined' ? true : !document.hidden;
let isIntersecting = true;

defineExpose({ setHovering });

function setHovering(active: boolean) {
  hovering = active;
}

function resizeCanvas() {
  const canvas = canvasRef.value;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const nextDpr = Math.min(window.devicePixelRatio || 1, 1.75);
  if (rect.width === width && rect.height === height && nextDpr === dpr) return;
  dpr = nextDpr;
  width = rect.width;
  height = rect.height;
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  if (reducedMotion) renderFrame(0);
}

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  baseY: number,
  amp: number,
  freq: number,
  speed: number,
  phase: number,
  color: RGB,
  topAlpha: number,
  crestAlpha: number,
) {
  const step = Math.max(24, Math.floor(width / 26));
  const grad = ctx.createLinearGradient(0, baseY - amp * 1.4, 0, height);
  grad.addColorStop(0, rgba(color, topAlpha));
  grad.addColorStop(0.55, rgba(color, topAlpha * 0.45));
  grad.addColorStop(1, rgba(color, 0.04));

  ctx.beginPath();
  const points: { x: number; y: number }[] = [];
  for (let x = -step; x <= width + step; x += step) {
    const nx = x / Math.max(width, 1);
    const y = baseY
      + Math.sin(nx * freq * Math.PI * 2 + time * speed + phase) * amp
      + Math.cos(nx * (freq * 1.6) * Math.PI * 2 - time * (speed * 0.7) + phase * 1.3) * (amp * 0.42);
    points.push({ x, y });
  }

  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cx = (prev.x + curr.x) / 2;
    const cy = (prev.y + curr.y) / 2;
    ctx.quadraticCurveTo(prev.x, prev.y, cx, cy);
  }
  const last = points[points.length - 1];
  ctx.lineTo(last.x, last.y);

  // Crest highlight stroke
  ctx.strokeStyle = rgba(livePalette.accent, crestAlpha);
  ctx.lineWidth = 1.4;
  ctx.stroke();

  // Soft liquid body fill
  ctx.lineTo(width + step, height + 20);
  ctx.lineTo(-step, height + 20);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();
}

function renderFrame(dt: number) {
  const canvas = canvasRef.value;
  if (!canvas || !width || !height) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const hoverMul = hovering ? 1.55 : 1.0;
  const effectiveSpeed = flowSpeed.value * hoverMul;
  time += dt * effectiveSpeed;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // 1. Deep atmospheric vertical base
  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, rgba(livePalette.bgTop, 1));
  bg.addColorStop(1, rgba(livePalette.bgBottom, 1));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // 2. Two soft drifting watercolor mist orbs
  const orbAx = width * (0.26 + Math.sin(time * 0.22) * 0.08);
  const orbAy = height * (0.3 + Math.cos(time * 0.18) * 0.06);
  const orbAr = Math.max(width, height) * 0.46;
  const gradA = ctx.createRadialGradient(orbAx, orbAy, 0, orbAx, orbAy, orbAr);
  gradA.addColorStop(0, rgba(livePalette.orbA, 0.36));
  gradA.addColorStop(0.55, rgba(livePalette.orbA, 0.11));
  gradA.addColorStop(1, rgba(livePalette.orbA, 0));
  ctx.fillStyle = gradA;
  ctx.fillRect(0, 0, width, height);

  const orbBx = width * (0.74 + Math.cos(time * 0.19) * 0.07);
  const orbBy = height * (0.44 + Math.sin(time * 0.24) * 0.07);
  const orbBr = Math.max(width, height) * 0.42;
  const gradB = ctx.createRadialGradient(orbBx, orbBy, 0, orbBx, orbBy, orbBr);
  gradB.addColorStop(0, rgba(livePalette.orbB, 0.28));
  gradB.addColorStop(0.55, rgba(livePalette.orbB, 0.08));
  gradB.addColorStop(1, rgba(livePalette.orbB, 0));
  ctx.fillStyle = gradB;
  ctx.fillRect(0, 0, width, height);

  // 3. Three layered silk-water ribbons
  drawRibbon(ctx, height * 0.42, height * 0.055, 1.35, 0.55, 0.3, livePalette.waveA, 0.36, 0.16);
  drawRibbon(ctx, height * 0.56, height * 0.065, 1.15, 0.72, 1.9, livePalette.waveB, 0.32, 0.22);
  drawRibbon(ctx, height * 0.71, height * 0.05, 1.65, 0.92, 3.4, livePalette.waveC, 0.24, 0.18);

  // 4. Drifting luminous water motes
  for (const mote of motes) {
    mote.x += mote.speed * dt * effectiveSpeed;
    if (mote.x > 1.04) mote.x = -0.04;
    const mx = mote.x * width;
    const my = mote.y * height + Math.sin(time * mote.drift + mote.phase) * 14;
    const glow = ctx.createRadialGradient(mx, my, 0, mx, my, mote.radius * 4.5);
    glow.addColorStop(0, rgba(livePalette.particle, mote.alpha));
    glow.addColorStop(1, rgba(livePalette.particle, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, mote.radius * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function syncLoop() {
  const shouldRun = props.active && isDocumentVisible && isIntersecting && !reducedMotion;
  if (shouldRun && !rafId) {
    lastTs = 0;
    rafId = window.requestAnimationFrame(loop);
  } else if (!shouldRun && rafId) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function loop(ts: number) {
  if (!props.active || !isDocumentVisible || !isIntersecting || reducedMotion) {
    rafId = 0;
    return;
  }
  if (!lastTs) lastTs = ts;
  const dt = Math.min((ts - lastTs) / 1000, 0.05);
  lastTs = ts;
  renderFrame(dt);
  rafId = window.requestAnimationFrame(loop);
}

function handleVisibility() {
  isDocumentVisible = !document.hidden;
  lastTs = 0;
  syncLoop();
}

function handleReducedMotion(event: MediaQueryListEvent) {
  reducedMotion = event.matches;
  if (reducedMotion) renderFrame(0);
  syncLoop();
}

watch(() => props.active, () => syncLoop());

watch(
  () => props.atmosphere.fluidColors,
  (next) => {
    const keys = Object.keys(livePalette) as (keyof typeof livePalette)[];
    for (const key of keys) {
      const target = parseHex(next[key]);
      gsap.to(livePalette[key], {
        r: target.r,
        g: target.g,
        b: target.b,
        duration: reducedMotion ? 0 : 1.05,
        ease: 'power2.inOut',
        overwrite: 'auto',
      });
    }
    if (reducedMotion) renderFrame(0);
  },
  { deep: true },
);

watch(
  () => props.surgeKey,
  () => {
    if (reducedMotion) return;
    gsap.fromTo(
      flowSpeed,
      { value: 4.5 },
      { value: 1.0, duration: 1.1, ease: 'expo.out', overwrite: 'auto' },
    );
  },
);

onMounted(() => {
  if (typeof window.matchMedia === 'function') {
    reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    reducedMotion = reducedMotionQuery.matches;
    reducedMotionQuery.addEventListener('change', handleReducedMotion);
  }
  resizeCanvas();
  if (typeof ResizeObserver !== 'undefined' && canvasRef.value) {
    resizeObserver = new ResizeObserver(resizeCanvas);
    resizeObserver.observe(canvasRef.value);
  }
  if (typeof IntersectionObserver !== 'undefined' && canvasRef.value) {
    intersectionObserver = new IntersectionObserver((entries) => {
      const entry = entries.at(-1);
      if (!entry) return;
      isIntersecting = entry.isIntersecting;
      syncLoop();
    }, { rootMargin: '200px' });
    intersectionObserver.observe(canvasRef.value);
  }
  document.addEventListener('visibilitychange', handleVisibility);
  syncLoop();
});

onUnmounted(() => {
  if (rafId) {
    window.cancelAnimationFrame(rafId);
    rafId = 0;
  }
  resizeObserver?.disconnect();
  intersectionObserver?.disconnect();
  reducedMotionQuery?.removeEventListener('change', handleReducedMotion);
  document.removeEventListener('visibilitychange', handleVisibility);
  gsap.killTweensOf(flowSpeed);
  for (const key of Object.keys(livePalette) as (keyof typeof livePalette)[]) {
    gsap.killTweensOf(livePalette[key]);
  }
});
</script>

<template>
  <canvas
    ref="canvasRef"
    class="fluid-canvas"
    :class="{ 'fluid-canvas--subtle': subtle }"
    aria-hidden="true"
  />
</template>
