<script setup lang="ts">
import { computed } from 'vue';
import { ExternalLink } from 'lucide-vue-next';
import { stepSources } from './experience.ts';
import type { Step } from './types.ts';

const props = defineProps<{ steps: Pick<Step, 'id' | 'pick' | 'who'>[] }>();
const links = computed(() => {
  const urls = new Map<string, Map<string, Set<string>>>();
  function add(url: string, label: string, passage?: string) {
    const labels = urls.get(url) ?? new Map<string, Set<string>>();
    const passages = labels.get(label) ?? new Set<string>();
    if (passage) passages.add(passage);
    labels.set(label, passages);
    urls.set(url, labels);
  }
  for (const step of props.steps) {
    for (const { label, url, passage } of stepSources(step)) add(url, label, passage);
  }
  return urls;
});
</script>

<template>
  <ul class="source-list">
    <li v-for="[url, labels] in links" :key="url" class="source-item">
      <div v-for="([label, passages], index) in labels" :key="label" class="source-entry">
        <span v-if="index" class="source-label">{{ label }}</span>
        <a v-else :href="url" target="_blank" rel="noopener noreferrer" class="source-link">
          <span>{{ label }}</span>
          <ExternalLink :size="13" aria-hidden="true" />
        </a>
        <span v-for="passage in passages" :key="passage" class="source-passage">。{{ passage }}</span>
      </div>
    </li>
  </ul>
</template>
