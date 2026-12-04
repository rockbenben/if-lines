<script setup lang="ts">
import { ArrowRight, History } from '@lucide/vue';
import SceneImage from './SceneImage.vue';
import type { ScenePerspective } from './types.ts';

defineProps<{ profiles: (ScenePerspective & { person: string; revisit: boolean })[] }>();
defineEmits<{ select: [person: string] }>();
</script>

<template>
  <section class="perspectives" aria-labelledby="perspective-prompt" data-part="perspectives">
    <p id="perspective-prompt">你想先跟谁走？</p>
    <div class="perspective-list">
      <div v-for="(profile, index) in profiles" :key="profile.person" class="perspective-card">
        <SceneImage :scene-id="profile.artwork" mode="cover" sizes="(max-width: 600px) 95vw, 420px" />
        <button type="button" :aria-keyshortcuts="String(index + 1)" @click="$emit('select', profile.person)">
          <span class="perspective-setting">{{ profile.setting }}</span>
          <strong>{{ profile.name }}
            <History v-if="profile.revisit" :size="16" role="img" aria-label="已走过" />
          </strong>
          <span class="perspective-teaser">{{ profile.teaser }}</span>
          <ArrowRight class="perspective-arrow" :size="20" aria-hidden="true" />
        </button>
      </div>
    </div>
    <small class="perspective-caption">情境插图</small>
  </section>
</template>

<style scoped>
.perspective-list {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(.6rem, 1.8vw, 1rem);
}

@media (min-width: 900px) {
  .perspective-list:has(> :nth-child(3)) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .perspective-list:has(> :nth-child(3)) .perspective-card strong { font-size: 1.35rem; }
}
.perspective-card {
  position: relative;
  isolation: isolate;
  border-radius: var(--radius-md);
  background: #1c3331;
}
.perspective-card :deep(figure) { border-radius: inherit; }
.perspective-card button {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: flex-start;
  width: 100%;
  min-height: clamp(14rem, 32dvh, 19rem);
  padding: 1.25rem 2.7rem 1.25rem 1.25rem;
  text-align: start;
  color: #fff;
  background: linear-gradient(180deg, transparent 15%, rgb(5 15 15 / 40%) 45%, rgb(5 15 15 / 96%) 100%);
  border: 1px solid rgb(228 244 235 / 30%);
  border-radius: inherit;
  cursor: pointer;
}
.perspective-card button:is(:hover, :focus-visible) { border-color: #f1d19f; }
.perspective-setting { font-size: .85rem; color: #f5dbb5; }
.perspective-card strong { display: flex; align-items: center; gap: .45rem; font: 650 1.65rem/1.55 var(--font-sans); }
.perspective-teaser { font-size: .94rem; line-height: 1.55; }
.perspective-arrow { position: absolute; inset-inline-end: 1rem; bottom: 1.35rem; }
.perspective-caption { display: block; margin-top: .4rem; text-align: end; color: #b6c4bd; }
@media (max-width: 600px) {
  .perspective-list { grid-template-columns: 1fr; }
  .perspective-card button { min-height: clamp(9rem, 23dvh, 13rem); padding: .85rem 2.5rem .85rem 1rem; }
  .perspective-list:has(> :nth-child(3)) .perspective-card button { min-height: clamp(7.5rem, 16dvh, 9.5rem); }
  .perspective-card strong { font-size: 1.4rem; }
}
</style>
