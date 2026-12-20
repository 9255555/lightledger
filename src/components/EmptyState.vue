<template>
  <div class="empty-state">
    <img :src="bearImg" class="empty-bear" alt="轻松熊" />
    <div class="empty-hint">{{ text }}</div>
  </div>
</template>

<script setup>
import bearImg from '../assets/bear-glasses-circle.png'

defineProps({
  text: { type: String, default: '暂无数据' }
})
</script>

<style scoped>
.empty-state {
  padding: 60px 20px;
  text-align: center;
  color: var(--text-secondary);
}
.empty-bear {
  width: 120px; height: 120px;
  display: block;
  margin: 0 auto 14px;
  filter: drop-shadow(0 4px 10px rgba(107, 68, 35, 0.15));
}
.empty-hint { font-size: 14px; line-height: 1.8; }
</style>
