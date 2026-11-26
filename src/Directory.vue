<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { ChevronDown, Compass, Search, Shuffle, X } from 'lucide-vue-next';
import ChoiceCard from './ChoiceCard.vue';
import SimilarExperiences from './SimilarExperiences.vue';
import { entryGroups, experiencePacks, scenes } from './data.ts';
import { entries, entryById, exactEntries, findEntries, findPacks, packIds } from './directory.ts';

defineProps<{ stage: number }>();
const emit = defineEmits<{ pack: [id: string]; scene: [id: string]; stage: [index: number] }>();

const search = ref('');
const selectedPackStage = ref('');
const input = ref<HTMLInputElement>();
const archive = ref<HTMLDetailsElement>();
const query = computed(() => search.value.trim());
const matches = computed(() => query.value ? findEntries(query.value) : []);
const matchingPacks = computed(() => query.value ? findPacks(query.value, matches.value) : packIds);
const featuredIds = ['campus', 'childcare', 'college'];
const illustratedPacks = new Set(['campus', 'campusTime']);

function packStage(id: string) {
  return entryById.get(experiencePacks[id].tracks[0][0])?.stage ?? '';
}

const packStageFilters = computed(() => entryGroups
  .map(([title]) => ({
    title,
    count: packIds.filter(id => packStage(id) === title).length,
  }))
  .filter(item => item.count > 0));

const packGroups = computed(() => {
  if (query.value) return [{ title: '', ids: matchingPacks.value, featured: false }];
  if (selectedPackStage.value) {
    return [{
      title: selectedPackStage.value,
      ids: packIds.filter(id => packStage(id) === selectedPackStage.value),
      featured: false,
    }].filter(group => group.ids.length);
  }
  return [
    { title: '推荐先走这几程', ids: featuredIds, featured: true },
    ...entryGroups.map(([title]) => ({
      title,
      ids: packIds.filter(id => !featuredIds.includes(id) && packStage(id) === title),
      featured: false,
    })),
  ].filter(group => group.ids.length);
});

watch([matches, matchingPacks], ([scenes, packs]) => {
  if (query.value && scenes.length && !packs.length && archive.value) archive.value.open = true;
});

function clearSearch() {
  search.value = '';
  input.value?.focus();
}

function searchKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && !event.isComposing && search.value) {
    event.preventDefault();
    clearSearch();
  }
}

function submitSearch() {
  if (!query.value) return;
  const exact = exactEntries(query.value);
  if (exact.length === 1) {
    emit('scene', exact[0].id);
  } else if (matches.value.length + matchingPacks.value.length === 1) {
    const [entry] = matches.value;
    if (entry) emit('scene', entry.id);
    else emit('pack', matchingPacks.value[0]);
  } else if (matches.value.length && archive.value) {
    archive.value.open = true;
  }
}

function entryDetail(id: string, stageName?: string) {
  return [stageName, scenes[id].choices.length === 1 ? '亲历' : null].filter(Boolean).join(' · ');
}

function packDetail(id: string) {
  const { tracks } = experiencePacks[id];
  if (tracks.length === 1) return tracks[0][1];
  const preview = tracks.slice(0, 2).map(([, label]) => label).join(' · ');
  return tracks.length > 2 ? `${preview} 等` : preview;
}

function packBadge(id: string) {
  const { tracks } = experiencePacks[id];
  if (tracks.length > 1) return `${tracks.length} 个开局`;
  if (illustratedPacks.has(id)) return '含插图';
  return undefined;
}
</script>

