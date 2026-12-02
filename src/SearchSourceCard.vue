<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue';
import { ArrowUpRight } from '@lucide/vue';
import type { SearchSource } from '../shared/zhihu-search.mjs';
import { sourceSite } from './experienceSearch.ts';

const props = defineProps<{ source: SearchSource; query: string }>();
const expanded = ref(false);
const clipped = ref(false);
const summary = ref<HTMLElement>();
const summaryId = useId();

watch(() => props.source.text, () => {
  expanded.value = false;
});

const terms = computed(() => {
  const words = props.query.match(/[\p{L}\p{N}]+/gu) ?? [];
  const literals = [...new Set([...props.source.highlights, ...words])].sort((a, b) => b.length - a.length);
  return literals.map(word => word.replace(/[.*+?^$(){}|[\]\\]/g, '\\$&')).join('|');
});

const excerpt = computed(() => {
  const text = props.source.text;
  const hit = terms.value ? text.search(new RegExp(terms.value, 'iu')) : -1;
  // Keep the first hit within the opening lines, including on narrow screens.
  const lead = hit > 0 ? Array.from(text.slice(Math.max(0, hit - 32), hit)).slice(-16).join('') : '';
  const start = hit > 32 ? hit - lead.length : 0;
  const fragment = Array.from(text.slice(start, start + 640)).slice(0, 300).join('');
  return (start ? '…' : '') + fragment + (start + fragment.length < text.length ? '…' : '');
});

const parts = computed(() => {
  const text = expanded.value ? props.source.text : excerpt.value;
  if (!terms.value) return [text];
  return text.split(new RegExp('(' + terms.value + ')', 'giu'));
});

watch([summary, excerpt, expanded], ([element], _, onCleanup) => {
  if (!element || expanded.value) return;
  const measure = () => { clipped.value = element.scrollHeight > element.clientHeight + 1; };
  measure();
  const observer = new ResizeObserver(measure);
  observer.observe(element);
  onCleanup(() => observer.disconnect());
}, { flush: 'post' });
</script>

<template>
  <article class="source-card">
    <h5>
      <a :href="source.url" target="_blank" rel="noopener noreferrer">
        <span>{{ source.title }}</span>
        <ArrowUpRight :size="14" aria-hidden="true" />
      </a>
    </h5>
    <p class="source-byline">{{ source.author || '作者未识别' }} · {{ sourceSite(source.url) }}</p>
    <p :id="summaryId" ref="summary" class="source-summary" :class="{ 'is-collapsed': !expanded }">
      <template v-for="(part, index) in parts" :key="index">
        <mark v-if="index % 2">{{ part }}</mark><template v-else>{{ part }}</template>
      </template>
    </p>
    <button v-if="expanded || clipped || excerpt !== source.text" class="btn-link source-expand" type="button"
      :aria-expanded="expanded" :aria-controls="summaryId" @click="expanded = !expanded">
      {{ expanded ? '收起摘要' : '展开完整摘要' }}
    </button>
  </article>
</template>

<style scoped>
.source-card {
  padding: .85rem 1rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface);
  box-shadow: var(--shadow-sm);
  overflow-wrap: anywhere;
  transition: border-color 140ms ease;
}

.source-card:hover {
  border-color: color-mix(in srgb, var(--accent) 45%, var(--border));
}

.source-card h5 {
  margin: 0;
  font-size: 1rem;
  line-height: 1.4;
}

.source-card a {
  display: inline-flex;
  align-items: baseline;
  gap: .25rem;
  color: var(--accent);
  text-decoration: none;
}

.source-card a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.source-card a svg {
  flex-shrink: 0;
  transform: translateY(2px);
}

.source-byline {
  margin: .2rem 0 .45rem;
  font-size: .84rem;
  color: var(--ink-muted);
}

.source-summary {
  margin: 0;
  line-height: 1.6;
}

.source-summary.is-collapsed {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.source-summary mark {
  border-radius: .2rem;
  padding: .04em .18em;
  background: color-mix(in srgb, var(--accent) 17%, var(--surface));
  color: var(--ink);
  font-weight: 650;
}

.source-expand {
  margin-block-start: .25rem;
  padding-inline: 0;
  color: var(--accent);
  font-size: .88rem;
}

.source-expand:hover {
  background: transparent;
  text-decoration: underline;
  text-underline-offset: 3px;
}

@media (max-width: 30rem) {
  .source-card {
    padding: .75rem .85rem;
  }
}
</style>
