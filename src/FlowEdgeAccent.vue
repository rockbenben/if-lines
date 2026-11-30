<script setup lang="ts">
defineProps<{ path: string }>();
</script>

<template>
  <g class="flow-edge-accent" :style="{ '--edge-path': `path('${path}')` }">
    <path class="flow-edge-accent-trail" :d="path" pathLength="1" />
    <circle class="flow-edge-accent-head" r="3.6" />
    <circle class="flow-edge-accent-echo" r="2.1" />
  </g>
</template>
