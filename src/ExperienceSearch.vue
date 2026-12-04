<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { ArrowUpRight, ChevronDown, Eye, EyeOff, KeyRound, LoaderCircle, Search } from '@lucide/vue';
import { credentialStorageKey, readCredential, saveCredential, sourceSite, zhihuSearch } from './experienceSearch.ts';
import SearchSourceCard from './SearchSourceCard.vue';
import { preparePublicSearchQuery } from '../shared/zhihu-search.mjs';
import type { PublicExperience, SearchSource, SearchStage } from '../shared/zhihu-search.mjs';

const props = defineProps<{ active: boolean; query: string; directoryEmpty: boolean }>();
const expanded = defineModel<boolean>('expanded', { required: true });
const credentialOpen = ref(false);
const savedSecret = ref(readCredential());
const secret = ref(savedSecret.value);
const showSecret = ref(false);
const credentialInput = ref<HTMLInputElement>();
const situationInput = ref<HTMLTextAreaElement>();
const credentialMessage = ref('');
const situation = ref('');
const submittedQuery = ref('');
const pending = ref(false);
const message = ref('');
const statusTone = ref<'' | 'loading' | 'info' | 'warning' | 'error'>('');
const records = ref<PublicExperience[]>([]);
const sources = ref<SearchSource[]>([]);
const recordHeading = computed(() => records.value.length ? '公开亲历（' + records.value.length + ' 段）' : '');
const sourceHeading = computed(() => sources.value.length ? '搜索来源（' + sources.value.length + ' 条）' : '');
const credentialState = computed<'saved' | 'temporary' | 'empty'>(() =>
  !secret.value ? 'empty' : secret.value === savedSecret.value ? 'saved' : 'temporary');
const credentialStatusLabel = computed(() =>
  credentialState.value === 'saved' ? '已保存' : credentialState.value === 'temporary' ? '仅本页使用' : '未填写');
const preparedQuery = computed(() => preparePublicSearchQuery(situation.value));
const modeHint = computed(() =>
  preparedQuery.value.describeSituation
    ? '处境模式：提炼检索词并核对公开亲历'
    : '关键词模式：直查知乎与全网来源（8 字以上可整理亲历）');
const stageMessages: Record<SearchStage, string> = {
  queries: '正在提炼检索词…',
  sources: '正在检索知乎与全网来源…',
  experiences: '正在从来源中核对亲历…',
  outcomes: '正在复核已发生的后续…',
};
const lastDirectoryQuery = ref('');
const canContinueDraft = computed(() => !!situation.value.trim() && props.query === lastDirectoryQuery.value);
const searchLabel = computed(() => {
  if (expanded.value) return '返回目录';
  if (canContinueDraft.value && situation.value !== props.query.slice(0, 600)) return '继续找公开经历';
  return props.directoryEmpty ? '用这句话找公开经历' : '找公开经历';
});
let current: AbortController | undefined;

function cancelSearch() {
  if (!current) return;
  current.abort();
  current = undefined;
  pending.value = false;
  message.value = '搜索已取消。';
  statusTone.value = 'info';
}

function resetResults() {
  cancelSearch();
  submittedQuery.value = '';
  records.value = [];
  sources.value = [];
  message.value = '';
  statusTone.value = '';
}

watch([situation, secret], resetResults, { flush: 'sync' });
watch(secret, () => { credentialMessage.value = ''; }, { flush: 'sync' });
watch(credentialOpen, open => {
  if (!open) showSecret.value = false;
});
watch([expanded, () => props.active], ([open, active]) => {
  if (open && active) return;
  cancelSearch();
  credentialOpen.value = false;
  showSecret.value = false;
});

function syncCredential(event: StorageEvent) {
  if ((event.key !== credentialStorageKey && event.key !== null) || event.storageArea !== localStorage) return;
  const latest = readCredential();
  if (latest === savedSecret.value) return;
  showSecret.value = false;
  // Only tabs using the saved value should follow changes from another tab.
  if (secret.value === savedSecret.value) secret.value = latest;
  savedSecret.value = latest;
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
    savedSecret.value = secret.value;
    credentialMessage.value = secret.value ? '知乎凭证已保存到此浏览器。' : '知乎凭证已清除。';
  } catch {
    credentialMessage.value = secret.value ? '浏览器未允许保存，本页仍可使用。' : '已清空本页凭证。浏览器存储暂时无法访问。';
  }
}

