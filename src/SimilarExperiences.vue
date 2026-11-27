<script setup lang="ts">
import { onUnmounted, ref } from 'vue';
import { ChevronDown, ExternalLink, LoaderCircle, Sparkles } from '@lucide/vue';

interface Experience {
  url: string;
  title: string;
  author: string;
  situation: string;
  action: string;
  outcome: string | null;
}

const situation = ref('');
const experiences = ref<Experience[]>([]);
const status = ref('');
const pending = ref(false);
const localFile = window.location.protocol === 'file:';
let request: AbortController | undefined;

onUnmounted(() => request?.abort());

async function search() {
  if (localFile || pending.value) return;
  const description = situation.value.trim();
  if (description.length < 8) {
    status.value = '请至少写 8 个字，可以补充你遇到的事或正在考虑的做法。';
    return;
  }
  const controller = new AbortController();
  request = controller;
  pending.value = true;
  experiences.value = [];
  status.value = '正在从知乎和公开网页查找相似经历…';
  try {
    const response = await fetch(new URL('./api/similar-experiences', document.baseURI), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ situation: description }),
      signal: AbortSignal.any([controller.signal, AbortSignal.timeout(45000)]),
    });
    if (response.status === 429) {
      status.value = '搜索请求较多，请稍等片刻再试。';
    } else if ([403, 404, 405, 503].includes(response.status)
        || !response.headers.get('Content-Type')?.includes('application/json')) {
      status.value = '此版本暂未启用在线搜索，你仍可浏览经验目录。';
    } else if (!response.ok) {
      status.value = '这次没能完成搜索，请稍后重试。';
    } else {
      const result = await response.json();
      if (!Array.isArray(result.experiences)) throw new Error('Invalid experience response');
      experiences.value = result.experiences;
      const limit = result.partial ? '部分来源暂不可用。' : '';
      status.value = limit + (experiences.value.length
        ? '找到 ' + experiences.value.length + ' 段相似经历。'
        : '这次没找到有出处的相似经历。可以补充你在考虑的做法，再试一次。');
    }
  } catch (error) {
    status.value = controller.signal.aborted ? '已取消搜索。'
      : error instanceof DOMException && error.name === 'TimeoutError' ? '这次查找超时，可以重试。'
      : '这次没能完成搜索，请检查网络后重试。';
  } finally {
    request = undefined;
    pending.value = false;
  }
}
</script>

<template>
  <details v-if="!localFile" class="similar-experiences drawer-card" data-part="similar-experiences">
    <summary class="drawer-summary">
      <span class="drawer-title">
        <Sparkles class="drawer-icon" :size="17" aria-hidden="true" />
        <span>找和我处境相似的经历</span>
      </span>
      <span class="drawer-meta">
        <span class="drawer-hint">{{ localFile ? '仅联网版可用' : '联网查找公开亲历' }}</span>
        <ChevronDown class="drawer-chevron" :size="17" aria-hidden="true" />
      </span>
    </summary>
    <div class="drawer-body">
      <p v-if="localFile" class="text-muted">寻找相似经历需要打开联网版。你可以继续浏览本地经验目录。</p>
      <template v-else>
        <form class="similar-form" @submit.prevent="search">
          <p id="similar-intro" class="text-muted">说说你正在经历什么，或者在考虑怎么选。看看处境相似的人当时怎么做、后来怎样。每段经历都附有出处。</p>
          <label for="similar-situation">你遇到了什么？</label>
          <textarea id="similar-situation" v-model="situation" aria-describedby="similar-intro similar-hint"
            rows="3" minlength="8" maxlength="600" required :readonly="pending"
            placeholder="例如，我在外地上班，爸妈最近需要照应。我在犹豫是搬回老家找工作，还是每周往返。"></textarea>
          <div class="similar-meta-row">
            <p id="similar-hint" class="text-muted">查找时，描述会发给知乎 AI。请略去姓名、联系方式、详细住址等个人信息。</p>
            <span class="char-count text-muted" aria-hidden="true">{{ situation.trim().length }} / 600</span>
          </div>
          <div class="viz-row">
            <button class="btn btn-primary" type="submit" :disabled="pending">
              <LoaderCircle v-if="pending" class="spin" :size="16" aria-hidden="true" />
              <span>查找相似经历</span>
            </button>
            <button v-if="pending" class="btn btn-ghost" type="button" @click="request?.abort()">取消查找</button>
          </div>
        </form>
        <p v-if="status" class="text-muted similar-status" role="status">{{ status }}</p>
        <template v-if="experiences.length">
          <p class="text-muted similar-disclaimer">这些片段由 AI 从公开搜索摘要中选出。点开出处可查原文。</p>
          <ul class="similar-results" aria-label="相似经历">
            <li v-for="experience in experiences" :key="experience.url">
              <article class="similar-card">
                <h3>{{ experience.title }}</h3>
                <dl>
                  <dt>当时的处境</dt>
                  <dd>“{{ experience.situation }}”</dd>
                  <dt>做过什么</dt>
                  <dd>“{{ experience.action }}”</dd>
                  <dt>后续</dt>
                  <dd>{{ experience.outcome ? '“' + experience.outcome + '”' : '搜索摘要未交代。' }}</dd>
                </dl>
                <p class="similar-source">
                  <span class="text-muted">{{ experience.author }}</span>
                  <a :href="experience.url" :aria-label="'查看出处 · ' + experience.title" target="_blank"
                    rel="noopener noreferrer" class="source-link">
                    <span>查看出处</span>
                    <ExternalLink :size="13" aria-hidden="true" />
                  </a>
                </p>
              </article>
            </li>
          </ul>
        </template>
      </template>
    </div>
  </details>
</template>
