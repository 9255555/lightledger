<template>
  <div class="loading-overlay">
    <div class="loading-ring">
      <img :src="bearImg" class="loading-bear" alt="轻松熊加载中" />
    </div>
    <div class="loading-text">轻松熊正在帮你理账…</div>
  </div>
</template>

<script setup>
import bearImg from '../assets/loading-bear.jpg'
</script>

<style scoped>
.loading-overlay {
  position: fixed; inset: 0;
  background: var(--bg-page);
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
  gap: 24px;
  z-index: 100;
  animation: fadeIn 0.4s ease;
}
.loading-ring {
  width: 140px; height: 140px;
  border-radius: 50%;
  background: var(--bg-card);
  box-shadow:
    0 0 0 6px var(--bg-sidebar),
    0 0 0 10px var(--bg-page),
    var(--shadow-hover);
  animation: gentleSpin 2.8s ease-in-out infinite;
  display: flex; align-items: center; justify-content: center;
  overflow: hidden;
}
.loading-bear {
  width: 100%; height: 100%;
  object-fit: cover;
  border-radius: 50%;
}
.loading-text {
  font-size: 15px;
  color: var(--text-secondary);
  font-weight: 500;
  letter-spacing: 1px;
  animation: blink 1.6s ease-in-out infinite;
}
@keyframes fadeIn {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes gentleSpin {
  0%, 100% { transform: rotate(-3deg); }
  50%      { transform: rotate(3deg); }
}
@keyframes blink {
  0%, 100% { opacity: 0.6; }
  50%      { opacity: 1; }
}
</style>
