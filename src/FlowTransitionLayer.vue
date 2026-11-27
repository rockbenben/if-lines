<script setup lang="ts">
import { computed, nextTick, onUnmounted, ref, watch } from 'vue';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { sceneAtmosphere } from './sceneVisuals.ts';

gsap.registerPlugin(MotionPathPlugin);

export interface FlowGhost {
  id: number;
  sceneId: string;
  title: string;
  chosenLabel: string;
  direction: 'forward' | 'backward' | 'branch';
  stage?: string;
  originX?: number;
  originY?: number;
}

const props = defineProps<{
  ghost: FlowGhost | null;
}>();

const rootRef = ref<HTMLElement>();
const pathRef = ref<SVGPathElement>();
const bedPathRef = ref<SVGPathElement>();
const rippleRef = ref<HTMLElement>();
const cardRef = ref<HTMLElement>();
const pillRef = ref<HTMLElement>();

let activeTimeline: gsap.core.Timeline | undefined;

const atmosphere = computed(() => props.ghost ? sceneAtmosphere(props.ghost.sceneId, props.ghost.stage) : null);
const shortChoice = computed(() => {
  const label = props.ghost?.chosenLabel?.trim() ?? '';
  return label.length > 20 ? `${label.slice(0, 19)}…` : label;
});

const originPoint = computed(() => ({
  x: Math.min(84, Math.max(16, props.ghost?.originX ?? 34)),
  y: Math.min(86, Math.max(36, props.ghost?.originY ?? 72)),
}));

const streamPath = computed(() => {
  const ox = originPoint.value.x * 10;
  const oy = originPoint.value.y * 6;
  const dir = props.ghost?.direction ?? 'forward';
  if (dir === 'backward') {
    return `M 820 ${oy} C 640 ${oy - 95}, 420 260, 120 240`;
  }
  if (dir === 'branch') {
    return `M ${ox} ${oy} C ${ox + 180} ${oy - 140}, 620 420, 940 190`;
  }
  return `M ${ox} ${oy} C ${ox + 170} ${oy - 150}, 580 180, 960 270`;
});

function killTimeline() {
  activeTimeline?.kill();
  activeTimeline = undefined;
}

function playTransition() {
  killTimeline();
  if (!props.ghost) return;
  const reduced = typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced) return;

  const coreEl = pathRef.value;
  const bedEl = bedPathRef.value;
  const rootEl = rootRef.value;
  if (!coreEl || !bedEl || !rootEl) return;

  const beads = Array.from(rootEl.querySelectorAll<SVGCircleElement>('.flow-bead'));
  const totalLen = coreEl.getTotalLength();

  const tl = gsap.timeline();
  activeTimeline = tl;

  if (rippleRef.value) {
    tl.fromTo(
      rippleRef.value,
      { scale: 0.2, opacity: 0.78 },
      { scale: 3.1, opacity: 0, duration: 0.68, ease: 'expo.out' },
      0,
    );
  }

  if (cardRef.value) {
    tl.fromTo(
      cardRef.value,
      { x: 0, y: 0, scale: 1, opacity: 0.9 },
      { x: -64, y: -18, scale: 0.8, opacity: 0, duration: 0.68, ease: 'power3.out' },
      0,
    );
  }

  tl.fromTo(
    bedEl,
    { opacity: 0 },
    { opacity: 0.22, duration: 0.22, ease: 'power1.out' },
    0,
  ).to(
    bedEl,
    { opacity: 0, duration: 0.34, ease: 'power2.in' },
    0.42,
  );

  tl.fromTo(
    coreEl,
    { strokeDasharray: totalLen, strokeDashoffset: totalLen, opacity: 0.98 },
    { strokeDashoffset: 0, duration: 0.56, ease: 'power2.inOut' },
    0,
  ).to(
    coreEl,
    { opacity: 0, duration: 0.28, ease: 'power2.in' },
    0.48,
  );

  if (beads.length) {
    gsap.set(beads, { opacity: 0, scale: 0.45 });
    tl.to(
      beads,
      {
        opacity: 0.96,
        scale: 1.15,
        duration: 0.56,
        stagger: 0.042,
        ease: 'power2.inOut',
        motionPath: {
          path: coreEl,
          align: coreEl,
          alignOrigin: [0.5, 0.5],
        },
      },
      0.02,
    ).to(
      beads,
      { opacity: 0, scale: 0.3, duration: 0.2, stagger: 0.03 },
      0.54,
    );
  }

  if (pillRef.value) {
    tl.fromTo(
      pillRef.value,
      { opacity: 0, x: -20, y: 12, scale: 0.92 },
      { opacity: 1, x: 24, y: -14, scale: 1, duration: 0.28, ease: 'power2.out' },
      0.06,
    ).to(
      pillRef.value,
      { opacity: 0, x: 96, y: -40, scale: 0.94, duration: 0.36, ease: 'power2.in' },
      0.38,
    );
  }
}

watch(
  () => props.ghost?.id,
  async () => {
    await nextTick();
    playTransition();
  },
  { immediate: true },
);

onUnmounted(killTimeline);
</script>

<template>
  <div
    v-if="ghost"
    ref="rootRef"
    :key="ghost.id"
    class="flow-transition"
    :class="`flow-transition--${ghost.direction}`"
    aria-hidden="true"
  >
    <span
      ref="rippleRef"
      class="flow-ripple"
      :style="{ left: `${originPoint.x}%`, top: `${originPoint.y}%` }"
    />

    <div ref="cardRef" class="flow-ghost-card" :style="atmosphere?.style">
      <div class="flow-ghost-visual">
        <div class="flow-ghost-atmo">
          <svg v-if="atmosphere" class="flow-node-contours" viewBox="0 0 1280 440" preserveAspectRatio="none">
            <path v-for="(d, idx) in atmosphere.paths" :key="idx" :d="d" />
          </svg>
        </div>
      </div>
      <div class="flow-ghost-meta">
        <span class="flow-ghost-tag">上一幕</span>
        <strong class="flow-ghost-title">{{ ghost.title }}</strong>
      </div>
    </div>

    <svg class="flow-stream-svg" viewBox="0 0 1000 600" preserveAspectRatio="none">
      <defs>
        <linearGradient :id="`flowGrad-${ghost.id}`" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-opacity="0.2" stop-color="currentColor" />
          <stop offset="50%" stop-opacity="0.98" stop-color="currentColor" />
          <stop offset="100%" stop-opacity="0.4" stop-color="currentColor" />
        </linearGradient>
        <filter :id="`flowGlow-${ghost.id}`" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <path ref="bedPathRef" class="flow-stream-bed" :d="streamPath" />
      <path
        ref="pathRef"
        class="flow-stream-core"
        :stroke="`url(#flowGrad-${ghost.id})`"
        :filter="`url(#flowGlow-${ghost.id})`"
        :d="streamPath"
      />
      <circle v-for="i in 5" :key="i" class="flow-bead" :r="6.2 - i * 0.7" :filter="`url(#flowGlow-${ghost.id})`" />
    </svg>

    <div
      v-if="shortChoice"
      ref="pillRef"
      class="flow-droplet-pill"
      :style="{ left: `${Math.min(64, originPoint.x + 4)}%`, top: `${Math.max(24, originPoint.y - 12)}%` }"
    >
      <span class="flow-droplet-dot" />
      <span>{{ shortChoice }}</span>
    </div>
  </div>
</template>
