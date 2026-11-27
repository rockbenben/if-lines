<script setup lang="ts">
import { computed } from 'vue';
import { sceneAtmosphere } from './sceneVisuals.ts';

export interface FlowGhost {
  id: number;
  sceneId: string;
  title: string;
  chosenLabel: string;
  direction: 'forward' | 'backward' | 'branch';
  stage?: string;
}

const props = defineProps<{
  ghost: FlowGhost | null;
}>();

const atmosphere = computed(() => props.ghost ? sceneAtmosphere(props.ghost.sceneId, props.ghost.stage) : null);
const shortChoice = computed(() => {
  const label = props.ghost?.chosenLabel?.trim() ?? '';
  return label.length > 18 ? `${label.slice(0, 17)}…` : label;
});
</script>

<template>
  <div
    v-if="ghost"
    :key="ghost.id"
    class="flow-transition"
    :class="`flow-transition--${ghost.direction}`"
    aria-hidden="true"
  >
    <div class="flow-ghost-card" :style="atmosphere?.style">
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
      <span class="flow-ghost-port" />
    </div>

    <svg class="flow-stream-svg" viewBox="0 0 600 180" preserveAspectRatio="none">
      <defs>
        <linearGradient :id="`flowGrad-${ghost.id}`" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-opacity="0.18" stop-color="currentColor" />
          <stop offset="50%" stop-opacity="0.95" stop-color="currentColor" />
          <stop offset="100%" stop-opacity="0.35" stop-color="currentColor" />
        </linearGradient>
      </defs>
      <path
        class="flow-stream-bed"
        d="M 40 90 C 190 90, 220 46, 320 90 C 410 130, 450 90, 580 90"
      />
      <path
        class="flow-stream-core"
        :stroke="`url(#flowGrad-${ghost.id})`"
        d="M 40 90 C 190 90, 220 46, 320 90 C 410 130, 450 90, 580 90"
      />
      <path
        class="flow-stream-spark"
        d="M 40 90 C 190 90, 220 46, 320 90 C 410 130, 450 90, 580 90"
      />
    </svg>

    <div v-if="shortChoice" class="flow-droplet-pill">
      <span class="flow-droplet-dot" />
      <span>{{ shortChoice }}</span>
    </div>
  </div>
</template>
