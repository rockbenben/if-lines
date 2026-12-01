<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import { Aperture, CornerDownRight, Sparkles } from '@lucide/vue';
import gsap from 'gsap/gsap-core';

const props = defineProps<{
  title: string;
  paragraphs: string[];
  action?: string;
  actionContext?: string;
  outcome?: string;
  phase: 0 | 1 | 2;
  running: boolean;
  duration: number;
}>();

const copy = ref<HTMLElement>();
const contextBlock = ref<HTMLElement>();
const actionBlock = ref<HTMLElement>();
const outcomeBlock = ref<HTMLElement>();
let scrollMotion: ReturnType<typeof gsap.timeline> | undefined;

async function revealBlock() {
  scrollMotion?.kill();
  await nextTick();
  const block = [contextBlock.value, actionBlock.value, outcomeBlock.value][props.phase];
  const body = copy.value;
  if (!block || !body) return;
  const limit = body.scrollHeight - body.clientHeight;
  const start = Math.max(0, Math.min(limit, block.offsetTop - 8));
  const end = Math.min(limit, Math.max(start, block.offsetTop + block.offsetHeight + 8 - body.clientHeight));
  body.scrollTop = start;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (end > start) {
    scrollMotion = gsap.timeline({ paused: !props.running });
    scrollMotion.to(body, { scrollTop: end, duration: Math.max(1, props.duration / 1000 - 1.9), ease: 'none' }, 1.15);
  }
}

onMounted(() => void revealBlock());
onUnmounted(() => scrollMotion?.kill());
watch(() => props.phase, () => void revealBlock());
watch(() => props.running, running => {
  if (running) scrollMotion?.resume();
  else scrollMotion?.pause();
});
</script>

<template>
  <article class="replay-story" :class="`replay-story--phase-${phase}`" aria-label="回播情境" aria-live="polite">
    <div :key="phase" class="replay-story-flare" aria-hidden="true" />
    <header class="replay-story-header">
      <div class="replay-story-track" aria-hidden="true">
        <span v-for="index in (action ? (outcome ? 3 : 2) : 1)" :key="index"
          :class="{ 'replay-story-track--reached': index - 1 <= phase, 'replay-story-track--current': index - 1 === phase }" />
      </div>
      <h2>{{ title }}</h2>
    </header>
    <div ref="copy" class="replay-story-copy" role="region" aria-label="回播正文" tabindex="0">
      <section ref="contextBlock" class="replay-story-block" data-part="replay-context">
        <h3><Aperture :size="15" aria-hidden="true" />情境</h3>
        <p v-for="(paragraph, index) in paragraphs" :key="index">{{ paragraph }}</p>
      </section>
      <section v-if="phase >= 1 && action" ref="actionBlock" class="replay-story-block replay-story-action" data-part="replay-action">
        <h3><CornerDownRight :size="15" aria-hidden="true" />你选了</h3>
        <p v-if="actionContext">{{ actionContext }}</p>
        <p>{{ action }}</p>
      </section>
      <section v-if="phase >= 2 && outcome" ref="outcomeBlock" class="replay-story-block replay-story-outcome" data-part="replay-outcome">
        <h3><Sparkles :size="15" aria-hidden="true" />结果</h3>
        <p>{{ outcome }}</p>
      </section>
    </div>
  </article>
</template>
