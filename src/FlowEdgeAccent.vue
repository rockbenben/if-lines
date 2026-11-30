<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
defineProps<{ path: string }>();
const trail = ref<SVGPathElement>();
const head = ref<SVGCircleElement>();
const echo = ref<SVGCircleElement>();
let frame = 0;

function easeOut(elapsed: number, duration: number, power = 2) {
  const progress = Math.min(1, Math.max(0, elapsed / duration));
  return 1 - (1 - progress) ** power;
}

onMounted(() => {
  const line = trail.value;
  const lead = head.value;
  const follower = echo.value;
  if (!line || !lead || !follower || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const length = line.getTotalLength();
  const started = performance.now();

  const moveMarker = (marker: SVGCircleElement, elapsed: number, duration: number, fadeAt: number, fadeDuration: number, peak: number) => {
    const point = line.getPointAtLength(length * easeOut(elapsed, duration, 3));
    marker.setAttribute('cx', String(point.x));
    marker.setAttribute('cy', String(point.y));
    marker.style.opacity = String(peak * easeOut(elapsed, 80) * (1 - easeOut(elapsed - fadeAt, fadeDuration)));
  };

  const draw = (now: number) => {
    const elapsed = now - started;
    line.style.strokeDashoffset = String(1 - easeOut(elapsed, 680, 3));
    line.style.opacity = String(.8 * (1 - easeOut(elapsed - 720, 380)));
    moveMarker(lead, elapsed, 680, 570, 180, 1);
    moveMarker(follower, elapsed - 80, 730, 570, 190, .9);
    if (elapsed < 1100) frame = requestAnimationFrame(draw);
  };

  frame = requestAnimationFrame(draw);
});

onUnmounted(() => cancelAnimationFrame(frame));
</script>

<template>
  <g class="flow-edge-accent">
    <path ref="trail" class="flow-edge-accent-trail" :d="path" pathLength="1" />
    <circle ref="head" class="flow-edge-accent-head" r="3.6" />
    <circle ref="echo" class="flow-edge-accent-echo" r="2.1" />
  </g>
</template>
