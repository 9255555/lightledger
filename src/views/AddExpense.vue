<template>
  <div class="page">
    <h1 class="page-title"><img :src="iconBear" class="title-bear" alt="" /> 记账</h1>
    <p class="page-sub">写一笔消费，小熊帮你理清楚</p>

    <div class="card form-card">
      <!-- 金额 -->
      <div class="field">
        <label class="field-label">金额</label>
        <div class="amount-wrap">
          <span class="currency">¥</span>
          <input
            class="input amount-input"
            type="number"
            step="0.01"
            min="0"
            v-model="form.amount"
            placeholder="0.00"
            @input="onAmountChange"
            ref="amountRef"
          />
        </div>
      </div>

      <!-- 描述 + AI 自动识别 -->
      <div class="field">
        <label class="field-label">描述</label>
        <div class="desc-row">
          <input
            class="input desc-input"
            type="text"
            v-model="form.description"
            placeholder="比如：食堂午饭、地铁、奶茶..."
            @input="onDescChange"
          />
          <button
            v-if="aiSuggestion"
            class="btn btn-sm ai-btn"
            title="点击采用 AI 推荐"
            @click="acceptAi"
          >
            🤖 推荐 {{ aiSuggestion.icon }} {{ aiSuggestion.name }}
          </button>
        </div>
        <div v-if="aiLoading" class="ai-hint">小熊正在帮你识别分类... 🐾</div>
        <div v-else-if="aiHint" class="ai-hint warn">{{ aiHint }}</div>
      </div>

      <!-- 分类选择 -->
      <div class="field">
        <label class="field-label">选择分类</label>
        <div class="category-grid">
          <div
            v-for="cat in categories"
            :key="cat.id"
            class="category-chip"
            :class="{ active: form.category_id === cat.id, ai: aiSuggestion?.id === cat.id }"
            @click="form.category_id = cat.id"
          >
            <span class="cat-icon">{{ cat.icon }}</span>
            <span class="cat-name">{{ cat.name }}</span>
          </div>
        </div>
      </div>

      <!-- 提交按钮 -->
      <div class="actions">
        <button class="btn btn-ghost" @click="reset">清空</button>
        <button
          class="btn btn-primary submit-btn"
          :disabled="!canSubmit || submitting"
          @click="submit"
        >
          <span v-if="submitting">保存中...</span>
          <span v-else>🐾 保存这笔</span>
        </button>
      </div>
    </div>

    <!-- 最近记录 -->
    <div v-if="recent.length" class="card recent-card">
      <h3>🐾 最近记了这些</h3>
      <ul class="recent-list">
        <li v-for="item in recent" :key="item.id" class="recent-item">
          <span class="rec-icon">{{ item.category_icon }}</span>
          <div class="rec-info">
            <div class="rec-desc">{{ item.description || '(无描述)' }}</div>
            <div class="rec-meta">{{ item.category_name }} · {{ item.created_at }}</div>
          </div>
          <div class="rec-amount">-{{ formatMoney(item.amount) }}</div>
          <button class="rec-del" title="删除" @click="remove(item.id)">✕</button>
        </li>
      </ul>
    </div>

    <!-- 成功提示 -->
    <div v-if="toast" class="toast">🐾 已保存！</div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, nextTick } from 'vue'
import iconBear from '../assets/bear-wave.jpg'

const api = window.lightledgerAPI

const categories = ref([])
const recent = ref([])
const aiSuggestion = ref(null)
const aiLoading = ref(false)
const submitting = ref(false)
const toast = ref(false)
const amountRef = ref(null)

const form = reactive({
  amount: '',
  description: '',
  category_id: null,
  ai_classified: false
})

const canSubmit = computed(() =>
  Number(form.amount) > 0 && form.category_id != null
)

function formatMoney(n) {
  return Number(n || 0).toFixed(2)
}

async function loadCategories() {
  categories.value = await api.categoryList()
}

async function loadRecent() {
  const all = await api.expenseList({ order: 'desc' })
  recent.value = all.slice(0, 5)
}

// 描述变化 → AI 推荐分类
let aiTimer = null
const aiHint = ref('') // AI 状态提示（迭代 2 新增）
async function onDescChange() {
  aiSuggestion.value = null
  aiHint.value = ''
  if (aiTimer) clearTimeout(aiTimer)
  const desc = form.description.trim()
  if (!desc || !form.amount) return

  aiTimer = setTimeout(async () => {
    aiLoading.value = true
    try {
      const res = await api.aiClassify(desc, Number(form.amount))
      if (res && res.ok !== false) {
        // 找到对应的 category
        const matched = categories.value.find(c =>
          c.name === res.categoryName || c.name.includes(res.categoryName)
        )
        if (matched) {
          aiSuggestion.value = { id: matched.id, name: matched.name, icon: matched.icon, confidence: res.confidence }
          // 如果置信度高，自动选中
          if (res.confidence >= 0.95) {
            form.category_id = matched.id
            form.ai_classified = true
          }
        }
      } else if (res?.reason) {
        // 规则和 AI 都没认出时，给个轻提示（迭代 2 新增）
        aiHint.value = '🤔 ' + res.reason
      }
    } catch (e) {
      // AI 断网等 —— 静默降级，规则层应该已经覆盖了
      console.debug('[aiClassify] catch:', e.message)
    } finally {
      aiLoading.value = false
    }
  }, 400)
}

function onAmountChange() {
  // 金额变化也触发一次 AI
  if (form.description.trim()) onDescChange()
}

