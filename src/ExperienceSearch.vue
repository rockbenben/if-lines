<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ChevronDown, KeyRound, Search } from '@lucide/vue';
import { credentialStorageKey, readCredential, saveCredential, sourceSite, zhihuSearch } from './experienceSearch.ts';
import SearchSourceCard from './SearchSourceCard.vue';
import type { PublicExperience, SearchSource } from '../shared/zhihu-search.mjs';

const props = defineProps<{ active: boolean; query: string; directoryEmpty: boolean }>();
const expanded = defineModel<boolean>('expanded', { required: true });
const credentialOpen = ref(false);
let savedSecret = readCredential();
const secret = ref(savedSecret);
const credentialInput = ref<HTMLInputElement>();
const credentialMessage = ref('');
const situation = ref('');
const pending = ref(false);
const message = ref('');
const records = ref<PublicExperience[]>([]);
const sources = ref<SearchSource[]>([]);
const recordHeading = computed(() => records.value.length ? '公开亲历（' + records.value.length + ' 段）' : '');
const sourceHeading = computed(() => sources.value.length ? '搜索来源（' + sources.value.length + ' 条）' : '');
let lastDirectoryQuery = '';
let current: AbortController | undefined;

function cancelSearch() {
  if (!current) return;
  current.abort();
  current = undefined;
  pending.value = false;
  message.value = '搜索已取消。';
}

function resetResults() {
  cancelSearch();
  records.value = [];
  sources.value = [];
  message.value = '';
}

watch([situation, secret], resetResults, { flush: 'sync' });
watch(secret, () => { credentialMessage.value = ''; }, { flush: 'sync' });
watch(() => expanded.value && props.active, visible => {
  if (visible) return;
  cancelSearch();
  credentialOpen.value = false;
});

function syncCredential(event: StorageEvent) {
  if ((event.key !== credentialStorageKey && event.key !== null) || event.storageArea !== localStorage) return;
  const latest = readCredential();
  // Only tabs using the saved value should follow changes from another tab.
  if (secret.value === savedSecret) secret.value = latest;
  savedSecret = latest;
}

onMounted(() => window.addEventListener('storage', syncCredential));
onBeforeUnmount(() => {
  window.removeEventListener('storage', syncCredential);
  cancelSearch();
});

function storeCredential(value: string) {
  secret.value = value.trim();
  try {
    saveCredential(secret.value);
    savedSecret = secret.value;
    credentialMessage.value = secret.value ? '知乎凭证已保存到此浏览器。' : '知乎凭证已清除。';
  } catch {
    credentialMessage.value = secret.value ? '浏览器未允许保存，本页仍可使用。' : '已清空本页凭证。浏览器存储暂时无法访问。';
  }
}

function togglePanel() {
  if (expanded.value) {
    expanded.value = false;
    return;
  }
  expanded.value = true;
  const newDirectoryQuery = props.query !== lastDirectoryQuery;
  if (props.query && (props.directoryEmpty || newDirectoryQuery)) {
    situation.value = props.query.slice(0, 600);
  }
  lastDirectoryQuery = props.query;
  if (!secret.value) credentialOpen.value = true;
}

async function submit() {
  if (pending.value) return;
  resetResults();
  const query = situation.value.trim();
  if (!query) {
    message.value = '请输入处境或关键词。';
    return;
  }
  if (!secret.value) {
    credentialOpen.value = true;
    credentialMessage.value = '请先填入你的知乎 Access Secret。';
    await nextTick();
    credentialInput.value?.focus();
    return;
  }

  const controller = new AbortController();
  current = controller;
  pending.value = true;
  message.value = '正在搜索…';
  const timer = window.setTimeout(() => controller.abort(), 45000);
  try {
    const result = await zhihuSearch(secret.value).searchPublicExperiences(query, controller.signal);
    if (current !== controller) return;
    records.value = result.experiences;
    sources.value = result.sources;
    message.value = '';
    if (!sources.value.length) {
      message.value = '没有找到相关来源，可以换个关键词。';
    } else if (result.summaryUnavailable) {
      message.value = '暂时无法整理亲历，已显示原始搜索来源。';
    } else if (query.length >= 8 && !records.value.length) {
      message.value = '本次没有找到能核对处境和行动的亲历。';
    }
    if (result.partial) message.value += '部分来源暂时不可用。';
  } catch (error) {
    if (current !== controller) return;
    const code = error instanceof Error && 'code' in error ? error.code : '';
    if (controller.signal.aborted || (error instanceof Error && error.name === 'TimeoutError')) message.value = '搜索超时，请稍后重试。';
    else if (code === 'auth') message.value = '知乎凭证无效或已过期，请更新 Access Secret。';
    else if (code === 'busy') message.value = '知乎请求受限，请检查额度或稍后再试。';
    else if (error instanceof TypeError) message.value = '浏览器未能连接知乎开放平台，请检查网络和跨域访问。';
    else message.value = '知乎暂未返回可用结果，请稍后重试或换个关键词。';
  } finally {
    window.clearTimeout(timer);
    if (current === controller) {
      current = undefined;
      pending.value = false;
    }
  }
}
</script>

