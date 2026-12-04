<script lang="ts">
const imageUrls = import.meta.glob<string>('./assets/scenes/*.webp', {
  eager: true,
  import: 'default',
  query: '?url&no-inline',
});
</script>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { artworkSizes, artworkSrcset } from './artworkSources.ts';
import { getSceneArtwork } from './sceneVisuals.ts';

const props = withDefaults(defineProps<{
  sceneId: string;
  mode?: 'stage' | 'thumb' | 'cover';
  accented?: boolean;
  eager?: boolean;
  sizes?: string;
  ending?: boolean;
  selection?: boolean;
  packCover?: boolean;
}>(), {
  mode: 'stage',
});
const emit = defineEmits<{ settled: [] }>();

const artwork = computed(() => {
  const scene = getSceneArtwork(props.sceneId, props.ending, props.selection);
  return (props.packCover && scene?.cover) || scene;
});
const imageUrl = computed(() => artwork.value && imageUrls[`./assets/scenes/${artwork.value.file}.webp`]);
interface Frame {
  artwork: NonNullable<typeof artwork.value>;
  url: string;
  resizedFailed: boolean;
  loaded: boolean;
  replacement: boolean;
}

const frames = ref<Frame[]>([]);
const responsive = import.meta.env.PROD;
const lazy = computed(() => props.mode === 'thumb' && !props.eager);
const imageSizes = computed(() => props.sizes ?? (lazy.value ? 'auto, 100vw' : artworkSizes));

watch([artwork, imageUrl], ([nextArtwork, url]) => {
  if (!nextArtwork || !url) {
    frames.value = [];
    return;
  }

  const existing = frames.value.find(frame => frame.url === url);
  if (existing) {
    existing.artwork = nextArtwork;
    if (existing.loaded) frames.value = [existing];
    return;
  }

  const previous = props.mode === 'thumb' ? undefined : frames.value.find(frame => frame.loaded);
  const next = { artwork: nextArtwork, url, resizedFailed: false, loaded: false, replacement: !!previous };
  frames.value = previous ? [previous, next] : [next];
}, { immediate: true });

function imageSources(frame: Frame) {
  return responsive && !frame.resizedFailed
    ? artworkSrcset(frame.url, props.mode === 'thumb') : undefined;
}

function handleImageError(frame: Frame, event: Event) {
  if (frames.value.at(-1) !== frame) return;
  const image = event.currentTarget as HTMLImageElement;
  if (imageSources(frame) && image.currentSrc && image.currentSrc !== image.src) {
    frame.resizedFailed = true;
  } else {
    frames.value = [];
    emit('settled');
  }
}

async function handleImageLoad(frame: Frame, event: Event) {
  if (frame.loaded || frames.value.at(-1) !== frame) return;
  const image = event.currentTarget as HTMLImageElement;
  // Keep the visible frame in place until the replacement can paint.
  if (props.mode !== 'thumb') await image.decode().catch(() => undefined);
  if (frames.value.at(-1) !== frame || !image.complete || !image.naturalWidth) return;
  frame.loaded = true;
  frames.value = [frame];
  emit('settled');
}
</script>

<template>
  <figure
    v-for="(frame, index) in frames"
    :key="frame.url"
    class="scene-image"
    :class="[
      'scene-image--' + mode,
      { 'is-loaded': frame.loaded, 'is-accented': accented, 'is-replacement': frame.replacement,
        'is-pending': index > 0, 'is-retained': index === 0 && frames.length > 1 },
    ]"
    :data-part="mode === 'stage' && index === 0 ? 'scene-image' : undefined"
    :style="frame.artwork.focalPoint ? { '--scene-focal': frame.artwork.focalPoint } : undefined"
  >
    <!-- Set lazy loading before srcset so the browser can use the rendered width for sizes="auto". -->
    <img
      :loading="lazy ? 'lazy' : undefined"
      :sizes="responsive && !frame.resizedFailed ? imageSizes : undefined"
      :srcset="imageSources(frame)"
      :src="frame.url"
      :alt="frame.artwork.alt"
      width="1080"
      height="720"
      :fetchpriority="mode !== 'thumb' ? 'high' : undefined"
      decoding="async"
      @load="handleImageLoad(frame, $event)"
      @error="handleImageError(frame, $event)"
    >
    <figcaption v-if="mode === 'stage'" class="scene-image-caption">情境插图</figcaption>
  </figure>
</template>

<style scoped>
.scene-image {
  margin: 0;
  position: relative;
  overflow: hidden;
  background: transparent;
}

.scene-image.is-pending {
  visibility: hidden;
}

.scene-image--stage {
  position: absolute;
  inset: 0;
  width: 100%;
  height: var(--scene-art-height, 100%);
  border-radius: 0;
}

.scene-image--stage img {
  position: relative;
  z-index: 1;
}

.scene-image--cover {
  position: absolute;
  inset: 0;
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

@media (prefers-reduced-motion: no-preference) {
  .scene-image--stage.is-loaded img {
    animation: scene-ambient-drift 10s cubic-bezier(.15, .55, .28, 1) both;
  }

  .scene-image--thumb.is-accented.is-loaded img {
    animation: scene-thumb-push 4.8s cubic-bezier(.17, .45, .26, 1) both;
  }

  @keyframes scene-ambient-drift {
    from { transform: translate3d(.35%, .4%, 0) scale(1.06); }
    to { transform: translate3d(0, 0, 0) scale(1); }
  }

  @keyframes scene-thumb-push {
    from { transform: scale(1); }
    to { transform: translate3d(-.35%, -.3%, 0) scale(1.06); }
  }
}

.scene-image-caption {
  position: absolute;
  bottom: .75rem;
  inset-inline-end: clamp(.85rem, 2.5vw, 1.5rem);
  z-index: 3;
  margin: 0;
  padding: .2rem .58rem;
  border-radius: 999px;
  background: rgba(8, 15, 15, 0.42);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: rgba(242, 246, 244, 0.72);
  font-size: .7rem;
  line-height: 1.3;
  letter-spacing: .04em;
  pointer-events: none;
}

@media (max-width: 40rem) {
  .scene-image-caption {
    top: var(--scene-caption-top, 3rem);
    bottom: auto;
  }
}
</style>
