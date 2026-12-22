<script setup lang="ts">
import { computed } from 'vue';
import { withBase } from 'vitepress';
import { data } from '../data/collections.data.mts';

const props = defineProps<{
  collection: string;
}>();

const docs = computed(() => data.collections[props.collection] || []);
</script>

<template>
  <div class="hmcl-card-grid">
    <a
      v-for="doc in docs"
      :key="doc.url"
      :href="withBase(doc.url)"
      class="hmcl-card"
    >
      <div class="hmcl-card-title">{{ doc.title }}</div>
      <div v-if="doc.excerpt" class="hmcl-card-excerpt">{{ doc.excerpt }}</div>
    </a>
  </div>
</template>

<style scoped>
.hmcl-card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 1rem;
  margin-top: 1.25rem;
}

.hmcl-card {
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
  padding: 1rem 1.15rem;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg-soft);
  text-decoration: none !important;
  color: inherit !important;
  transition: border-color 0.2s ease, transform 0.15s ease;
}

.hmcl-card:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-1px);
}

.hmcl-card-title {
  font-size: 1rem;
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.hmcl-card-excerpt {
  font-size: 0.87rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}
</style>
