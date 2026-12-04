<script setup lang="ts">
import { computed, ref } from 'vue';
import { Download } from '@lucide/vue';
import SourceList from './SourceList.vue';
import { experiencePack, experienceText } from './experience.ts';
import type { RoutePath } from './types.ts';

const props = defineProps<{ paths: RoutePath[] }>();
const pack = computed(() => experiencePack(props.paths));
const download = computed(() => 'data:text/plain;charset=utf-8,' + encodeURIComponent(experienceText(pack.value)));
const downloadName = computed(() => {
  const parts = [pack.value.title, pack.value.steps.at(-1)?.action ?? ''];
  const [title, action] = parts.map(part => {
    const clean = part.replace(/[\x00-\x1f<>:"/\\|?*]+/g, ' ').replace(/\s+/g, ' ').trim();
    return Array.from(clean).slice(0, 30).join('').replace(/[.\s]+$/u, '');
  });
  return (title || '经历小结') + ' - ' + (action || '记录') + '.txt';
});
const heading = ref<HTMLElement>();

function focusHeading() {
  heading.value?.focus();
}

defineExpose({ focusHeading });
</script>

<template>
  <section class="earned-pack" data-part="earned-pack" aria-label="这段经历的经验包">
    <h3 ref="heading" class="earned-pack-title" tabindex="-1">{{ pack.title }}</h3>
    <p class="text-muted">共 {{ pack.steps.length }} 步。{{ pack.continuationNote }}</p>
    <ol class="route-steps">
      <li v-for="(step, index) in pack.steps" :key="index">
        <p class="text-muted">{{ step.person }}</p>
        <p><strong>{{ step.action }}</strong></p>
        <p>{{ step.consequence }}</p>
        <details>
          <summary>当时的处境和出处</summary>
          <p><strong>{{ step.question }}</strong></p>
          <p v-if="step.context" class="earned-pack-context">{{ step.context }}</p>
          <p v-if="step.condition">{{ step.condition }}</p>
          <SourceList :steps="[step]" />
        </details>
      </li>
    </ol>
    <a class="btn btn-soft" :href="download" :download="downloadName">
      <Download :size="16" aria-hidden="true" />
      <span>下载经历记录（文本）</span>
    </a>
  </section>
</template>
