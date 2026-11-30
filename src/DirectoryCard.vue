<script lang="ts">
const pendingArtwork = new WeakMap<Element, () => void>();
let artworkObserver: IntersectionObserver | undefined;
</script>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { ArrowUpRight } from '@lucide/vue';
import SceneImage from './SceneImage.vue';

defineProps<{ sceneId: string; label: string; detail: string; badge?: string; packCover?: boolean }>();

const card = ref<HTMLButtonElement>();
const showArtwork = ref(false);
onMounted(() => {
  if (!card.value || typeof IntersectionObserver === 'undefined') {
    showArtwork.value = true;
    return;
  }
  artworkObserver ??= new IntersectionObserver((entries, observer) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      pendingArtwork.get(entry.target)?.();
      pendingArtwork.delete(entry.target);
    }
  }, { rootMargin: '64px 0px' });
  pendingArtwork.set(card.value, () => { showArtwork.value = true; });
  artworkObserver.observe(card.value);
});

onBeforeUnmount(() => {
  if (!card.value) return;
  artworkObserver?.unobserve(card.value);
  pendingArtwork.delete(card.value);
});
</script>

<template>
  <button ref="card" class="directory-story-card" :class="{ 'directory-story-card--cover': packCover }" type="button">
    <span class="directory-card-art" aria-hidden="true">
      <SceneImage v-if="showArtwork" :scene-id="sceneId" mode="thumb" :pack-cover="packCover" />
    </span>
    <span v-if="badge" class="directory-card-badge">{{ badge }}</span>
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
  box-shadow: inset 0 1px 0 rgba(255, 250, 236, 0.14), 0 14px 30px -18px rgba(7, 16, 15, 0.55);
  font: inherit;
  text-align: start;
  cursor: pointer;
  transition: transform 200ms cubic-bezier(.22, 1, .36, 1), border-color 180ms ease, box-shadow 200ms ease;
}

.directory-story-card::after {
  content: '';
  position: absolute;
  z-index: 1;
  inset: 0;
  background: linear-gradient(
    0deg,
    rgba(7, 16, 15, 0.96) 0%,
    rgba(7, 16, 15, 0.88) 32%,
    rgba(7, 16, 15, 0.42) 58%,
    rgba(7, 16, 15, 0.08) 88%
  );
  pointer-events: none;
}

.directory-card-art {
  position: absolute;
  inset: 0;
}

.directory-story-card--cover {
  grid-template-rows: auto 1fr;
  align-items: start;
  padding: 0;
  background: #172521;
}

.directory-story-card--cover::after {
  display: none;
}

.directory-story-card--cover .directory-card-art {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: clip;
  background: radial-gradient(ellipse at 75% 0%, #435e52, #172521 72%);
}

.directory-story-card--cover .directory-card-copy {
  padding: .82rem 3.15rem 1rem 1rem;
}

.directory-card-badge {
  position: absolute;
  z-index: 2;
  top: .72rem;
  inset-inline-start: .82rem;
  padding: .16rem .56rem;
  border: 1px solid rgba(255, 250, 236, 0.22);
  border-radius: 999px;
  background: rgba(8, 17, 16, 0.62);
  backdrop-filter: blur(8px);
  color: #f3ece0;
  font-size: .72rem;
  font-weight: 500;
  letter-spacing: .03em;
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
  text-shadow: 0 2px 12px rgba(0, 0, 0, 0.88);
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
  transition: background-color 180ms ease, color 180ms ease, border-color 180ms ease, transform 200ms cubic-bezier(.22, 1, .36, 1);
}

.directory-story-card:hover,
.directory-story-card:focus-visible {
  border-color: #d8a264;
  box-shadow: inset 0 1px 0 rgba(255, 240, 210, 0.26), 0 18px 34px -16px rgba(7, 16, 15, 0.68);
}

.directory-story-card:hover .directory-card-arrow,
.directory-story-card:focus-visible .directory-card-arrow {
  background: #ffdb9f;
  border-color: #ffdb9f;
  color: #211a10;
}

.directory-story-card :deep(.scene-image img) {
  object-position: var(--scene-focal, center);
}

@media (max-width: 40rem) {
  .directory-story-card--compact {
    grid-template-columns: clamp(5.5rem, 27vw, 9rem) minmax(0, 1fr) auto;
    grid-template-rows: auto 1fr;
    align-items: center;
    min-height: 5.75rem;
    padding: 0;
    background: #172521;
  }

  .directory-story-card--compact::after {
    display: none;
  }

  .directory-story-card--compact .directory-card-art {
    position: relative;
    grid-area: 1 / 1 / 3 / 2;
    align-self: stretch;
    background: radial-gradient(ellipse at 75% 0%, #435e52, #172521 72%);
  }

  .directory-story-card--compact .directory-card-badge {
    position: static;
    grid-area: 1 / 2;
    justify-self: start;
    margin: .55rem .65rem 0;
    background: transparent;
  }

  .directory-story-card--compact .directory-card-copy {
    grid-area: 2 / 2;
    padding: .65rem .65rem .75rem;
    overflow-wrap: anywhere;
  }

  .directory-story-card--compact .directory-card-copy strong {
    font-size: 1rem;
    text-shadow: none;
  }

  .directory-story-card--compact .directory-card-arrow {
    position: static;
    grid-area: 1 / 3 / 3 / 4;
    margin-inline-end: .6rem;
    width: 1.5rem;
    border: 0;
    background: transparent;
  }
}

@media (min-width: 22.5rem) and (max-width: 40rem) {
  .directory-story-card--cover:not(:only-child) {
    min-height: 0;
    border-radius: .75rem;
  }

  .directory-story-card--cover:not(:only-child) .directory-card-copy {
    padding: .6rem .65rem .7rem;
  }

  .directory-story-card--cover:not(:only-child) strong {
    font-size: .96rem;
  }

  .directory-story-card--cover:not(:only-child) .directory-card-arrow {
    display: none;
  }
}

@media (hover: hover) and (prefers-reduced-motion: no-preference) {
  .directory-story-card:hover {
    transform: translateY(-3px);
  }

  .directory-story-card:hover .directory-card-arrow {
    transform: translate(1px, -1px);
  }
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
  .directory-card-badge { background: Canvas; color: CanvasText; border-color: ButtonText; }
  .directory-card-arrow { border-color: ButtonText; }
}
</style>
