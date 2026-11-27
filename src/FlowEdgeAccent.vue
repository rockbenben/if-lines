<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import gsap from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';

const props = defineProps<{ path: string }>();
const trail = ref<SVGPathElement>();
const head = ref<SVGCircleElement>();
const echo = ref<SVGCircleElement>();
let motion: gsap.core.Timeline | undefined;

gsap.registerPlugin(MotionPathPlugin);

onMounted(() => {
  if (!trail.value || !head.value || !echo.value || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const path = props.path;
  motion = gsap.timeline();
  motion.fromTo(trail.value, { strokeDashoffset: 1, opacity: .8 },
    { strokeDashoffset: 0, duration: .68, ease: 'power2.out' });
  motion.to(trail.value, { opacity: 0, duration: .38 }, .72);
  motion.to(head.value, { opacity: 1, duration: .08 }, 0)
    .to(head.value, { motionPath: { path }, duration: .68, ease: 'power2.out' }, 0)
    .to(head.value, { opacity: 0, duration: .18 }, .57);
  motion.to(echo.value, { opacity: .9, duration: .08 }, .08)
    .to(echo.value, { motionPath: { path }, duration: .73, ease: 'power2.out' }, .08)
    .to(echo.value, { opacity: 0, duration: .19 }, .65);
});

onUnmounted(() => motion?.kill());
</script>

<template>
  <g class="flow-edge-accent">
    <path ref="trail" class="flow-edge-accent-trail" :d="path" pathLength="1" />
    <circle ref="head" class="flow-edge-accent-head" r="3.6" />
    <circle ref="echo" class="flow-edge-accent-echo" r="2.1" />
  </g>
</template>
