<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useData } from 'vitepress';

const { isDark } = useData();
const hitsEnabled = ref<'enable' | 'disable'>('enable');

onMounted(() => {
  const saved = localStorage.getItem('HMCL_DOCS_SETTINGS_MISCELLANEOUS_HITS');
  hitsEnabled.value = saved === 'disable' ? 'disable' : 'enable';
});

function setHits(value: 'enable' | 'disable') {
  hitsEnabled.value = value;
  localStorage.setItem('HMCL_DOCS_SETTINGS_MISCELLANEOUS_HITS', value);
}

function setTheme(dark: boolean) {
  isDark.value = dark;
}
</script>

<template>
  <div class="hmcl-settings">
    <section class="hmcl-setting-card">
      <h3>外观主题</h3>
      <p>切换站点浅色或深色外观（也可通过页面右上角开关随时切换）。</p>
      <div class="hmcl-radio-group">
        <label>
          <input type="radio" name="vp-theme" :checked="!isDark" @change="setTheme(false)" />
          浅色模式
        </label>
        <label>
          <input type="radio" name="vp-theme" :checked="isDark" @change="setTheme(true)" />
          深色模式
        </label>
      </div>
    </section>

    <section class="hmcl-setting-card">
      <h3>访问统计服务</h3>
      <p>控制是否在文档顶部请求并展示页面访问量统计（hits.zkitefly.eu.org）。</p>
      <div class="hmcl-radio-group">
        <label>
          <input
            type="radio"
            name="miscellaneous_hits"
            value="enable"
            :checked="hitsEnabled === 'enable'"
            @change="setHits('enable')"
          />
          启用
        </label>
        <label>
          <input
            type="radio"
            name="miscellaneous_hits"
            value="disable"
            :checked="hitsEnabled === 'disable'"
            @change="setHits('disable')"
          />
          禁用
        </label>
      </div>
    </section>
  </div>
</template>

<style scoped>
.hmcl-settings {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-top: 1rem;
}

.hmcl-setting-card {
  padding: 1.15rem 1.25rem;
  border-radius: 10px;
  border: 1px solid var(--vp-c-divider);
  background-color: var(--vp-c-bg-soft);
}

.hmcl-setting-card h3 {
  margin: 0 0 0.4rem;
}

.hmcl-setting-card p {
  margin: 0 0 0.85rem;
  font-size: 0.9rem;
  color: var(--vp-c-text-2);
}

.hmcl-radio-group {
  display: flex;
  gap: 1.5rem;
}

.hmcl-radio-group label {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  cursor: pointer;
}
</style>
