<script setup lang="ts">
import { computed, ref } from 'vue';
import { Search as SearchIcon, Shuffle, X } from '@lucide/vue';
import ChoiceCard from './ChoiceCard.vue';
import { entryGroups, experiencePacks, scenes } from './data.ts';
import { exactEntries, findEntries, findPacks, packIds, packStages } from './directory.ts';

const emit = defineEmits<{ pack: [id: string]; scene: [id: string] }>();

const searchText = ref('');
const selectedPackStage = ref('');
const input = ref<HTMLInputElement>();
const query = computed(() => searchText.value.trim());
const matches = computed(() => query.value ? findEntries(query.value) : []);
const matchingPacks = computed(() => query.value ? findPacks(query.value, matches.value) : packIds);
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
  searchText.value = '';
  input.value?.focus();
}

function searchKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && !event.isComposing && event.keyCode !== 229 && searchText.value) {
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
      <search class="entry-search-landmark" data-part="search">
        <form class="entry-search" @submit.prevent="submitSearch">
          <label for="directory-search" class="visually-hidden">搜索经验包和抉择</label>
          <div class="search-field">
            <SearchIcon class="search-icon" :size="17" aria-hidden="true" />
            <input id="directory-search" ref="input" v-model="searchText" type="search"
              placeholder="搜带娃、转专业等关键词" enterkeyhint="search" autocomplete="off" @keydown="searchKeydown">
            <button class="btn-icon search-random" type="button" data-action="random"
              aria-label="随机挑一个经验包" title="随机挑一个经验包" :hidden="!!query"
              @click="emit('pack', packIds[Math.floor(Math.random() * packIds.length)])">
              <Shuffle :size="16" aria-hidden="true" />
            </button>
            <button class="btn-icon" type="button" data-action="clear-search" aria-label="清除搜索"
              :hidden="!query" @click="clearSearch">
              <X :size="16" aria-hidden="true" />
            </button>
          </div>
        </form>
      </search>
      <p class="text-muted search-status" data-part="search-status" role="status" :hidden="!query">
        {{ matchingPacks.length || matches.length
          ? '找到 ' + matchingPacks.length + ' 个经验包，' + matches.length + ' 个抉择'
          : '目录里没有找到相关经验包或抉择。试试更短的关键词，如「转专业」。' }}
      </p>
    </section>

    <div v-if="!query" class="directory-filters" role="group" aria-label="按人生阶段筛选经验包">
      <button class="filter-pill" type="button" :aria-pressed="selectedPackStage === ''"
        @click="selectedPackStage = ''">全部</button>
      <button v-for="item in packsByStage" :key="item.title" class="filter-pill" type="button"
        :aria-pressed="selectedPackStage === item.title"
        @click="selectedPackStage = selectedPackStage === item.title ? '' : item.title">{{ item.title }}</button>
    </div>

    <nav v-if="!query || matchingPacks.length" data-part="packages" class="packages-nav"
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
    <nav v-if="query && matches.length" class="entry-list" aria-label="单个抉择">
      <h3 class="directory-result-title">相关情境</h3>
      <ul data-part="search-results">
        <li v-for="entry in matches" :key="entry.id">
          <ChoiceCard variant="entry" :data-entry="entry.id" :label="scenes[entry.id].play?.title ?? scenes[entry.id].title"
            :detail="entry.condition ?? entry.stage" @click="emit('scene', entry.id)" />
        </li>
      </ul>
    </nav>
  </div>
</template>
