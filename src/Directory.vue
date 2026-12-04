<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch, watchEffect } from 'vue';
import { ArrowDown, ArrowRight, Pause, Play, Search as SearchIcon, Shuffle, X } from '@lucide/vue';
import DirectoryCard from './DirectoryCard.vue';
import DirectoryPackCard from './DirectoryPackCard.vue';
import ExperienceSearch from './ExperienceSearch.vue';
import SceneImage from './SceneImage.vue';
import { entryGroups, scenes } from './data.ts';
import { exactEntries, exactPacks, featuredOpeningCandidates, findEntries, findPacks, openingCandidates, packIds, packStages } from './directory.ts';

const props = defineProps<{ active: boolean; seenScenes: ReadonlySet<string> }>();
const emit = defineEmits<{
  pack: [id: string, trigger: HTMLElement];
  scene: [id: string, trigger: HTMLElement];
  opening: [pack: string, scene: string, trigger: HTMLElement];
}>();

const searchText = ref('');
const selectedPackStage = ref('');
const input = ref<HTMLInputElement>();
const library = ref<HTMLElement>();
const query = computed(() => searchText.value.trim());
const matches = computed(() => query.value ? findEntries(query.value) : []);
const matchingPacks = computed(() => findPacks(query.value, matches.value));
const exactPackIds = computed(() => query.value ? exactPacks(query.value) : []);
const showAllMatches = ref(false);
const publicSearchOpen = ref(false);
const directoryEmpty = computed(() => !!query.value && !matchingPacks.value.size && !matches.value.length);

watch(query, () => {
  showAllMatches.value = false;
  publicSearchOpen.value = false;
});

function openRandomScene(trigger: HTMLElement) {
  const unseen = openingCandidates.filter(({ id }) => !props.seenScenes.has(id));
  const candidates = unseen.length ? unseen : openingCandidates;
  const { id, pack } = candidates[Math.floor(Math.random() * candidates.length)];
  emit('opening', pack, id, trigger);
}

function sampleOpenings() {
  let candidates = featuredOpeningCandidates;
  const first = candidates[Number(document.documentElement.dataset.directoryOpening)];
  const sample: ((typeof featuredOpeningCandidates)[number] & { color: string })[] = [];
  for (const color of ['amber', 'rose', 'jade']) {
    const picked = (!sample.length && first) || candidates[Math.floor(Math.random() * candidates.length)];
    if (!picked) break;
    sample.push({ ...picked, color });
    candidates = candidates.filter(item => item.stage !== picked.stage && item.pack !== picked.pack);
  }
  return sample;
}

const featured = sampleOpenings();
const rotationDelay = 6000;
const featuredIndex = ref(0);
const preview = computed(() => featured[featuredIndex.value]);
const hero = ref<HTMLElement>();
const rotating = ref(false);
const heroVisible = ref(false);
const pageVisible = ref(true);
const pointerInside = ref(false);
const rotationRunning = computed(() => props.active && featured.length > 1 && rotating.value
  && heroVisible.value && pageVisible.value && !pointerInside.value);
let motionPreference: MediaQueryList | undefined;

function pauseForReducedMotion(event: MediaQueryListEvent) {
  if (event.matches) rotating.value = false;
}

function syncPageVisibility() {
  pageVisible.value = document.visibilityState === 'visible';
}

onMounted(() => {
  motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  rotating.value = !motionPreference.matches;
  syncPageVisibility();
  motionPreference.addEventListener('change', pauseForReducedMotion);
  document.addEventListener('visibilitychange', syncPageVisibility);
});

onUnmounted(() => {
  motionPreference?.removeEventListener('change', pauseForReducedMotion);
  document.removeEventListener('visibilitychange', syncPageVisibility);
});

watch(hero, (element, _, onCleanup) => {
  heroVisible.value = false;
  pointerInside.value = false;
  if (!element) return;
  if (typeof IntersectionObserver === 'undefined') {
    heroVisible.value = true;
    return;
  }
  const observer = new IntersectionObserver(([entry]) => {
    heroVisible.value = entry.intersectionRatio >= .2;
  }, { threshold: .2 });
  observer.observe(element);
  onCleanup(() => observer.disconnect());
}, { flush: 'post' });

watchEffect(onCleanup => {
  if (!rotationRunning.value) return;
  const next = (featuredIndex.value + 1) % featured.length;
  const timer = window.setTimeout(() => {
    featuredIndex.value = next;
  }, rotationDelay);
  onCleanup(() => window.clearTimeout(timer));
});

