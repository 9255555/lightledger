<template>
  <div v-if="show" class="tutorial-overlay" @click.self="skip">
    <div class="tutorial-card">
      <div class="tutorial-progress">
        <span
          v-for="i in steps.length"
          :key="i"
          class="progress-dot"
          :class="{ active: i === current + 1, done: i < current + 1 }"
        ></span>
      </div>

      <div class="tutorial-emoji">{{ steps[current].emoji }}</div>
      <h2 class="tutorial-title">{{ steps[current].title }}</h2>
      <p class="tutorial-desc">{{ steps[current].desc }}</p>

      <button
        v-if="steps[current].action"
        class="tutorial-action"
        @click="doAction"
      >
        {{ steps[current].action }}
      </button>

      <div class="tutorial-footer">
        <button v-if="current > 0" class="tutorial-btn ghost" @click="prev">上一步</button>
        <button v-else class="tutorial-btn ghost" @click="skip">跳过引导</button>

        <button v-if="current < steps.length - 1" class="tutorial-btn primary" @click="next">
          下一步 →
        </button>
        <button v-else class="tutorial-btn primary" @click="finish">完成！开始记账 🐻</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'

const props = defineProps({ show: Boolean })
const emit = defineEmits(['close'])

const router = useRouter()
const current = ref(0)

const steps = [
  {
    emoji: '🐻',
    title: '欢迎使用轻松账！',
    desc: '我是你的记账小熊 🐻 接下来 1 分钟带你快速上手，轻松管理零花钱～',
  },
  {
    emoji: '💰',
    title: '记第一笔账',
    desc: '点左侧「记账」，输入金额和描述（比如"蜜雪冰城"），AI 会自动帮你选分类 ✨',
    action: '去记第一笔 →',
    goto: '/add-expense',
  },
  {
    emoji: '📊',
    title: '看图表分析',
    desc: '点「统计」看饼图和折线图，了解这个月钱花在哪了 📈 AI 还会给你写洞察报告！',
    action: '去看统计 →',
    goto: '/statistics',
  },
  {
    emoji: '🎯',
    title: '设预算 + 开启 AI',
    desc: '「预算」页让小熊帮你定月度预算，「设置」里可以开启 AI 账单管家，越用越聪明 💡',
    action: '去设置 →',
    goto: '/settings',
  },
]

function next() {
  if (current.value < steps.length - 1) current.value++
}
function prev() {
  if (current.value > 0) current.value--
}
function skip() {
  localStorage.setItem('ll_show_tutorial', '0')
  emit('close')
}
function finish() {
  localStorage.setItem('ll_show_tutorial', '0')
  emit('close')
}
function doAction() {
  const step = steps[current.value]
  if (step.goto) {
    localStorage.setItem('ll_show_tutorial', '0')
    emit('close')
    router.push(step.goto)
  }
}

onMounted(() => { current.value = 0 })
</script>

<style scoped>
.tutorial-overlay {
  position: fixed; inset: 0;
  background: rgba(74, 55, 40, 0.5);
  backdrop-filter: blur(4px);
  display: flex; align-items: center; justify-content: center;
  z-index: 9999;
  animation: fadeIn 0.25s ease;
}
@keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }

.tutorial-card {
  background: #fff;
  border-radius: 24px;
  padding: 40px 36px 28px;
  width: 100%; max-width: 420px;
  text-align: center;
  box-shadow: 0 20px 60px rgba(192, 121, 79, 0.25);
  animation: pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}
@keyframes pop {
  from { transform: scale(0.8); opacity: 0 }
  to { transform: scale(1); opacity: 1 }
}

.tutorial-progress {
  display: flex; justify-content: center; gap: 8px; margin-bottom: 20px;
}
.progress-dot {
  width: 8px; height: 8px; border-radius: 50%;
  background: #E8D5BB; transition: all 0.3s;
}
.progress-dot.active { background: #C0794F; width: 24px; border-radius: 4px; }
.progress-dot.done { background: #C0794F; }

.tutorial-emoji {
  font-size: 56px;
  margin-bottom: 16px;
  animation: bounce 0.6s ease;
}
@keyframes bounce {
  0%, 100% { transform: translateY(0) }
  50% { transform: translateY(-12px) }
}

.tutorial-title {
  font-size: 22px; font-weight: 800;
  color: #4A3728; margin: 0 0 12px;
}

.tutorial-desc {
  font-size: 15px; line-height: 1.7;
  color: #8B7560; margin: 0 0 20px;
}

.tutorial-action {
  display: inline-block;
  background: #FAF3E7; color: #C0794F;
  border: 2px dashed #E8C9A0;
  padding: 10px 22px;
  border-radius: 999px;
  font-size: 14px; font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  margin-bottom: 24px;
}
.tutorial-action:hover {
  background: #E8C9A0; transform: translateY(-2px);
}

.tutorial-footer {
  display: flex; justify-content: space-between; gap: 12px;
}

.tutorial-btn {
  flex: 1;
  padding: 12px 16px;
  border-radius: 999px;
  font-size: 14px; font-weight: 700;
  cursor: pointer;
  transition: all 0.2s;
  border: none;
}
.tutorial-btn.ghost {
  background: transparent; color: #8B7560;
}
.tutorial-btn.ghost:hover { background: #FAF3E7; }
.tutorial-btn.primary {
  background: linear-gradient(135deg, #E8C9A0, #C0794F);
  color: #fff;
}
.tutorial-btn.primary:hover { transform: translateY(-1px); }
</style>
