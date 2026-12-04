<script setup lang="ts">
import ChoiceCard from './ChoiceCard.vue';
import { actionLabel, choiceDetail } from './routes.ts';
import type { Step } from './types.ts';

defineProps<{
  fork: { step: Step; index: number; picks: number[] };
  title: string;
  shortcut?: string;
}>();
defineEmits<{ choose: [step: Step, index: number, pick: number] }>();
</script>

<template>
  <section id="story-ending-alternatives" class="story-continuation story-related"
    data-part="ending-alternatives" :aria-label="title">
    <h3 class="story-continuation-title">{{ title }}</h3>
    <div class="options">
      <ChoiceCard v-for="pick in fork.picks" :key="pick" variant="choice"
        :label="actionLabel(fork.step.id, pick)" :detail="choiceDetail(fork.step.id, pick)"
        data-ending-choice :aria-keyshortcuts="shortcut" @click="$emit('choose', fork.step, fork.index, pick)" />
    </div>
  </section>
</template>
