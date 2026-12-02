<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import { ChevronDown, Settings, Sparkles } from '@lucide/vue';
import DirectoryCard from './DirectoryCard.vue';
import { scenes } from './data.ts';
import {
  clearModelSettings, modelEndpoint, publicSearchPath, readModelSettings, saveModelSettings, searchCatalog, searchPublicExperiences,
  type PublicExperience,
} from './experienceSearch.ts';

const props = defineProps<{ active: boolean; query: string }>();
const emit = defineEmits<{ scene: [id: string, trigger: HTMLElement] }>();
const expanded = ref(false);
const situation = ref('');
const scope = ref<'catalog' | 'public' | null>(null);
const settings = ref(readModelSettings());
const settingsOpen = ref(false);
const settingsMessage = ref('');
const endpointInput = ref<HTMLInputElement>();
const publicAvailable = ref(false);
const pending = ref(false);
const message = ref('');
const sceneIds = ref<string[]>([]);
const records = ref<PublicExperience[]>([]);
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
  sceneIds.value = [];
  records.value = [];
  message.value = '';
}

watch([scope, situation], resetResults, { flush: 'sync' });
watch(settings, () => {
  settingsMessage.value = '';
  if (scope.value === 'catalog') resetResults();
}, { deep: true, flush: 'sync' });
watch(() => settings.value.baseUrl, () => { settings.value.apiKey = ''; }, { flush: 'sync' });

function saveSettings() {
  try {
    modelEndpoint(settings.value);
  } catch (error) {
    settingsMessage.value = (error as Error).message;
    return;
  }
  try {
    saveModelSettings(settings.value);
    settingsMessage.value = '已保存到此浏览器。';
  } catch {
    settingsMessage.value = '浏览器未允许保存，当前页面仍可使用这些设置。';
  }
}

function forgetSettings() {
  settings.value = { baseUrl: '', model: '', apiKey: '' };
  try {
    clearModelSettings();
    settingsMessage.value = '已清除个人接口设置。';
  } catch {
    settingsMessage.value = '已清空当前页面的设置。浏览器存储暂时无法访问。';
  }
}

watch(() => expanded.value && props.active, (visible, _, onCleanup) => {
  if (!visible) {
    cancelSearch();
    return;
  }
  if (location.protocol === 'file:') {
    scope.value = 'catalog';
    return;
  }
  // Only a configured service answers with this header. Static hosts can return index.html for unknown paths.
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 5000);
  let closed = false;
  onCleanup(() => { closed = true; controller.abort(); });
  void fetch(publicSearchPath, { method: 'HEAD', cache: 'no-store', redirect: 'error', signal: controller.signal })
    .then(response => {
      if (controller.signal.aborted) return;
      publicAvailable.value = response.status === 204 && response.headers.get('X-Experience-Search') === 'enabled';
      scope.value = publicAvailable.value ? scope.value ?? 'public' : 'catalog';
    })
    .catch(() => {
      if (closed) return;
      publicAvailable.value = false;
      scope.value = 'catalog';
    })
    .finally(() => window.clearTimeout(timer));
});
onBeforeUnmount(cancelSearch);

function togglePanel() {
  expanded.value = !expanded.value;
  if (expanded.value && !situation.value) situation.value = props.query.slice(0, 600);
}

