<script setup lang="ts">
import { computed, onUnmounted, ref, watch } from 'vue';
import { outcomeInterval, outcomePause, storySegments } from './storyText.ts';

const props = defineProps<{ text: string; reveal?: symbol }>();
const emit = defineEmits<{ finished: [] }>();
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const paragraph = ref<HTMLElement>();
const skipButton = ref<HTMLButtonElement>();
const shown = ref<number | null>(null);
let timer: number | undefined;

const segments = computed(() => storySegments(props.text));
const revealing = computed(() => shown.value !== null && shown.value < segments.value.length);

function returnFocus() {
  if (skipButton.value === document.activeElement) paragraph.value?.focus({ preventScroll: true });
}

function finish() {
  window.clearTimeout(timer);
  timer = undefined;
  returnFocus();
  shown.value = null;
}

watch(() => props.reveal, reveal => {
  finish();
  if (!reveal || reducedMotion.matches || !segments.value.length) return;

  shown.value = 0;
  let count = 0;
  function showNext() {
    shown.value = ++count;
    if (count < segments.value.length) {
      timer = window.setTimeout(showNext, outcomeInterval);
    } else {
      timer = undefined;
      returnFocus();
      emit('finished');
    }
  }
  timer = window.setTimeout(showNext, outcomePause);
}, { immediate: true });

function handleMotionChange(event: MediaQueryListEvent) {
  if (event.matches && revealing.value) skip();
}

reducedMotion.addEventListener('change', handleMotionChange);
onUnmounted(() => {
  window.clearTimeout(timer);
  reducedMotion.removeEventListener('change', handleMotionChange);
});

function skip() {
  finish();
  emit('finished');
}
</script>

<template>
  <div class="story-outcome-copy" :data-layout-text="revealing ? text : undefined">
    <p ref="paragraph" data-part="feedback-text" tabindex="-1" aria-live="polite">
      <template v-if="shown === null">{{ text }}</template>
      <template v-else>
        <span v-for="(segment, index) in segments.slice(0, shown)" :key="index" class="story-outcome-segment">{{ segment }}</span>
      </template>
    </p>
  </div>
  <button v-if="revealing" ref="skipButton" class="btn btn-ghost story-outcome-skip" type="button"
    @click="skip">显示全部</button>
</template>
