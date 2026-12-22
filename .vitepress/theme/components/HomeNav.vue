<script setup lang="ts">
import { withBase } from 'vitepress';
import { data } from '../data/collections.data.mts';

function isExternal(url: string) {
  return /^https?:\/\//i.test(url);
}
</script>

<template>
  <div class="hmcl-home-nav">
    <section v-for="group in data.navigation" :key="group.title" class="hmcl-nav-section">
      <h2 :id="group.title">
        <a class="header-anchor" :href="`#${group.title}`" :aria-label="group.title" />
        {{ group.title }}
      </h2>
      <div class="hmcl-nav-grid">
        <a
          v-for="item in group.children"
          :key="item.url"
          :href="isExternal(item.url) ? item.url : withBase(item.url)"
          :target="isExternal(item.url) ? '_blank' : undefined"
          :rel="isExternal(item.url) ? 'noopener noreferrer' : undefined"
          class="hmcl-nav-card"
        >
          <div class="hmcl-nav-card-title">
            {{ item.title }}
            <span v-if="isExternal(item.url)" class="hmcl-ext-icon">↗</span>
          </div>
          <div v-if="item.description" class="hmcl-nav-card-desc">
            {{ item.description }}
          </div>
        </a>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hmcl-nav-section {
  margin-bottom: 1.75rem;
}

.hmcl-nav-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
  gap: 0.85rem;
  margin-top: 0.85rem;
}

.hmcl-nav-card {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.9rem 1.05rem;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg-soft);
  text-decoration: none !important;
  color: inherit !important;
  transition: border-color 0.2s ease, transform 0.15s ease;
}

.hmcl-nav-card:hover {
  border-color: var(--vp-c-brand-1);
  transform: translateY(-1px);
}

.hmcl-nav-card-title {
  font-weight: 600;
  color: var(--vp-c-text-1);
}

.hmcl-ext-icon {
  font-size: 0.8em;
  color: var(--vp-c-text-3);
  margin-left: 0.2rem;
}

.hmcl-nav-card-desc {
  font-size: 0.86rem;
  line-height: 1.5;
  color: var(--vp-c-text-2);
}
</style>
