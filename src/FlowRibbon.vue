<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { ArrowLeft, GitBranch, Undo2, Workflow } from '@lucide/vue';
import { scenes } from './data.ts';
import type { Step } from './types.ts';

const props = defineProps<{
  steps: Step[];
  currentTitle: string;
  currentSceneId: string | null;
  atEnd: boolean;
  mapOpen: boolean;
  hasAlternate: boolean;
  resumeLabel?: string;
}>();

const emit = defineEmits<{
  'toggle-map': [];
  'open-map-at': [stepIndex: number];
  'return-to-progress': [];
}>();

const trailRef = ref<HTMLElement>();

const trailNodes = computed(() =>
  props.steps.map((step, index) => {
    const scene = scenes[step.id];
    return {
      key: `${index}:${step.id}:${step.pick}`,
      title: scene?.play?.title ?? scene?.title ?? step.label,
      hasFork: step.picks.length > 1,
    };
  }),
);

const activeLabel = computed(() => props.currentTitle || '当前画面');

watch(
  () => [props.steps.length, props.currentSceneId, props.atEnd],
  () => {
    void nextTick(() => {
      const el = trailRef.value;
      if (el) el.scrollTo({ left: el.scrollWidth, behavior: props.mapOpen ? 'smooth' : 'auto' });
    });
  },
  { immediate: true },
);
</script>

<template>
  <nav class="flow-ribbon" aria-label="经历流向">
    <div ref="trailRef" class="flow-ribbon-trail" role="group" aria-label="当前路线">
      <template v-for="(node, index) in trailNodes" :key="node.key">
        <button
          type="button"
          class="flow-ribbon-node flow-ribbon-node--past"
          :title="`在画布定位 · ${node.title}`"
          @click="emit('open-map-at', index)"
        >
          <span class="flow-ribbon-dot" :class="{ 'flow-ribbon-dot--fork': node.hasFork }" aria-hidden="true" />
          <span class="flow-ribbon-label">{{ node.title }}</span>
          <GitBranch v-if="node.hasFork" class="flow-ribbon-fork-icon" :size="11" aria-hidden="true" />
        </button>
        <svg class="flow-ribbon-edge" viewBox="0 0 22 10" aria-hidden="true">
          <path class="flow-ribbon-stream" d="M 1 5 L 21 5" />
        </svg>
      </template>

      <button
        type="button"
        class="flow-ribbon-node flow-ribbon-node--active"
        :class="{ 'flow-ribbon-node--ended': atEnd }"
        aria-current="step"
        :title="`在画布定位 · ${activeLabel}`"
        @click="emit('open-map-at', trailNodes.length)"
      >
        <span class="flow-ribbon-pulse" aria-hidden="true" />
        <span class="flow-ribbon-label">{{ activeLabel }}</span>
      </button>
    </div>

    <div class="flow-ribbon-actions">
      <span v-if="mapOpen && hasAlternate" class="flow-ribbon-branch-badge" title="正在对照两条路线">双线对照</span>
      <button v-if="resumeLabel" type="button" class="flow-ribbon-toggle flow-ribbon-resume" :title="resumeLabel"
        @click="emit('return-to-progress')">
        <Undo2 :size="14" aria-hidden="true" />
        <span class="flow-ribbon-label">{{ resumeLabel }}</span>
      </button>
      <button
        type="button"
        class="flow-ribbon-toggle"
        data-canvas-action="toggle-map"
        :aria-expanded="mapOpen"
        :aria-controls="mapOpen ? 'story-flow-map' : undefined"
        @click="emit('toggle-map')"
      >
        <ArrowLeft v-if="mapOpen" :size="14" aria-hidden="true" />
        <Workflow v-else :size="14" aria-hidden="true" />
        <span>{{ mapOpen ? '返回情境' : '流向画布' }}</span>
      </button>
    </div>
  </nav>
</template>