function acceptAi() {
  if (aiSuggestion.value) {
    form.category_id = aiSuggestion.value.id
    form.ai_classified = true
  }
}

function reset() {
  form.amount = ''
  form.description = ''
  form.category_id = null
  form.ai_classified = false
  aiSuggestion.value = null
  nextTick(() => amountRef.value?.focus())
}

async function submit() {
  if (!canSubmit.value || submitting.value) return
  submitting.value = true
  try {
    await api.expenseCreate({
      amount: Number(form.amount),
      description: form.description.trim(),
      category_id: form.category_id,
      ai_classified: form.ai_classified
    })
    toast.value = true
    setTimeout(() => toast.value = false, 1500)
    reset()
    await loadRecent()
    // 通知 Dashboard 刷新余额
    window.dispatchEvent(new CustomEvent('lightledger:refresh'))
  } finally {
    submitting.value = false
  }
}

async function remove(id) {
  await api.expenseDelete(id)
  await loadRecent()
}

onMounted(async () => {
  await loadCategories()
  await loadRecent()
  nextTick(() => amountRef.value?.focus())
})
</script>

<style scoped>
.page { max-width: 720px; margin: 0 auto; }
.page-title { font-size: 22px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 10px; }
.title-bear { width: 34px; height: 34px; border-radius: var(--radius-full); object-fit: cover; box-shadow: var(--shadow-card); }
.page-sub { font-size: 13px; color: var(--text-secondary); margin-bottom: 20px; }

/* 表单卡片 */
.form-card { padding: 28px 32px; }
.field { margin-bottom: 22px; }
.field-label {
  display: block; font-size: 13px; font-weight: 600;
  color: var(--text-secondary); margin-bottom: 8px;
}

/* 金额 */
.amount-wrap {
  display: flex; align-items: center;
  background: var(--bg-input); border-radius: var(--radius-md);
  border: 1.5px solid transparent;
  padding: 0 16px;
  transition: border-color var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease);
}
.amount-wrap:focus-within { border-color: var(--border-focus); box-shadow: 0 0 0 3px rgba(201, 137, 92, 0.15); }
.currency { font-size: 22px; font-weight: 700; color: var(--accent); margin-right: 8px; }
.amount-input {
  flex: 1; background: transparent; border: none; outline: none;
  font-size: 32px; font-weight: 700; color: var(--text-primary);
  padding: 12px 0;
}
.amount-input::-webkit-outer-spin-button,
.amount-input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
.amount-input[type=number] { -moz-appearance: textfield; }

/* 描述 */
.desc-row { display: flex; gap: 10px; align-items: center; }
.desc-input { flex: 1; }
.ai-btn { white-space: nowrap; background: var(--bg-tag); color: var(--text-primary); }
.ai-btn:hover { background: var(--accent-soft); }
.ai-hint { font-size: 12px; color: var(--text-muted); margin-top: 6px; }
.ai-hint.warn { color: var(--accent-hover); }

/* 分类 */
.category-grid {
  display: grid; grid-template-columns: repeat(5, 1fr);
  gap: 10px;
}
.category-chip {
  display: flex; flex-direction: column; align-items: center; gap: 6px;
  padding: 14px 8px;
  background: var(--bg-input);
  border: 2px solid transparent;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: all var(--dur-fast) var(--ease);
  user-select: none;
}
.category-chip:hover { background: var(--bg-hover); transform: translateY(-2px); }
.category-chip.active {
  background: var(--bg-tag);
  border-color: var(--accent);
  box-shadow: 0 4px 12px rgba(201, 137, 92, 0.25);
}
.category-chip.ai:not(.active) { border-color: var(--success); }
.cat-icon { font-size: 26px; }
.cat-name { font-size: 12px; font-weight: 500; color: var(--text-primary); white-space: nowrap; }

/* 操作按钮 */
.actions { display: flex; justify-content: flex-end; gap: 12px; margin-top: 24px; }
.submit-btn { padding: 12px 28px; font-size: 15px; }
.submit-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; box-shadow: none; }

/* 最近记录 */
.recent-card { margin-top: 20px; }
.recent-card h3 { font-size: 16px; font-weight: 700; color: var(--text-primary); margin-bottom: 14px; }
.recent-list { list-style: none; }
.recent-item {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 4px; border-bottom: 1px dashed var(--border);
}
.recent-item:last-child { border-bottom: none; }
.rec-icon { font-size: 22px; width: 32px; text-align: center; }
.rec-info { flex: 1; }
.rec-desc { font-size: 13px; color: var(--text-primary); font-weight: 500; }
.rec-meta { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
.rec-amount { font-weight: 700; color: var(--accent-hover); font-size: 14px; }
.rec-del {
  background: none; border: none; color: var(--text-muted);
  cursor: pointer; font-size: 14px; padding: 4px 8px;
  border-radius: var(--radius-full);
}
.rec-del:hover { color: var(--danger); background: rgba(224, 138, 123, 0.1); }

/* Toast */
.toast {
  position: fixed; bottom: 40px; left: 50%;
  transform: translateX(-50%);
  background: var(--success); color: #fff;
  padding: 10px 24px; border-radius: var(--radius-full);
  font-weight: 600; font-size: 14px;
  box-shadow: var(--shadow-hover);
  z-index: 100;
  animation: slideUp 0.25s var(--ease);
}

@keyframes slideUp {
  from { opacity: 0; transform: translate(-50%, 12px); }
  to   { opacity: 1; transform: translate(-50%, 0); }
}
</style>
