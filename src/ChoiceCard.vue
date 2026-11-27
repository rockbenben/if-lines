<script setup lang="ts">
import { ChevronRight, History } from 'lucide-vue-next';

defineProps<{
  label: string;
  detail?: string;
  handoff?: string;
  shortcut?: number;
  variant?: 'choice' | 'pack' | 'track' | 'entry';
  badge?: string;
  revisit?: boolean;
}>();
</script>

<template>
  <button class="btn option-card" :class="variant ? `option-card--${variant}` : undefined" type="button"
    :aria-keyshortcuts="shortcut?.toString()">
    <kbd v-if="shortcut" aria-hidden="true">{{ shortcut }}</kbd>
    <span class="option-body">
      <span class="option-head">
        <strong>{{ label }}</strong>
        <span v-if="badge" class="option-badge">{{ badge }}</span>
        <span v-if="revisit" class="option-visited" role="img" aria-label="已走过" title="已走过">
          <History :size="13" aria-hidden="true" />
        </span>
      </span>
      <span v-if="handoff" class="option-person">{{ handoff }}</span>
      <span v-if="detail" class="text-muted option-detail">{{ detail }}</span>
    </span>
    <span v-if="variant === 'choice'" class="option-flow-port" aria-hidden="true" />
    <ChevronRight class="option-arrow" :size="16" aria-hidden="true" />
  </button>
</template>