async function toggleCredential() {
  credentialOpen.value = !credentialOpen.value;
  if (credentialOpen.value && !secret.value) {
    await nextTick();
    credentialInput.value?.focus();
  }
}

async function togglePanel() {
  if (expanded.value) {
    expanded.value = false;
    return;
  }
  expanded.value = true;
  if (props.query && !canContinueDraft.value) {
    situation.value = props.query.slice(0, 600);
  }
  lastDirectoryQuery.value = props.query;
  if (!secret.value) {
    credentialOpen.value = true;
    return;
  }
  await nextTick();
  situationInput.value?.focus();
}

function handleSituationKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229 && (!event.shiftKey || event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    void submit();
  }
}

async function submit() {
  if (pending.value) return;
  resetResults();
  const { query, describeSituation } = preparedQuery.value;
  if (!query) {
    message.value = '请输入处境或关键词。';
    statusTone.value = 'warning';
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
  submittedQuery.value = query;
  pending.value = true;
  message.value = '正在搜索…';
  statusTone.value = 'loading';
  const timer = window.setTimeout(() => controller.abort(), 45000);
  try {
    const result = await zhihuSearch(secret.value).searchPublicExperiences(situation.value, controller.signal, {
      onStage(stage) {
        if (current === controller) message.value = stageMessages[stage];
      },
    });
    if (current !== controller) return;
    records.value = result.experiences;
    sources.value = result.sources;
    message.value = '';
    statusTone.value = '';
    if (!sources.value.length) {
      message.value = '没有找到相关来源，可以换个关键词。';
      statusTone.value = 'warning';
    } else if (result.summaryUnavailable) {
      message.value = '暂时无法整理亲历，已显示原始搜索来源。';
      statusTone.value = 'warning';
    } else if (describeSituation && !records.value.length) {
      message.value = '本次没有找到能核对处境和行动的亲历。';
      statusTone.value = 'warning';
    }
    if (result.partial) {
      message.value += '部分来源暂时不可用。';
      statusTone.value = 'warning';
    }
  } catch (error) {
    if (current !== controller) return;
    const code = error instanceof Error && 'code' in error ? error.code : '';
    const timedOut = controller.signal.aborted
      || (typeof error === 'object' && error !== null && 'name' in error && error.name === 'TimeoutError');
    statusTone.value = 'error';
    if (timedOut) {
      message.value = '搜索超时，请稍后重试。';
    } else if (code === 'auth') {
      credentialOpen.value = true;
      message.value = '知乎凭证无效或已过期，请更新 Access Secret。';
    } else if (code === 'busy') {
      message.value = '知乎请求受限，请检查额度或稍后再试。';
    } else if (error instanceof TypeError) {
      message.value = '浏览器未能连接知乎开放平台，请检查网络和跨域访问。';
    } else {
      message.value = '知乎暂未返回可用结果，请稍后重试或换个关键词。';
    }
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
    <div class="experience-search-bar">
      <button class="btn-link search-toggle"
        :class="{ 'is-suggested': directoryEmpty && !expanded, 'is-open': expanded }"
        type="button" :aria-expanded="expanded" aria-controls="experience-search-panel" @click="togglePanel">
        <Search :size="16" aria-hidden="true" />
        {{ searchLabel }}
        <ChevronDown class="toggle-chevron" :size="14" aria-hidden="true" />
      </button>
      <button class="btn-link credential-toggle" :class="'is-' + credentialState" type="button"
        :aria-expanded="credentialOpen" aria-controls="zhihu-credential" @click="toggleCredential">
        <KeyRound :size="15" aria-hidden="true" /> 知乎凭证<span v-if="credentialState !== 'empty'"
          class="credential-dot" aria-hidden="true"></span>
      </button>
    </div>

    <form v-if="credentialOpen" id="zhihu-credential" class="credential-card" @submit.prevent="storeCredential(secret)">
      <div class="credential-head">
        <label for="zhihu-secret-input" class="search-label-text">知乎 Access Secret</label>
        <span class="credential-badge" :class="'is-' + credentialState">{{ credentialStatusLabel }}</span>
      </div>
      <div class="secret-input-row">
        <input id="zhihu-secret-input" ref="credentialInput" v-model.trim="secret"
          :type="showSecret ? 'text' : 'password'" required autocomplete="off" spellcheck="false"
          placeholder="填入知乎开放平台 Access Secret">
        <button class="btn-icon secret-visibility" type="button"
          :aria-label="showSecret ? '隐藏凭证' : '显示凭证'" :aria-pressed="showSecret"
          @click="showSecret = !showSecret">
          <EyeOff v-if="showSecret" :size="16" aria-hidden="true" />
          <Eye v-else :size="16" aria-hidden="true" />
        </button>
      </div>
      <p class="credential-hint">凭证仅发往知乎开放平台。可临时使用，或保存后下次继续用。<a href="https://developer.zhihu.com/profile" target="_blank" rel="noopener noreferrer">获取凭证</a></p>
      <div class="viz-row">
        <button class="btn btn-soft" type="submit">保存到此浏览器</button>
        <button class="btn-link" type="button" :disabled="!secret && !savedSecret" @click="storeCredential('')">清除凭证</button>
      </div>
      <p v-if="credentialMessage" class="credential-status" role="status">{{ credentialMessage }}</p>
    </form>

    <div v-show="expanded" id="experience-search-panel" class="experience-panel">
      <form v-if="expanded" class="experience-form" @submit.prevent="submit">
        <label for="experience-situation" class="search-label-text">描述处境或输入关键词</label>
        <textarea id="experience-situation" ref="situationInput" v-model="situation" rows="3" required maxlength="600"
          placeholder="比如：想辞职照顾父母，但家里还需要我的收入。" @keydown="handleSituationKeydown"></textarea>
        <div class="experience-form-meta">
          <span class="experience-mode-hint">{{ modeHint }}</span>
          <span v-if="situation.length" class="experience-char-count">{{ situation.length }} / 600</span>
        </div>
        <div class="viz-row">
          <button class="btn btn-primary" type="submit" :disabled="pending">
            <LoaderCircle v-if="pending" class="spin-icon" :size="16" aria-hidden="true" />
            {{ pending ? '搜索中…' : '开始搜索' }}
          </button>
          <button v-if="pending" class="btn" type="button" @click="cancelSearch">取消搜索</button>
        </div>
      </form>

      <p class="search-feedback" :class="[statusTone && 'is-' + statusTone, { 'is-empty': !message }]" role="status">
        <span class="visually-hidden">{{ recordHeading || sourceHeading }}</span>
        <LoaderCircle v-if="pending" class="spin-icon" :size="15" aria-hidden="true" />
        {{ message }}
      </p>

      <h4 v-if="recordHeading" class="result-heading">{{ recordHeading }}</h4>
      <div v-if="records.length" class="experience-list">
        <article v-for="record in records" :key="record.url" class="public-experience">
          <h5>
            <a :href="record.url" target="_blank" rel="noopener noreferrer">
              <span>{{ record.title }}</span>
              <ArrowUpRight :size="15" aria-hidden="true" />
            </a>
          </h5>
          <p class="experience-byline">{{ record.author || '作者未识别' }} · {{ sourceSite(record.url) }}</p>
          <dl class="experience-facts">
            <dt>当时的处境</dt>
            <dd>{{ record.situation }}</dd>
            <dt>做过的事</dt>
            <dd class="experience-action"><strong>{{ record.action }}</strong></dd>
            <dt>后续</dt>
            <dd :class="{ 'is-unverified': !record.outcome }">{{ record.outcome ?? '本次未能从摘要中核实后续。' }}</dd>
          </dl>
        </article>
      </div>

      <component :is="records.length ? 'details' : 'section'" v-if="sourceHeading" class="search-sources"
        :class="{ 'search-sources--collapsible': records.length }">
        <summary v-if="records.length">
          查看{{ sourceHeading }}
          <ChevronDown class="drawer-chevron" :size="16" aria-hidden="true" />
        </summary>
        <h4 v-else class="result-heading">{{ sourceHeading }}</h4>
        <div class="search-source-list">
          <SearchSourceCard v-for="source in sources" :key="source.url" :source="source" :query="submittedQuery" />
        </div>
      </component>
    </div>
  </div>
</template>

<style scoped>
.experience-search {
  grid-column: 1 / -1;
  min-width: 0;
}

.experience-search-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: .35rem .6rem;
  padding-top: .35rem;
  border-top: 1px solid color-mix(in srgb, var(--border) 72%, transparent);
}

.search-toggle {
  min-height: 44px;
  padding-inline: .55rem;
  border-radius: 999px;
  color: var(--accent);
  font-weight: 500;
}

.search-toggle.is-suggested {
  padding-inline: .85rem;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
  background: var(--accent-soft);
  font-weight: 600;
}

.search-toggle.is-suggested:hover {
  border-color: var(--accent);
  background: color-mix(in srgb, var(--accent) 18%, var(--surface));
}

.search-toggle.is-open {
  background: var(--surface-muted);
  color: var(--ink);
}

.toggle-chevron {
  transition: transform 160ms ease;
}

.search-toggle[aria-expanded="true"] .toggle-chevron {
  transform: rotate(180deg);
}

.credential-toggle {
  min-height: 44px;
  padding-inline: .6rem;
  border-radius: 999px;
  color: var(--ink-muted);
  font-size: .9rem;
}

.credential-toggle[aria-expanded="true"] {
  background: var(--surface-muted);
  color: var(--ink);
}

.credential-dot {
  inline-size: .44rem;
  block-size: .44rem;
  border-radius: 50%;
  background: var(--accent);
  flex-shrink: 0;
}

.credential-toggle.is-temporary .credential-dot {
  background: var(--amber);
}

.credential-card,
.experience-form {
  display: grid;
  gap: .65rem;
  min-width: 0;
}

.credential-card {
  margin-block: .45rem .25rem;
  padding-block: .9rem;
  border-block-start: 1px solid var(--border);
}

.credential-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: .4rem;
}

.search-label-text {
  font-weight: 600;
  font-size: .94rem;
  color: var(--ink);
}

.credential-badge {
  display: inline-flex;
  align-items: center;
  padding: .1rem .5rem;
  border-radius: 999px;
  font-size: .75rem;
  font-weight: 600;
  background: var(--surface-muted);
  color: var(--ink-muted);
}

.credential-badge.is-saved {
  background: var(--accent-soft);
  color: var(--accent);
}

.credential-badge.is-temporary {
  background: var(--amber-soft);
  color: var(--amber);
}

.secret-input-row {
  display: flex;
  align-items: center;
  min-width: 0;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface);
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.secret-input-row:has(input:focus) {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.secret-input-row input {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 44px;
  padding: .5rem .7rem;
  border: 0;
  background: transparent;
  color: var(--ink);
  font: inherit;
}

#commute-if .secret-input-row input:focus {
  outline: none;
}

.secret-visibility {
  flex: 0 0 auto;
  min-width: 38px;
  min-height: 38px;
  margin-inline-end: .2rem;
  border: 0;
  background: transparent;
}

.credential-hint,
.credential-status {
  margin: 0;
  font-size: .85rem;
  line-height: 1.5;
  color: var(--ink-muted);
}

.credential-hint a {
  margin-inline-start: .35rem;
  color: var(--accent);
  font-weight: 500;
}

.credential-status {
  color: var(--accent);
  font-weight: 500;
}

.experience-panel {
  margin-block-start: .55rem;
  padding-top: .85rem;
  border-top: 1px solid var(--border);
}

.experience-form textarea {
  width: 100%;
  min-width: 0;
  padding: .65rem .75rem;
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface);
  color: var(--ink);
  font: inherit;
  line-height: 1.55;
  resize: vertical;
  transition: border-color 140ms ease, box-shadow 140ms ease;
}

