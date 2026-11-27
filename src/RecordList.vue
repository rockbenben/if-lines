<script setup lang="ts">
import { ref } from 'vue';
import ExperiencePack from './ExperiencePack.vue';
import type { RoutePath } from './types.ts';

export interface SavedRecord {
  key: string;
  paths: RoutePath[];
  title: string;
  endingLabel: string;
  stepCount: number;
}

defineProps<{
  records: SavedRecord[];
}>();

const openKey = ref<string | null>(null);

function toggle(key: string) {
  openKey.value = openKey.value === key ? null : key;
}
</script>

<template>
  <ol class="route-steps records-list">
    <li v-for="record in records" :key="record.key">
      <button
        type="button"
        class="btn btn-ghost earned-pack-trigger"
        :aria-expanded="openKey === record.key"
        @click="toggle(record.key)"
      >
        <span class="record-trigger-title">{{ record.title }} · {{ record.endingLabel }}</span>
        <span class="record-trigger-meta">共 {{ record.stepCount }} 步</span>
      </button>
      <ExperiencePack v-if="openKey === record.key" :paths="record.paths" />
    </li>
  </ol>
</template>
