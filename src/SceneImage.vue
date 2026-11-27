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

watch(() => props.sceneId, () => {
  failed.value = false;
});
</script>

<template>
  <figure
    v-if="artwork && !failed"
    class="scene-image"
    :class="mode === 'thumb' ? 'scene-image--thumb' : 'scene-image--stage'"
    :data-part="mode === 'thumb' ? undefined : 'scene-image'"
    :style="artwork.focalPoint ? { '--scene-focal': artwork.focalPoint } : undefined"
  >
    <img
      :src="`./scenes/${artwork.file}.webp`"
      :alt="artwork.alt"
      width="1080"
      height="720"
      decoding="async"
      @error="failed = true"
    >
    <figcaption v-if="mode !== 'thumb'" class="scene-image-caption text-muted">情境插图</figcaption>
  </figure>
</template>

<style scoped>
.scene-image {
  margin: 0;
  position: relative;
  overflow: hidden;
  background: var(--surface-muted, #e9efea);
}

.scene-image--stage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  border-radius: 0;
}

.scene-image--thumb {
  width: 100%;
  height: 100%;
  border-radius: inherit;
}

.scene-image img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: var(--scene-focal, center 35%);
  background: var(--surface-muted, #e9efea);
}

.scene-image-caption {
  position: absolute;
  top: .85rem;
  inset-inline-end: .95rem;
  z-index: 3;
  margin: 0;
  padding: .24rem .6rem;
  border-radius: 999px;
  background: rgba(16, 24, 23, 0.66);
  backdrop-filter: blur(8px);
  color: #f3f6f4;
  font-size: .74rem;
  line-height: 1.3;
  letter-spacing: .03em;
  pointer-events: none;
}
</style>
