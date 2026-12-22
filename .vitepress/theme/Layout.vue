<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue';
import { useData, useRoute, withBase } from 'vitepress';
import DefaultTheme from 'vitepress/theme';

const { Layout } = DefaultTheme;
const { frontmatter, theme, page } = useData();
const route = useRoute();

const previewPrNumber = computed(() => (theme.value as any)?.hmcl?.previewPrNumber || '');
const siteUrl = computed(() => (theme.value as any)?.hmcl?.siteUrl || 'https://docs.hmcl.net');
const currentYear = new Date().getFullYear();

const authors = computed<string[]>(() => {
  const fm = frontmatter.value;
  if (Array.isArray(fm.authors) && fm.authors.length) return fm.authors;
  if (typeof fm.author === 'string' && fm.author.trim()) return [fm.author.trim()];
  return [];
});

function formatDate(raw: unknown): string {
  if (!raw) return '';
  const d = new Date(String(raw));
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const publishedDate = computed(() => formatDate(frontmatter.value.date));
const updatedDate = computed(() => formatDate(frontmatter.value.last_modified_at));
const showDocHeader = computed(() => {
  const layout = frontmatter.value.layout;
  return layout !== 'home' && Boolean(frontmatter.value.title);
});

const hitsText = ref('');

async function loadHits() {
  hitsText.value = '';
  if (typeof window === 'undefined') return;
  if (previewPrNumber.value) return;
  if (frontmatter.value.hits === false || frontmatter.value.layout === 'home') return;
  if (localStorage.getItem('HMCL_DOCS_SETTINGS_MISCELLANEOUS_HITS') === 'disable') return;

  try {
    const tag = `${siteUrl.value}${route.path}`;
    const url = new URL('https://hits.zkitefly.eu.org');
    url.searchParams.set('tag', tag);
    const resp = await fetch(url, { method: 'HEAD' });
    if (resp.status !== 200) return;
    const today = resp.headers.get('X-Today-Hits');
    const total = resp.headers.get('X-Total-Hits');
    if (today !== null && total !== null) {
      hitsText.value = `${today} / ${total}`;
    }
  } catch {
    // ignore network errors from optional hits counter
  }
}

onMounted(loadHits);
watch(() => route.path, loadHits);
</script>

<template>
  <Layout>
    <template #layout-top>
      <div v-if="previewPrNumber" class="hmcl-preview-banner">
        当前站点为预览构建而非官方文档。如需反馈问题，请前往
        <a
          :href="`https://github.com/HMCL-dev/HMCL-docs/pull/${previewPrNumber}`"
          target="_blank"
          rel="noopener noreferrer"
        >
          #{{ previewPrNumber }}
        </a>
        留言。
      </div>
    </template>

    <template #doc-before>
      <div v-if="showDocHeader && !page.isNotFound" class="hmcl-doc-header">
        <h1 class="hmcl-doc-title">{{ frontmatter.title }}</h1>
        <p v-if="frontmatter.excerpt" class="hmcl-doc-excerpt">
          {{ frontmatter.excerpt }}
        </p>
        <div
          v-if="authors.length || publishedDate || updatedDate || hitsText"
          class="hmcl-doc-meta"
        >
          <span v-if="authors.length">作者：{{ authors.join('、') }}</span>
          <span v-if="publishedDate">发布于 {{ publishedDate }}</span>
          <span v-if="updatedDate">更新于 {{ updatedDate }}</span>
          <span v-if="hitsText">今日 / 总访问：{{ hitsText }}</span>
        </div>
      </div>
    </template>

    <template #doc-after>
      <footer class="hmcl-page-footer">
        <div class="hmcl-footer-links">
          <a
            href="https://github.com/HMCL-dev/HMCL"
            target="_blank"
            rel="nofollow noopener noreferrer"
          >
            <svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8Z"/>
            </svg>
            GitHub
          </a>
          <a
            href="https://beian.miit.gov.cn"
            target="_blank"
            rel="nofollow noopener noreferrer"
          >
            粤ICP备18071565号
          </a>
          <a :href="withBase('/feed.xml')" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 16 16" width="13" height="13" fill="currentColor" aria-hidden="true">
              <path d="M2 0a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V2a2 2 0 0 0-2-2H2zm1.5 2.5c5.523 0 10 4.477 10 10a1 1 0 1 1-2 0 8 8 0 0 0-8-8 1 1 0 0 1 0-2zm0 4a6 6 0 0 1 6 6 1 1 0 1 1-2 0 4 4 0 0 0-4-4 1 1 0 0 1 0-2zm.5 7a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/>
            </svg>
            Feed
          </a>
        </div>
        <div class="hmcl-footer-copyright">
          &copy; {{ currentYear }}
          <a href="mailto:hmcl@huangyuhui.net">huanghongxun</a>.
          基于 CC BY-NC 4.0 协议发布 · Powered by
          <a href="https://vitepress.dev" target="_blank" rel="nofollow noopener noreferrer">VitePress</a>.
        </div>
      </footer>
    </template>
  </Layout>
</template>
