<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { getSceneArtwork } from './sceneVisuals.ts';

const props = withDefaults(defineProps<{
  sceneId: string;
  mode?: 'stage' | 'thumb';
}>(), {
  mode: 'stage',
});

const artwork = computed(() => getSceneArtwork(props.sceneId));
const failed = ref(false);
const loaded = ref(false);

watch(() => props.sceneId, () => {
  failed.value = false;
  loaded.value = false;
});
</script>

<template>
  <figure
    v-if="artwork && !failed"
    class="scene-image"
    :class="[
      mode === 'thumb' ? 'scene-image--thumb' : 'scene-image--stage',
      { 'is-loaded': loaded },
    ]"
    :data-part="mode === 'thumb' ? undefined : 'scene-image'"
    :style="artwork.focalPoint ? { '--scene-focal': artwork.focalPoint } : undefined"
  >
    <img
      :src="`./scenes/${artwork.file}.webp`"
      :alt="artwork.alt"
      width="1080"
      height="720"
      decoding="async"
      @load="loaded = true"
      @error="failed = true"
    >
    <figcaption v-if="mode !== 'thumb'" class="scene-image-caption">情境插图</figcaption>
  </figure>
</template>

<style scoped>
.scene-image {
  margin: 0;
  position: relative;
  overflow: hidden;
  background: transparent;
}

.scene-image--stage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
  border-radius: 0;
}

.scene-image--thumb {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.scene-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--scene-focal, center 25%);
  background: transparent;
}

.scene-image--thumb img {
  object-position: center;
}

@media (min-width: 48rem) and (prefers-reduced-motion: no-preference) {
  .scene-image--stage.is-loaded img {
    animation: scene-ambient-drift 22s ease-in-out infinite alternate;
    will-change: transform;
  }

  @keyframes scene-ambient-drift {
    from { transform: scale(1) translate3d(0, 0, 0); }
    to { transform: scale(1.045) translate3d(-0.8%, -0.6%, 0); }
  }
}

.scene-image-caption {
  position: absolute;
  top: 6.25rem;
  inset-inline-end: clamp(.85rem, 2.5vw, 1.75rem);
  z-index: 3;
  margin: 0;
  padding: .2rem .58rem;
  border-radius: 999px;
  background: rgba(10, 18, 17, 0.48);
  backdrop-filter: blur(8px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(242, 246, 244, 0.72);
  font-size: .7rem;
  line-height: 1.3;
  letter-spacing: .04em;
  pointer-events: none;
}
</style>
