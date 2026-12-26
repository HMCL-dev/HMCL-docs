<script setup lang="ts">
import { computed, ref } from 'vue';
import { data as stableEntries } from '../data/changelogs-stable.data.mts';
import { data as devEntries } from '../data/changelogs-dev.data.mts';

const props = defineProps<{
  channel: 'stable' | 'dev';
}>();

const query = ref('');

const entries = computed(() =>
  props.channel === 'dev' ? devEntries : stableEntries
);

const filtered = computed(() => {
  const q = query.value.trim().toLowerCase();
  if (!q) return entries.value;
  return entries.value.filter(
    (item) =>
      item.version.toLowerCase().includes(q) ||
      item.html.toLowerCase().includes(q)
  );
});
</script>

<template>
  <div class="hmcl-changelog-toolbar">
    <input
      v-model="query"
      type="search"
      class="hmcl-changelog-search"
      placeholder="筛选版本号或关键词（如 3.18、GP-7441、OptiFine）..."
    />
    <span class="hmcl-changelog-count">
      共 {{ filtered.length }} / {{ entries.length }} 个版本
    </span>
  </div>

  <div class="hmcl-changelog-list">
    <section
      v-for="item in filtered"
      :key="item.version"
      class="hmcl-changelog-item"
    >
      <h2 :id="item.anchorId" :data-version="item.version">
        <a class="header-anchor" :href="`#${item.anchorId}`" :aria-label="`HMCL ${item.version}`" />
        HMCL {{ item.version }}
      </h2>
      <!-- Pre-rendered static HTML avoids Vue VNode overhead across 200+ changelog versions -->
      <div class="hmcl-changelog-body" v-html="item.html" />
    </section>
  </div>
</template>

<style scoped>
.hmcl-changelog-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  margin: 1rem 0 1.5rem;
}

.hmcl-changelog-search {
  flex: 1;
  min-width: 240px;
  padding: 0.55rem 0.85rem;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg-soft);
  color: var(--vp-c-text-1);
  font-size: 0.92rem;
}

.hmcl-changelog-search:focus {
  outline: none;
  border-color: var(--vp-c-brand-1);
}

.hmcl-changelog-count {
  font-size: 0.85rem;
  color: var(--vp-c-text-2);
}

.hmcl-changelog-item {
  margin-bottom: 1.75rem;
}
</style>
