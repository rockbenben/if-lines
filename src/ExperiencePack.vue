<script setup lang="ts">
import { computed, ref } from 'vue';
import { Download } from 'lucide-vue-next';
import SourceList from './SourceList.vue';
import { experiencePack, experienceText } from './experience.ts';
import type { RoutePath } from './types.ts';

const props = defineProps<{ paths: RoutePath[] }>();
const pack = computed(() => experiencePack(props.paths));
const download = computed(() => 'data:text/plain;charset=utf-8,' + encodeURIComponent(experienceText(pack.value)));
const heading = ref<HTMLElement>();

function focusHeading() {
  heading.value?.focus();
}

defineExpose({ focusHeading });
</script>

<template>
  <section class="earned-pack" data-part="earned-pack" aria-label="这段经历的经验包">
    <h3 ref="heading" tabindex="-1">这段经历的经验包</h3>
    <p class="earned-pack-title">{{ pack.title }}</p>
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
    <a class="btn btn-soft" :href="download" download="人生 IF 线 - 经历小结.txt">
      <Download :size="16" aria-hidden="true" />
      <span>下载经验包（文本）</span>
    </a>
  </section>
</template>