function pauseOnKeyboardEntry(event: FocusEvent) {
  if (!(event.target instanceof HTMLElement) || !event.target.matches(':focus-visible')) return;
  if (event.relatedTarget instanceof Node && hero.value?.contains(event.relatedTarget)) return;
  rotating.value = false;
}
const packsByStage = entryGroups
  .map(([title]) => ({
    title,
    ids: packIds.filter(id => packStages.get(id)?.includes(title)),
  }))
  .filter(group => group.ids.length > 0);

const packGroups = computed(() => {
  if (query.value) {
    const ids = [...matchingPacks.value.keys()].filter(id => !exactPackIds.value.includes(id));
    return ids.length ? [{ title: '', ids }] : [];
  }
  if (selectedPackStage.value) {
    return packsByStage.filter(group => group.title === selectedPackStage.value);
  }
  return entryGroups.map(([title]) => ({
    title,
    ids: packIds.filter(id => packStages.get(id)?.[0] === title),
  })).filter(group => group.ids.length);
});

function browseLibrary() {
  library.value?.scrollIntoView({ block: 'start' });
  focusLibrary();
}

function focusLibrary() {
  library.value?.focus({ preventScroll: true });
}

function focusSearch() {
  browseLibrary();
  input.value?.focus();
}

defineExpose({ focusLibrary, focusSearch });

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
  if (!query.value || !input.value) return;
  const exact = exactEntries(query.value);
  const packs = exactPackIds.value;
  if (exact.length === 1) {
    emit('scene', exact[0].id, input.value);
  } else if (!exact.length && packs.length === 1) {
    emit('pack', packs[0], input.value);
  } else if (matches.value.length + matchingPacks.value.size === 1) {
    const [entry] = matches.value;
    if (entry) emit('scene', entry.id, input.value);
    else emit('pack', [...matchingPacks.value.keys()][0], input.value);
  }
}

</script>