async function submit() {
  if (pending.value || !scope.value) return;
  resetResults();
  const description = situation.value.trim();
  if (description.length < 8 || description.length > 600) {
    message.value = '请用 8 到 600 个字描述你的处境。';
    return;
  }
  if (scope.value === 'catalog' && (!settings.value.baseUrl || !settings.value.model)) {
    settingsOpen.value = true;
    settingsMessage.value = '请填写用于站内匹配的接口地址和模型 ID。';
    await nextTick();
    endpointInput.value?.focus();
    return;
  }
  const controller = new AbortController();
  current = controller;
  pending.value = true;
  message.value = '正在查找相似经历…';
  const timer = window.setTimeout(() => controller.abort(), 45000);
  try {
    if (scope.value === 'catalog') {
      const ids = await searchCatalog(description, settings.value, controller.signal);
      if (current !== controller) return;
      // Keep the previous address/model convenience without saving a temporary key or replacing a saved one.
      if (!readModelSettings().apiKey) {
        try { saveModelSettings({ ...settings.value, apiKey: '' }); } catch { /* Page-only settings still work. */ }
      }
      sceneIds.value = ids;
      message.value = ids.length ? '找到 ' + ids.length + ' 个可试玩的情境。' : '没有找到贴近的情境。可以换个说法，描述你正在考虑的选择。';
    } else {
      const result = await searchPublicExperiences(description, controller.signal);
      if (current !== controller) return;
      records.value = result.experiences;
      message.value = (records.value.length ? '找到 ' + records.value.length + ' 段公开亲历。' : '本次没有找到能核对处境和行动的亲历。')
        + (result.partial ? '部分来源暂时不可用。' : '');
    }
  } catch (error) {
    if (current !== controller) return;
    if (controller.signal.aborted) message.value = '搜索超时，请稍后重试。';
    else if (error instanceof TypeError) message.value = scope.value === 'catalog'
      ? '连接失败，请确认接口地址、网络和服务商的浏览器跨域设置。' : '连接搜索服务失败，请检查网络后重试。';
    else message.value = error instanceof Error ? error.message : '搜索失败，请重试。';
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
      <Sparkles :size="16" aria-hidden="true" /> AI 找相似经历 <ChevronDown :size="14" aria-hidden="true" />
    </button>
    <button class="btn-link" type="button" :aria-expanded="settingsOpen" aria-controls="personal-model-settings"
      @click="settingsOpen = !settingsOpen">
      <Settings :size="16" aria-hidden="true" /> AI 接口设置
    </button>
    <form v-if="settingsOpen" id="personal-model-settings" class="experience-form" aria-label="个人 AI 接口设置" @submit.prevent="saveSettings">
      <div class="model-settings">
        <label class="search-label">接口地址
          <input ref="endpointInput" v-model.trim="settings.baseUrl" type="url" required placeholder="https://api.example.com/v1" spellcheck="false">
        </label>
        <label class="search-label">模型 ID
          <input v-model.trim="settings.model" required placeholder="服务商提供的模型名称" spellcheck="false">
        </label>
        <label class="search-label">API Key
          <input v-model.trim="settings.apiKey" type="password" autocomplete="off" placeholder="免密接口可留空">
        </label>
      </div>
      <p>个人接口用于匹配站内情境。点击保存会将地址、模型和 Key 存在此浏览器中。</p>
      <div class="viz-row">
        <button class="btn" type="submit">保存到此浏览器</button>
        <button class="btn-link" type="button" @click="forgetSettings">清除设置</button>
      </div>
      <p v-if="settingsMessage" role="status">{{ settingsMessage }}</p>
    </form>
    <div v-show="expanded" id="experience-search-panel">
      <form v-if="expanded" class="experience-form" @submit.prevent="submit">
        <fieldset v-if="publicAvailable" class="search-scope">
          <legend class="visually-hidden">搜索范围</legend>
          <label><input v-model="scope" type="radio" value="catalog"> 站内可玩情境</label>
          <label><input v-model="scope" type="radio" value="public"> 知乎与公开网页</label>
        </fieldset>
        <label class="search-label">你遇到了什么选择？
          <textarea v-model="situation" rows="2" required maxlength="600" aria-describedby="experience-search-hint"
            placeholder="比如：我想换工作，手里的积蓄只够撑三个月，该什么时候辞职？"></textarea>
        </label>
        <p v-if="scope === 'catalog'" id="experience-search-hint">使用个人 AI 接口匹配站内情境。浏览器会把处境和目录发往你设置的接口。</p>
        <p v-else-if="scope === 'public'" id="experience-search-hint">公开搜索使用站点的知乎直答，无需个人 Key。提交后从知乎和公开网页查找自述或访谈。</p>
        <p v-else id="experience-search-hint" role="status">正在检查公开搜索是否可用…</p>
        <div class="viz-row">
          <button class="btn btn-primary" type="submit" :disabled="pending || !scope">{{ pending ? '搜索中…' : '开始搜索' }}</button>
          <button v-if="pending" class="btn" type="button" @click="cancelSearch">取消搜索</button>
        </div>
      </form>
      <p class="search-feedback" role="status">{{ message }}</p>
      <div v-if="sceneIds.length" class="entry-list">
        <ul aria-label="AI 匹配的站内情境">
          <li v-for="id in sceneIds" :key="id">
            <DirectoryCard class="directory-story-card--compact" :scene-id="id" :label="scenes[id].play?.title ?? scenes[id].title"
              :detail="scenes[id].text.split('\n')[0]" @click="emit('scene', id, $event.currentTarget as HTMLElement)" />
          </li>
        </ul>
      </div>
      <article v-for="record in records" :key="record.url" class="public-experience">
        <h4><a :href="record.url" target="_blank" rel="noopener noreferrer">{{ record.title }}</a></h4>
        <p>{{ record.author }}</p>
        <dl>
          <dt>当时的处境</dt><dd>{{ record.situation }}</dd>
          <dt>做过的事</dt><dd>{{ record.action }}</dd>
          <dt>后续</dt><dd>{{ record.outcome ?? '原文摘要未交代后续。' }}</dd>
        </dl>
      </article>
    </div>
  </div>
</template>

<style scoped>
.experience-search { grid-column: 1 / -1; min-width: 0; }
.search-toggle { color: var(--accent); min-height: 44px; }
.search-toggle[aria-expanded="true"] svg:last-child { transform: rotate(180deg); }
.experience-form { display: grid; gap: .75rem; padding-block: .6rem; border-top: 1px solid var(--border); }
.search-scope, .model-settings { display: flex; flex-wrap: wrap; gap: .65rem 1rem; }
.search-scope { border: 0; margin: 0; padding: 0; }
.search-label { display: grid; gap: .25rem; font-weight: 600; }
.model-settings .search-label { flex: 1 1 12rem; min-width: 0; }
.search-label :is(input, textarea) {
  width: 100%; min-width: 0; padding: .6rem; border-radius: var(--radius-sm); border: 1px solid var(--border);
  background: var(--surface); color: var(--ink); font: inherit; font-weight: 400;
}
.search-label textarea { resize: vertical; }
.experience-form p, .search-feedback, .public-experience p { margin: 0; font-size: .88rem; color: var(--ink-muted); }
.search-feedback:not(:empty) { margin-block: .6rem; }
.public-experience { padding-block: .75rem; border-top: 1px solid var(--border); overflow-wrap: anywhere; }
.public-experience h4 { margin: 0; }
.public-experience a { color: var(--accent); }
.public-experience dl { display: grid; grid-template-columns: auto 1fr; gap: .25rem .8rem; margin: .6rem 0 0; }
.public-experience dt { font-weight: 600; }
.public-experience dd { margin: 0; }
</style>
