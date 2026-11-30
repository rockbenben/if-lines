<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue';
import { ArrowUpRight } from '@lucide/vue';
import SceneImage from './SceneImage.vue';

defineProps<{ sceneId: string; label: string; detail: string }>();

const card = ref<HTMLButtonElement>();
const showArtwork = ref(false);
let observer: IntersectionObserver | undefined;

onMounted(() => {
  if (!card.value || typeof IntersectionObserver === 'undefined') {
    showArtwork.value = true;
    return;
  }
  observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    showArtwork.value = true;
    observer?.disconnect();
  }, { rootMargin: '64px 0px' });
  observer.observe(card.value);
});

onUnmounted(() => observer?.disconnect());
</script>

<template>
  <button ref="card" class="directory-story-card" type="button">
    <SceneImage v-if="showArtwork" :scene-id="sceneId" mode="thumb" aria-hidden="true" />
    <span class="directory-card-copy">
      <strong>{{ label }}</strong>
      <span v-if="detail" class="directory-card-detail">{{ detail }}</span>
    </span>
    <span class="directory-card-arrow" aria-hidden="true"><ArrowUpRight :size="17" /></span>
  </button>
</template>

<style scoped>
.directory-story-card {
  position: relative;
  isolation: isolate;
  display: grid;
  align-items: end;
  width: 100%;
  min-width: 0;
  min-height: clamp(10.5rem, 18vw, 15rem);
  overflow: clip;
  padding: 3.5rem 3.15rem 1rem 1rem;
  border: 1px solid #46615b;
  border-radius: 1rem;
  background: radial-gradient(ellipse at 75% 0%, #435e52, #172521 72%);
  color: #fff9ef;
  box-shadow: 0 12px 26px -21px #192b27;
  font: inherit;
  text-align: start;
  cursor: pointer;
}

.directory-story-card::after {
  content: '';
  position: absolute;
  z-index: 1;
  inset: 0;
  background: linear-gradient(0deg, #081110 1%, #081110d9 43%, #08111017 85%);
  pointer-events: none;
}

.directory-card-copy {
  position: relative;
  z-index: 2;
  display: grid;
  gap: .3rem;
  line-height: 1.5;
}

.directory-card-copy strong {
  font: 700 clamp(1.08rem, 1.8vw, 1.35rem)/1.28 var(--font-serif);
  text-shadow: 0 2px 12px #000;
}

.directory-card-detail {
  color: #e2ded4;
  font-size: .84rem;
  text-wrap: pretty;
}

.directory-card-arrow {
  position: absolute;
  z-index: 2;
  inset-inline-end: .8rem;
  inset-block-end: .95rem;
  display: grid;
  place-items: center;
  width: 1.95rem;
  aspect-ratio: 1;
  border: 1px solid #fde2b275;
  border-radius: 50%;
  background: #101817d9;
  color: #ffe0b0;
}

.directory-story-card:hover,
.directory-story-card:focus-visible {
  border-color: #c89156;
}

.directory-story-card:hover .directory-card-arrow,
.directory-story-card:focus-visible .directory-card-arrow {
  background: #ffdb9f;
  color: #211a10;
}

.directory-story-card :deep(.scene-image img) {
  object-position: var(--scene-focal, center);
}

@media (prefers-reduced-motion: no-preference) {
  .directory-story-card :deep(.scene-image img) {
    transition: transform 480ms cubic-bezier(.2, .7, .2, 1);
  }

  .directory-story-card:is(:hover, :focus-visible) :deep(.scene-image img) {
    transform: scale(1.07);
  }
}

@media (forced-colors: active) {
  .directory-story-card::after { display: none; }
  .directory-story-card :deep(.scene-image) { display: none; }
  .directory-card-arrow { border-color: ButtonText; }
}
</style>