<template>
  <div data-part="home" class="directory">
    <section v-if="active" ref="hero" class="directory-hero" :data-tone="preview.color"
      aria-labelledby="directory-title" data-part="directory-hero"
      :class="{ 'is-rotating': rotationRunning }"
      :style="{ '--preview-duration': rotationDelay + 'ms' }"
      @pointerenter="pointerInside = $event.pointerType !== 'touch'" @pointerleave="pointerInside = false"
      @focusin="pauseOnKeyboardEntry">
      <div class="directory-shot">
        <Transition name="directory-shot">
          <SceneImage :key="preview.id" :scene-id="preview.id" mode="cover" />
        </Transition>
      </div>
      <div class="directory-light" aria-hidden="true"></div>
      <div class="directory-hero-content">
        <div class="directory-intro">
          <p class="directory-intro-kicker">真实亲历 · 由你走一遍</p>
          <slot name="heading" />
          <div class="directory-preview" :aria-live="rotationRunning ? 'off' : 'polite'">
            <div v-for="(frame, index) in featured" :key="frame.id" class="directory-preview-caption"
              :class="{ 'is-current': featuredIndex === index }">
              <h3>{{ scenes[frame.id].play?.title ?? scenes[frame.id].title }}</h3>
              <p>{{ scenes[frame.id].text.split('\n')[0] }}</p>
            </div>
          </div>
          <div class="directory-hero-actions">
            <button class="btn directory-enter" type="button" data-action="enter-featured"
              @click="emit('opening', preview.pack, preview.id, $event.currentTarget as HTMLElement)">
              走进这一幕 <ArrowRight :size="18" aria-hidden="true" />
            </button>
            <button class="btn directory-random" type="button" data-action="random"
              @click="openRandomScene($event.currentTarget as HTMLElement)">
              <Shuffle :size="16" aria-hidden="true" /> 随机走一段
            </button>
          </div>
        </div>
        <div class="directory-filmstrip" role="group" aria-label="预览真实经历">
          <button v-for="(frame, index) in featured" :key="frame.id" class="directory-frame" type="button"
            :aria-pressed="featuredIndex === index" :data-preview="frame.id" @click="featuredIndex = index">
            <SceneImage :scene-id="frame.id" mode="thumb" sizes="(max-width: 49rem) calc(33.33vw - 1rem), min(15vw, 12rem)"
              eager aria-hidden="true" />
            <span>{{ frame.stage }}</span>
            <i v-if="rotationRunning && featuredIndex === index" class="directory-frame-progress" aria-hidden="true"></i>
          </button>
        </div>
      </div>
      <div class="directory-hero-footer">
        <button type="button" @click="browseLibrary">浏览全部经历 <ArrowDown :size="13" aria-hidden="true" /></button>
        <div class="directory-hero-tools">
          <button v-if="featured.length > 1" type="button" data-action="toggle-preview-rotation"
            @click="rotating = !rotating">
            <Pause v-if="rotating" :size="14" aria-hidden="true" />
            <Play v-else :size="14" aria-hidden="true" />
            {{ rotating ? '暂停轮播' : '播放轮播' }}
          </button>
          <span>情境插图</span>
        </div>
      </div>
    </section>

    <section id="directory-library" class="directory-library" :class="{ 'is-public-search': publicSearchOpen }"
      aria-labelledby="directory-library-title">
      <div class="directory-library-heading">
        <h3 id="directory-library-title" ref="library" tabindex="-1">浏览真实经历</h3>
        <span>封面为情境插图</span>
      </div>
      <search class="entry-search-landmark" data-part="search">
        <form class="entry-search" @submit.prevent="submitSearch">
          <label for="directory-search" class="visually-hidden">搜索经验包和抉择</label>
          <div class="search-field">
            <SearchIcon class="search-icon" :size="17" aria-hidden="true" />
            <input id="directory-search" ref="input" v-model="searchText" type="search"
              placeholder="搜带娃、转专业等关键词" enterkeyhint="search" autocomplete="off" @keydown="searchKeydown">
            <button class="btn-icon" type="button" data-action="clear-search" aria-label="清除搜索"
              :hidden="!searchText" @click="clearSearch">
              <X :size="16" aria-hidden="true" />
            </button>
          </div>
        </form>
      </search>
      <p class="text-muted search-status" :class="{ 'is-empty': directoryEmpty }" data-part="search-status"
        role="status" :hidden="!query || publicSearchOpen">
        {{ matchingPacks.size || matches.length
          ? '找到 ' + matchingPacks.size + ' 个经验包，' + matches.length + ' 个抉择'
          : '目录里没有找到相关经验包或抉择。' }}
      </p>
      <ExperienceSearch v-model:expanded="publicSearchOpen" :active="active" :query="query" :directory-empty="directoryEmpty" />
    </section>

    <template v-if="!publicSearchOpen">
      <nav v-if="exactPackIds.length" aria-label="同名经验包" class="packages-nav">
        <h3 class="directory-result-title">同名经验包</h3>
        <div class="pack-list">
          <DirectoryPackCard v-for="id in exactPackIds" :id="id" :key="id"
            @click="emit('pack', id, $event.currentTarget as HTMLElement)" />
        </div>
      </nav>
      <nav v-if="query && matches.length" class="entry-list" aria-label="单个抉择">
        <header class="directory-matches-head">
          <h3 class="directory-result-title">相关情境</h3>
          <button v-if="matches.length > 3" type="button" class="btn-link" aria-controls="directory-scenes"
            :aria-expanded="showAllMatches" @click="showAllMatches = !showAllMatches">
            {{ showAllMatches ? '收起至 3 个情境' : '查看全部 ' + matches.length + ' 个情境' }}
          </button>
        </header>
        <ul id="directory-scenes" data-part="search-results">
          <li v-for="entry in (showAllMatches ? matches : matches.slice(0, 3))" :key="entry.id">
            <DirectoryCard class="directory-story-card--compact" :data-entry="entry.id" :scene-id="entry.id"
              :label="scenes[entry.id].play?.title ?? scenes[entry.id].title" :detail="entry.condition ?? entry.stage"
              @click="emit('scene', entry.id, $event.currentTarget as HTMLElement)" />
          </li>
        </ul>
      </nav>
      <div v-if="!query" class="directory-filters" role="group" aria-label="按人生阶段筛选经验包">
        <button class="filter-pill" type="button" :aria-pressed="selectedPackStage === ''"
          @click="selectedPackStage = ''">全部</button>
        <button v-for="item in packsByStage" :key="item.title" class="filter-pill" type="button"
          :aria-pressed="selectedPackStage === item.title"
          @click="selectedPackStage = selectedPackStage === item.title ? '' : item.title">{{ item.title }}</button>
      </div>

      <nav v-if="packGroups.length" data-part="packages" class="packages-nav"
        aria-label="人生经验包">
        <h3 v-if="query" class="directory-result-title">经验包</h3>
        <section v-for="group in packGroups" :key="group.title || 'results'" class="pack-group">
          <header v-if="group.title" class="pack-group-head">
            <h3>{{ group.title }}</h3>
          </header>
          <div v-if="group.ids.length" class="pack-list">
            <DirectoryPackCard v-for="id in group.ids" :id="id" :key="id" :match-scene="matchingPacks.get(id)"
              @click="emit('pack', id, $event.currentTarget as HTMLElement)" />
          </div>
        </section>
      </nav>
    </template>
  </div>
</template>