<template>
  <div class="experience-search">
    <button class="btn-link search-toggle" type="button" :aria-expanded="expanded" aria-controls="experience-search-panel" @click="togglePanel">
      <Search :size="16" aria-hidden="true" />
      {{ expanded ? '返回目录' : directoryEmpty ? '用这句话找公开经历' : '找公开经历' }}
      <ChevronDown :size="14" aria-hidden="true" />
    </button>
    <button class="btn-link" type="button" :aria-expanded="credentialOpen" aria-controls="zhihu-credential" @click="credentialOpen = !credentialOpen">
      <KeyRound :size="16" aria-hidden="true" /> 知乎凭证
    </button>
    <form v-if="credentialOpen" id="zhihu-credential" class="experience-form" @submit.prevent="storeCredential(secret)">
      <label class="search-label">知乎 Access Secret
        <input ref="credentialInput" v-model.trim="secret" type="password" required autocomplete="off" spellcheck="false">
      </label>
      <p>凭证仅发往知乎开放平台。可临时使用，或保存后下次继续用。<a href="https://developer.zhihu.com/profile" target="_blank" rel="noopener noreferrer">获取凭证</a></p>
      <div class="viz-row">
        <button class="btn" type="submit">保存到此浏览器</button>
        <button class="btn-link" type="button" @click="storeCredential('')">清除凭证</button>
      </div>
      <p v-if="credentialMessage" role="status">{{ credentialMessage }}</p>
    </form>
    <div v-show="expanded" id="experience-search-panel">
      <form v-if="expanded" class="experience-form" @submit.prevent="submit">
        <label class="search-label">描述处境或输入关键词
          <textarea v-model="situation" rows="2" required maxlength="600"
            placeholder="比如：想辞职照顾父母，但家里还需要我的收入。"></textarea>
        </label>
        <div class="viz-row">
          <button class="btn btn-primary" type="submit" :disabled="pending">{{ pending ? '搜索中…' : '开始搜索' }}</button>
          <button v-if="pending" class="btn" type="button" @click="cancelSearch">取消搜索</button>
        </div>
      </form>
      <p class="search-feedback" role="status"><span class="visually-hidden">{{ recordHeading || sourceHeading }}</span>{{ message }}</p>
      <h4 v-if="recordHeading" class="result-heading">{{ recordHeading }}</h4>
      <article v-for="record in records" :key="record.url" class="public-experience">
        <h5><a :href="record.url" target="_blank" rel="noopener noreferrer">{{ record.title }}</a></h5>
        <p>{{ record.author || '作者未识别' }} · {{ sourceSite(record.url) }}</p>
        <dl>
          <dt>当时的处境</dt><dd>{{ record.situation }}</dd>
          <dt>做过的事</dt><dd><strong>{{ record.action }}</strong></dd>
          <dt>后续</dt><dd>{{ record.outcome ?? '本次未能从摘要中核实后续。' }}</dd>
        </dl>
      </article>
      <component :is="records.length ? 'details' : 'section'" v-if="sourceHeading" class="search-sources">
        <summary v-if="records.length">查看{{ sourceHeading }}</summary>
        <h4 v-else class="result-heading">{{ sourceHeading }}</h4>
        <SearchSourceCard v-for="source in sources" :key="source.url" :source="source" :query="situation" />
      </component>
    </div>
  </div>
</template>

<style scoped>
.experience-search { grid-column: 1 / -1; min-width: 0; }
.search-toggle { color: var(--accent); min-height: 44px; }
.search-toggle[aria-expanded="true"] svg:last-child { transform: rotate(180deg); }
.experience-form { display: grid; gap: .75rem; padding-block: .6rem; border-top: 1px solid var(--border); }
.search-label { display: grid; gap: .25rem; font-weight: 600; }
.search-label :is(input, textarea) {
  width: 100%; min-width: 0; padding: .6rem; border-radius: var(--radius-sm); border: 1px solid var(--border);
  background: var(--surface); color: var(--ink); font: inherit; font-weight: 400;
}
.search-label textarea { resize: vertical; }
.experience-form p, .search-feedback, .public-experience p { margin: 0; font-size: .88rem; color: var(--ink-muted); }
.search-feedback { margin-block-start: .6rem; }
.result-heading { margin: 1rem 0 .35rem; font-size: 1.05rem; }
.search-sources > summary { padding-block: .65rem; color: var(--accent); cursor: pointer; }
.public-experience { padding-block: .75rem; border-top: 1px solid var(--border); overflow-wrap: anywhere; }
.public-experience h5 { margin: 0; font-size: 1rem; }
.public-experience a { color: var(--accent); }
.public-experience dl { display: grid; grid-template-columns: auto 1fr; gap: .25rem .8rem; margin: .6rem 0 0; }
.public-experience dt { font-weight: 600; }
.public-experience dd { margin: 0; }
</style>
