<script setup lang="ts">
import { data as groups } from '../data/groups.data.mts';
</script>

<template>
  <ul class="hmcl-group-list">
    <li v-for="group in groups" :key="group.name">
      <a :href="group.link" target="_blank" rel="noopener noreferrer">
        {{ group.name }}
      </a>
      <span
        v-if="group.status"
        class="hmcl-group-badge is-full"
      >
        {{ group.status }}
      </span>
      <span v-else class="hmcl-group-badge is-open">可加入</span>
    </li>
  </ul>
</template>

<style scoped>
.hmcl-group-list {
  list-style: disc;
  padding-left: 1.25rem;
}

.hmcl-group-badge {
  display: inline-block;
  margin-left: 0.5rem;
  padding: 0.05rem 0.45rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 500;
  vertical-align: middle;
}

.hmcl-group-badge.is-full {
  background-color: var(--vp-c-default-soft);
  color: var(--vp-c-text-2);
}

.hmcl-group-badge.is-open {
  background-color: var(--vp-c-tip-soft);
  color: var(--vp-c-tip-1);
}
</style>
