<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import { GitBranch, Maximize2, Workflow } from 'lucide-vue-next';
import { scenes } from './data.ts';
import type { Step } from './types.ts';

const props = defineProps<{
  steps: Step[];
  currentTitle: string;
  currentSceneId: string | null;
  atEnd: boolean;
  closed: boolean;
  mapOpen: boolean;
  hasAlternate: boolean;
}>();

const emit = defineEmits<{
  'toggle-map': [];
  'open-map-at': [stepIndex: number];
}>();

const trailRef = ref<HTMLElement>();

const trailNodes = computed(() =>
  props.steps.map((step, index) => ({
    key: `${index}:${step.id}:${step.pick}`,
    index,
    title: scenes[step.id]?.title ?? step.label,
    action: step.label,
    hasFork: step.picks.length > 1,
  })),
);

const activeLabel = computed(() => {
  if (props.closed && !props.atEnd) return '在此停驻';
  return props.currentTitle || '当前画面';
});

watch(
  () => [props.steps.length, props.currentSceneId, props.atEnd],
  () => {
    void nextTick(() => {
      const el = trailRef.value;
      if (el) el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
    });
  },
);
</script>

<template>
  <div class="flow-ribbon" aria-label="经历流向条">
    <div ref="trailRef" class="flow-ribbon-trail" role="list" aria-label="已走过的节点">
      <template v-for="(node, idx) in trailNodes" :key="node.key">
        <button
          type="button"
          class="flow-ribbon-node"
          role="listitem"
          :title="`${node.title} · ${node.action}`"
          @click="emit('open-map-at', idx)"
        >
          <span class="flow-ribbon-dot" :class="{ 'flow-ribbon-dot--fork': node.hasFork }" aria-hidden="true" />
          <span class="flow-ribbon-label">{{ node.title }}</span>
          <GitBranch v-if="node.hasFork" class="flow-ribbon-fork-icon" :size="12" aria-hidden="true" />
        </button>
        <svg class="flow-ribbon-edge" viewBox="0 0 28 14" aria-hidden="true">
          <path class="flow-ribbon-bed" d="M 1 7 C 10 7, 18 7, 27 7" />
          <path class="flow-ribbon-stream" d="M 1 7 C 10 7, 18 7, 27 7" />
        </svg>
      </template>

      <div
        class="flow-ribbon-node flow-ribbon-node--active"
        :class="{ 'flow-ribbon-node--ended': atEnd }"
        role="listitem"
        aria-current="step"
      >
        <span class="flow-ribbon-pulse" aria-hidden="true" />
        <span class="flow-ribbon-label">{{ activeLabel }}</span>
      </div>
    </div>

    <div class="flow-ribbon-actions">
      <span v-if="hasAlternate" class="flow-ribbon-branch-badge" title="正在对照两条路线">双线对照中</span>
      <button
        type="button"
        class="flow-ribbon-toggle"
        data-canvas-action="toggle-map"
        :aria-pressed="mapOpen"
        @click="emit('toggle-map')"
      >
        <Maximize2 v-if="mapOpen" :size="15" aria-hidden="true" />
        <Workflow v-else :size="15" aria-hidden="true" />
        <span>{{ mapOpen ? '回到画面' : '流向画布' }}</span>
      </button>
    </div>
  </div>
</template>
