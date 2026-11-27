<script setup lang="ts">
import { computed, ref } from 'vue';
import { Search, Shuffle, X } from '@lucide/vue';
import ChoiceCard from './ChoiceCard.vue';
import SimilarExperiences from './SimilarExperiences.vue';
import { entryGroups, experiencePacks, scenes } from './data.ts';
import { exactEntries, findEntries, findPacks, packIds, packStages } from './directory.ts';

const props = defineProps<{ stage: number }>();
const emit = defineEmits<{ pack: [id: string]; scene: [id: string]; stage: [index: number] }>();

const search = ref('');
const view = ref<'packs' | 'scenes'>('packs');
const selectedPackStage = ref('');
const input = ref<HTMLInputElement>();
const query = computed(() => search.value.trim());
const matches = computed(() => query.value ? findEntries(query.value) : []);
const matchingPacks = computed(() => query.value ? findPacks(query.value, matches.value) : packIds);
const visibleEntries = computed(() => {
  if (query.value) return matches.value;
  const [stage, ids] = entryGroups[props.stage];
  return ids.map(id => ({ id, stage }));
});
const featuredIds = ['campus', 'childcare', 'college'];
const packOpenings: Record<string, string> = {
  campus: '准室友和你坐同一班车，家里却想把你送到学校。',
  childcare: '产假结束要返岗。找人接手、请长辈帮忙，还是自己带？',
  college: '重修和必修课撞在一起，想转系又有资格门槛。',
};

const packsByStage = entryGroups
  .map(([title]) => ({
    title,
    ids: packIds.filter(id => packStages.get(id)?.includes(title)),
  }))
  .filter(group => group.ids.length > 0);

const packGroups = computed(() => {
  if (query.value) return [{ title: '', ids: matchingPacks.value, featured: false }];
  if (selectedPackStage.value) {
    return packsByStage.filter(group => group.title === selectedPackStage.value)
      .map(group => ({ ...group, featured: false }));
  }
  return [
    { title: '推荐先走这几程', ids: featuredIds, featured: true },
    ...entryGroups.map(([title]) => ({
      title,
      ids: packIds.filter(id => !featuredIds.includes(id) && packStages.get(id)?.[0] === title),
      featured: false,
    })),
  ].filter(group => group.ids.length);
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
  }
}

function packDetail(id: string) {
  return packOpenings[id] ?? experiencePacks[id].tracks.slice(0, 2).map(([, label]) => label).join(' · ');
}
</script>

<template>
  <div data-part="home" class="directory">
    <section class="directory-hero">
      <div class="search-toolbar">
        <form class="entry-search" data-part="search" role="search" @submit.prevent="submitSearch">
          <div class="search-field">
            <Search class="search-icon" :size="17" aria-hidden="true" />
            <input ref="input" v-model="search" type="search" aria-label="搜索经验包和抉择"
              placeholder="搜带娃、转专业等关键词" enterkeyhint="search" autocomplete="off" @keydown="searchKeydown">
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
          : '目录里没有找到相关经验包或抉择。试试更短的关键词，如「转专业」。' }}
      </p>
    </section>

    <SimilarExperiences />

    <div v-if="!query" class="directory-controls">
      <div class="directory-views" role="group" aria-label="目录浏览方式">
        <button class="btn" type="button" :aria-pressed="view === 'packs'" @click="view = 'packs'">经验包</button>
        <button class="btn" type="button" :aria-pressed="view === 'scenes'" @click="view = 'scenes'">单个抉择</button>
      </div>

      <div v-if="view === 'packs'" class="directory-filters" role="group" aria-label="按人生阶段筛选经验包">
        <button class="filter-pill" type="button" :aria-pressed="selectedPackStage === ''"
          @click="selectedPackStage = ''">
          <span>全部</span>
          <span class="pill-count">{{ packIds.length }}</span>
        </button>
        <button v-for="item in packsByStage" :key="item.title" class="filter-pill" type="button"
          :aria-pressed="selectedPackStage === item.title"
          @click="selectedPackStage = selectedPackStage === item.title ? '' : item.title">
          <span>{{ item.title }}</span>
          <span class="pill-count">{{ item.ids.length }}</span>
        </button>
      </div>
      <div v-else class="directory-filters" role="group" aria-label="按人生阶段筛选单个抉择">
        <button v-for="([name], index) in entryGroups" :key="name" class="filter-pill" type="button"
          :data-stage="name" :aria-pressed="index === stage" @click="emit('stage', index)">{{ name }}</button>
      </div>
    </div>

    <nav v-if="query ? matchingPacks.length : view === 'packs'" data-part="packages" class="packages-nav"
      aria-label="人生经验包">
      <h3 v-if="query" class="directory-result-title">经验包</h3>
      <section v-for="group in packGroups" :key="group.title || 'results'" class="pack-group"
        :class="{ 'pack-group--featured': group.featured }">
        <header v-if="group.title" class="pack-group-head">
          <h3>{{ group.title }}</h3>
        </header>
        <div v-if="group.ids.length" class="pack-list" :class="{ 'pack-list--featured': group.featured }">
          <ChoiceCard v-for="id in group.ids" :key="id" variant="pack" :data-pack="id"
            :label="experiencePacks[id].title" :detail="packDetail(id)"
            @click="emit('pack', id)" />
        </div>
      </section>
    </nav>
    <nav v-if="query ? matches.length : view === 'scenes'" class="entry-list" aria-label="单个抉择">
      <h3 v-if="query" class="directory-result-title">单个抉择</h3>
      <ul :data-part="query ? 'search-results' : 'entry-options'">
        <li v-for="entry in visibleEntries" :key="entry.id">
          <ChoiceCard variant="entry" :data-entry="entry.id" :label="scenes[entry.id].play?.title ?? scenes[entry.id].title"
            :detail="query ? entry.stage : undefined" @click="emit('scene', entry.id)" />
        </li>
      </ul>
    </nav>
  </div>
</template>