.experience-form textarea:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-soft);
  outline: none;
}

.experience-form-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: .3rem .75rem;
  font-size: .8rem;
  color: var(--ink-muted);
}

.experience-char-count {
  font-variant-numeric: tabular-nums;
}

.search-feedback {
  display: flex;
  align-items: center;
  gap: .45rem;
  margin: .75rem 0 0;
  padding: .55rem .8rem;
  border-radius: var(--radius-sm);
  border-inline-start: 3px solid var(--border-strong);
  background: var(--surface-muted);
  color: var(--ink-muted);
  font-size: .88rem;
  line-height: 1.5;
}

.search-feedback.is-empty {
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
}

.search-feedback.is-loading {
  border-inline-start-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}

.search-feedback.is-warning {
  border-inline-start-color: var(--amber);
  background: var(--amber-soft);
  color: var(--amber);
}

.search-feedback.is-error {
  border-inline-start-color: #b43c32;
  background: color-mix(in srgb, #b43c32 10%, var(--surface));
  color: #9e2f26;
}

:root[data-theme="dark"] .search-feedback.is-error {
  border-inline-start-color: #f08a7e;
  background: color-mix(in srgb, #f08a7e 14%, var(--surface));
  color: #f7b0a8;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-theme="light"]) .search-feedback.is-error {
    border-inline-start-color: #f08a7e;
    background: color-mix(in srgb, #f08a7e 14%, var(--surface));
    color: #f7b0a8;
  }
}

.result-heading {
  margin: 1.15rem 0 .55rem;
  font-family: var(--font-serif);
  font-size: 1.08rem;
  font-weight: 700;
  color: var(--ink);
}

.experience-list,
.search-source-list {
  border-block-end: 1px solid var(--border);
}

.public-experience {
  padding-block: .95rem;
  border-block-start: 1px solid var(--border);
  overflow-wrap: anywhere;
}

.public-experience h5 {
  margin: 0;
  font-size: 1rem;
  line-height: 1.4;
}

.public-experience a {
  display: inline-flex;
  align-items: baseline;
  gap: .28rem;
  color: var(--accent);
  text-decoration: none;
}

.public-experience a:hover {
  text-decoration: underline;
  text-underline-offset: 3px;
}

.public-experience a svg {
  flex-shrink: 0;
  transform: translateY(2px);
}

.experience-byline {
  margin: .2rem 0 0;
  font-size: .84rem;
  color: var(--ink-muted);
}

.experience-facts {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: .4rem .85rem;
  margin: .75rem 0 0;
  padding-top: .7rem;
  border-top: 1px solid color-mix(in srgb, var(--border) 68%, transparent);
  font-size: .94rem;
  line-height: 1.6;
}

.experience-facts dt {
  font-weight: 600;
  color: var(--ink-muted);
  white-space: nowrap;
}

.experience-facts dd {
  margin: 0;
  min-width: 0;
  color: var(--ink);
}

.experience-facts dd.experience-action strong {
  font-weight: 650;
  color: var(--ink);
}

.experience-facts dd.is-unverified {
  color: var(--ink-muted);
}

.search-sources {
  margin-block-start: .85rem;
}

.search-sources--collapsible > summary {
  display: inline-flex;
  align-items: center;
  gap: .35rem;
  min-height: 40px;
  padding: .35rem .75rem;
  border: 1px solid var(--border);
  border-radius: 999px;
  background: var(--surface);
  color: var(--accent);
  font-size: .9rem;
  font-weight: 600;
  list-style: none;
  cursor: pointer;
}

.search-sources--collapsible > summary::-webkit-details-marker {
  display: none;
}

.search-sources--collapsible > summary:hover {
  border-color: var(--accent);
  background: var(--surface-muted);
}

.search-sources--collapsible[open] > summary {
  margin-block-end: .65rem;
}

.spin-icon {
  flex-shrink: 0;
}

@media (prefers-reduced-motion: no-preference) {
  .spin-icon {
    animation: spin-rotate 900ms linear infinite;
  }

  @keyframes spin-rotate {
    to { transform: rotate(360deg); }
  }
}

@media (pointer: coarse) {
  .secret-visibility,
  .search-sources--collapsible > summary {
    min-block-size: 44px;
    min-inline-size: 44px;
  }
}

@media (max-width: 30rem) {
  .experience-facts {
    grid-template-columns: minmax(0, 1fr);
    gap: .15rem;
  }

  .experience-facts dt:not(:first-child) {
    margin-block-start: .35rem;
  }
}

@media (forced-colors: active) {
  .search-feedback {
    border: 1px solid CanvasText;
    background: Canvas;
    color: CanvasText;
  }
}
</style>
