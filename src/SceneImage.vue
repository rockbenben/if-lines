<script lang="ts">
const descriptions: Record<string, string> = {
  firstCampusTrip: '家人和新生在门口看手机，旁边放着准备带走的行李。',
  campusRideFromStation: '一位新生拉着行李箱，在宽阔的高铁站出站大厅张望。',
  askCampusDirections: '放下行李后，新生和哥哥在两栋宿舍楼之间的岔路口停下。',
  uninstallCollegeGames: '宿舍窗外天已黑，一名学生坐在电脑前，桌上放着手机和课本。',
};
</script>

<script setup lang="ts">
import { computed, ref } from 'vue';

const props = defineProps<{ sceneId: string }>();

const file = computed(() => props.sceneId === 'askCampusDirections' ? 'askCampusDirections-brothers' : props.sceneId);
const failed = ref(false);
</script>

<template>
  <figure v-if="Object.hasOwn(descriptions, sceneId) && !failed" class="scene-image" data-part="scene-image">
    <img :src="`./scenes/${file}.webp`" :alt="descriptions[sceneId]" width="1080" height="720"
      decoding="async" @error="failed = true">
    <figcaption class="text-muted">情境插图</figcaption>
  </figure>
</template>

<style scoped>
.scene-image {
  margin: .9rem 0 1rem;
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-md, .5rem);
  background: var(--surface-muted, #e9efea);
}

.scene-image img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 16 / 9;
  object-fit: cover;
  object-position: center 35%;
  background: var(--surface-muted, #e9efea);
}

.scene-image figcaption {
  margin: 0;
  padding: .22rem .55rem;
  font-size: .75rem;
  line-height: 1.3;
  letter-spacing: .02em;
  text-align: end;
}
</style>