<template>
  <div data-part="home" class="directory">
    <section class="directory-hero">
      <p class="hero-lead">从真实处境出发，看看有人怎么选，这一步后来又改变了什么。</p>
      <div class="search-toolbar">
        <form class="entry-search" data-part="search" role="search" @submit.prevent="submitSearch">
          <div class="search-field">
            <Search class="search-icon" :size="17" aria-hidden="true" />
            <input ref="input" v-model="search" type="search" aria-label="搜索经验包和抉择"
              placeholder="搜经验包或抉择，例如带娃、转专业" enterkeyhint="search" autocomplete="off" @keydown="searchKeydown">
            <button class="btn-icon" type="button" data-action="clear-search" aria-label="清除搜索"
              :hidden="!query" @click="clearSearch">
              <X :size="16" aria-hidden="true" />
            </button>
          </div>
        </form>
        <div class="entry-discovery" data-part="discovery" :hidden="!!query">
          <button class="btn btn-soft" type="button" data-action="random"
            @click="emit('pack', packIds[Math.floor(Math.random() * packIds.length)])">
            <Shuffle :size="15" aria-hidden="true" />
            <span>随机挑一个经验包</span>
          </button>
        </div>
      </div>
      <p class="text-muted search-status" data-part="search-status" role="status" :hidden="!query">
        {{ matchingPacks.length || matches.length
          ? '找到 ' + matchingPacks.length + ' 个经验包，' + matches.length + ' 个抉择'
          : '目录里没有找到相关经验包或抉择。' }}
      </p>
    </section>

    <div class="utility-drawers">
      <SimilarExperiences />
      <details ref="archive" class="archive-drawer drawer-card" data-part="archive" :hidden="!!query && !matches.length">
        <summary class="drawer-summary" data-part="archive-label">
          <span class="drawer-title">
            <Compass class="drawer-icon" :size="17" aria-hidden="true" />
            <span>{{ query ? '查看 ' + matches.length + ' 个抉择' : '按阶段找抉择（' + entries.length + '）' }}</span>
          </span>
          <span class="drawer-meta">
            <span v-if="!query" class="drawer-hint">直达全部单幕入口</span>
            <ChevronDown class="drawer-chevron" :size="17" aria-hidden="true" />
          </span>
        </summary>
        <div class="drawer-body">
          <div class="viz-row entry-stages" data-part="entry-stages" role="group" aria-label="人生阶段" :hidden="!!query">
            <button v-for="([name], index) in entryGroups" :key="name" class="btn stage-pill" type="button"
              :data-stage="name" :aria-pressed="index === stage" @click="emit('stage', index)">{{ name }}</button>
          </div>
          <nav class="entry-list" data-part="entry-options" aria-label="抉择入口">
            <ul data-part="search-results" aria-label="抉择搜索结果" :hidden="!matches.length">
              <li v-for="entry in matches" :key="entry.id">
                <ChoiceCard variant="entry" :data-entry="entry.id" :label="scenes[entry.id].title"
                  :detail="entryDetail(entry.id, entry.stage)" @click="emit('scene', entry.id)" />
              </li>
            </ul>
            <ul v-for="([name, ids], index) in entryGroups" :key="name" :aria-label="name"
              :data-stage-index="index" :hidden="!!query || index !== stage">
              <li v-for="id in ids" :key="id">
                <ChoiceCard variant="entry" :data-entry="id" :label="scenes[id].title"
                  :detail="entryDetail(id)" @click="emit('scene', id)" />
              </li>
            </ul>
          </nav>
        </div>
      </details>
    </div>

    <div v-if="!query" class="pack-filter-bar" role="group" aria-label="按人生阶段筛选经验包">
      <button class="filter-pill" type="button" :aria-pressed="selectedPackStage === ''"
        @click="selectedPackStage = ''">
        <span>全部</span>
        <span class="pill-count">{{ packIds.length }}</span>
      </button>
      <button v-for="item in packStageFilters" :key="item.title" class="filter-pill" type="button"
        :aria-pressed="selectedPackStage === item.title"
        @click="selectedPackStage = selectedPackStage === item.title ? '' : item.title">
        <span>{{ item.title }}</span>
        <span class="pill-count">{{ item.count }}</span>
      </button>
    </div>

    <nav data-part="packages" class="packages-nav" aria-label="人生经验包">
      <section v-for="group in packGroups" :key="group.title || 'results'" class="pack-group"
        :class="{ 'pack-group--featured': group.featured }">
        <header v-if="group.title" class="pack-group-head">
          <h3>{{ group.title }}</h3>
          <span class="text-muted pack-group-count">{{ group.ids.length }} 个经验包</span>
        </header>
        <div v-if="group.ids.length" class="pack-list" :class="{ 'pack-list--featured': group.featured }">
          <ChoiceCard v-for="id in group.ids" :key="id" variant="pack" :data-pack="id"
            :label="experiencePacks[id].title" :badge="packBadge(id)" :detail="packDetail(id)"
            @click="emit('pack', id)" />
        </div>
      </section>
    </nav>
  </div>
</template>
