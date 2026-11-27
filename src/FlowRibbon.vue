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
}>();

const trailRef = ref<HTMLElement>();

const trailNodes = computed(() =>
  props.steps.map((step, index) => ({
    key: `${index}:${step.id}:${step.pick}`,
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
  () => [props.mapOpen, props.steps.length, props.currentSceneId, props.atEnd],
  () => {
    void nextTick(() => {
      const el = trailRef.value;
      if (el) el.scrollTo({ left: el.scrollWidth, behavior: props.mapOpen ? 'smooth' : 'auto' });
    });
  },
);
</script>

<template>
  <div class="flow-ribbon" :class="{ 'flow-ribbon--compact': !mapOpen }" aria-label="经历流向条">
    <div ref="trailRef" class="flow-ribbon-trail" role="list" aria-label="当前路线">
      <template v-for="node in trailNodes" :key="node.key">
        <div
          class="flow-ribbon-node flow-ribbon-node--past"
          role="listitem"
          :title="mapOpen ? `${node.title} · ${node.action}` : undefined"
          :aria-label="mapOpen ? undefined : '已走过的节点'"
        >
          <span class="flow-ribbon-dot" :class="{ 'flow-ribbon-dot--fork': node.hasFork }" aria-hidden="true" />
          <span v-if="mapOpen" class="flow-ribbon-label">{{ node.title }}</span>
          <GitBranch v-if="node.hasFork" class="flow-ribbon-fork-icon" :size="11" aria-hidden="true" />
        </div>
        <svg class="flow-ribbon-edge" viewBox="0 0 22 10" aria-hidden="true">
          <path class="flow-ribbon-stream" d="M 1 5 L 21 5" />
        </svg>
      </template>

      <div
        class="flow-ribbon-node flow-ribbon-node--active"
        :class="{ 'flow-ribbon-node--ended': atEnd }"
        role="listitem"
        aria-current="step"
        :aria-label="mapOpen ? undefined : '当前节点'"
      >
        <span class="flow-ribbon-pulse" aria-hidden="true" />
        <span v-if="mapOpen" class="flow-ribbon-label">{{ activeLabel }}</span>
      </div>
    </div>

    <div class="flow-ribbon-actions">
      <span v-if="mapOpen && hasAlternate" class="flow-ribbon-branch-badge" title="正在对照两条路线">双线对照</span>
      <button
        type="button"
        class="flow-ribbon-toggle"
        data-canvas-action="toggle-map"
        :aria-pressed="mapOpen"
        @click="emit('toggle-map')"
      >
        <Maximize2 v-if="mapOpen" :size="14" aria-hidden="true" />
        <Workflow v-else :size="14" aria-hidden="true" />
        <span>{{ mapOpen ? '回到画面' : '流向画布' }}</span>
      </button>
    </div>
  </div>
</template>
