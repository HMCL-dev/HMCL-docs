<script setup lang="ts">
defineProps<{
  id: string;
}>();
</script>

<template>
  <div class="hmcl-video-wrapper">
    <iframe
      :src="`https://player.bilibili.com/player.html?bvid=${encodeURIComponent(id)}&autoplay=0`"
      frameborder="0"
      allowfullscreen
      loading="lazy"
      sandbox="allow-top-navigation allow-same-origin allow-forms allow-scripts"
    />
  </div>
</template>

<style scoped>
.hmcl-video-wrapper {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  margin: 1rem 0;
  border-radius: 8px;
  overflow: hidden;
  background-color: var(--vp-c-bg-soft);
}

.hmcl-video-wrapper iframe {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
</style>
