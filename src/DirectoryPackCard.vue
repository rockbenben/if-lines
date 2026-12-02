<script setup lang="ts">
import { computed } from 'vue';
import DirectoryCard from './DirectoryCard.vue';
import { experiencePacks, scenes } from './data.ts';

const props = defineProps<{ id: string; matchScene?: string }>();
const packOpenings: Record<string, string> = {
  campus: '准室友和你坐同一班车，家里却想把你送到学校。',
  childcare: '产假结束要返岗。找人接手、请长辈帮忙，还是自己带？',
  college: '重修和必修课撞在一起，想转系又有资格门槛。',
};

const packCoverScenes: Record<string, string> = {
  campus: 'campusRideFromStation',
  childcare: 'grandparentsFirst',
  pickup: 'waitAtSchoolGate',
  access: 'readHandout',
  college: 'coordinateClashingRetakes',
  campusMoney: 'canteenJob',
  firstJob: 'graduateWork',
  creation: 'tryModel',
  holiday: 'holiday',
  renting: 'stayInSharedRoom',
  moveForCommute: 'walkFromCloserRoom',
  commute: 'rail',
  care: 'rehabAfterStroke',
  retirement: 'cubeRace',
  elder: 'careHomeRoom',
  goodbye: 'sortKeepsakes',
};

const pack = computed(() => experiencePacks[props.id]);
const detail = computed(() => {
  if (props.matchScene) {
    const scene = scenes[props.matchScene];
    return '包含：' + (scene.play?.title ?? scene.title);
  }
  return packOpenings[props.id] ?? pack.value.tracks.slice(0, 2).map(([, label]) => label).join(' · ');
});
</script>

<template>
  <DirectoryCard :data-pack="id" :scene-id="packCoverScenes[id] ?? pack.tracks[0][0]"
    :label="pack.title" :detail="detail" pack-cover />
</template>
