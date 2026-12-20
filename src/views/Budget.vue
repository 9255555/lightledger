<template>
  <div class="page">
    <header class="page-header">
      <h1><img :src="iconBear" class="title-bear" alt="" /> 预算</h1>
      <div class="month-picker">
        <button class="month-btn" @click="prevMonth">‹</button>
        <span class="month-label">{{ monthLabel }}</span>
        <button class="month-btn" @click="nextMonth">›</button>
      </div>
    </header>

    <!-- 总览卡片 -->
    <div class="grid-3">
      <div class="card overview-card">
        <div class="ov-label">总预算</div>
        <div class="ov-value">¥ {{ formatMoney(totalBudget) }}</div>
      </div>
      <div class="card overview-card">
        <div class="ov-label">已支出</div>
        <div class="ov-value spent">¥ {{ formatMoney(totalSpent) }}</div>
      </div>
      <div class="card overview-card">
        <div class="ov-label" :class="{ warn: remaining < 0 }">{{ remaining >= 0 ? '剩余' : '超支' }}</div>
        <div class="ov-value" :class="{ warn: remaining < 0 }">¥ {{ formatMoney(Math.abs(remaining)) }}</div>
      </div>
    </div>

    <!-- 总进度条 -->
    <div v-if="totalBudget > 0" class="card progress-card">
      <div class="progress-bar-wrap">
        <div
          class="progress-bar"
          :class="{ danger: totalSpent > totalBudget }"
          :style="{ width: progressPct + '%' }"
        ></div>
      </div>
      <div class="progress-info">
        <span>已用 {{ progressPct }}%</span>
        <span v-if="progressPct >= 80 && progressPct < 100" class="hint-warn">⚠️ 快超支了，注意控制</span>
        <span v-if="progressPct >= 100" class="hint-danger">🔥 已超支！</span>
      </div>
    </div>

    <!-- AI 预算建议（迭代 1 新增） -->
    <div class="card ai-budget-card" :class="{ loading: aiLoading }" v-if="aiSuggestions || aiLoading">
      <div class="ai-header-row">
        <div class="ai-title">🤖 小熊帮你定预算</div>
        <button class="btn btn-ghost btn-sm" @click="loadAiSuggestions" :disabled="aiLoading">
          {{ aiLoading ? '思考中...' : '🔄 再算一次' }}
        </button>
      </div>

      <div v-if="aiLoading" class="ai-loading">🐾 小熊翻着上月账本给你建议...</div>

      <template v-else>
        <div class="ai-summary" v-if="aiSuggestions.aiSummary">
          {{ aiSuggestions.aiSummary }}
        </div>
        <div v-if="aiSuggestions.suggestions.length === 0" class="ai-empty">
          还没有上月消费数据，先去记几笔账吧 🐻
        </div>
        <div v-else class="ai-suggest-list">
          <div v-for="s in aiSuggestions.suggestions" :key="s.categoryId" class="ai-suggest-row">
            <span class="ai-suggest-icon">{{ s.categoryIcon }}</span>
            <div class="ai-suggest-info">
              <div class="ai-suggest-name">{{ s.categoryName }}</div>
              <div class="ai-suggest-reason">{{ s.reason }}</div>
            </div>
            <div class="ai-suggest-action">
              <span class="ai-suggest-amount">¥ {{ formatMoney(s.suggestion) }}</span>
              <button class="btn btn-ghost btn-xs" @click="applySuggestion(s)">应用</button>
            </div>
          </div>
        </div>
        <button
          v-if="aiSuggestions.suggestions.length > 0"
          class="btn btn-primary btn-sm ai-apply-all"
          @click="applyAllSuggestions"
        >一键应用全部建议</button>
      </template>
    </div>

    <!-- 预算执行明细 -->
    <div class="card exec-card">
      <h3>🐾 分类执行情况</h3>
      <div v-if="execution.length" class="exec-list">
        <div v-for="cat in execution" :key="cat.category_id" class="exec-row">
          <span class="exec-icon">{{ cat.category_icon }}</span>
          <div class="exec-info">
            <div class="exec-name">{{ cat.category_name }}</div>
            <div class="exec-bar-wrap">
              <div
                class="exec-bar"
                :class="{ warn: cat.execPct >= 80 && cat.execPct < 100, danger: cat.execPct >= 100 }"
                :style="{ width: Math.min(cat.execPct, 100) + '%' }"
              ></div>
            </div>
          </div>
          <div class="exec-col-edit">
            <input
              class="input input-sm"
              type="number"
              step="0.01"
              min="0"
              :value="cat.budget"
              @change="updateBudget(cat.category_id, $event)"
              placeholder="0"
            />
          </div>
          <div class="exec-col-spent">
            <div class="exec-spent">¥ {{ formatMoney(cat.spent) }}</div>
            <div class="exec-pct" :class="{ warn: cat.execPct >= 80, danger: cat.execPct >= 100 }">
              {{ cat.execPct }}%
            </div>
          </div>
        </div>
      </div>
      <div v-else class="empty-hint">本月还没有消费记录，先去记账吧 🐾</div>
    </div>

    <!-- 快速设置：给所有分类批量设预算 -->
    <div class="card quick-card">
      <h3>⚡ 快速设置</h3>
      <div class="quick-row">
        <label>给所有未设预算的分类统一添加</label>
        <div class="quick-actions">
          <input
            class="input input-sm"
            type="number"
            step="0.01"
            min="0"
            v-model.number="quickAmount"
            placeholder="比如 200"
            style="width: 120px"
          />
          <button class="btn btn-ghost btn-sm" @click="quickFill" :disabled="quickAmount <= 0">批量应用</button>
          <button class="btn btn-sm danger" @click="clearAll">清空本月预算</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import iconBear from '../assets/bear-box.jpg'

const api = window.lightledgerAPI
const now = new Date()
const currentMonth = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

const execution = ref([])
const quickAmount = ref(200)

// AI 预算建议（迭代 1 新增）
const aiSuggestions = ref(null)
const aiLoading = ref(false)

const monthLabel = computed(() => currentMonth.value.replace('-', '年') + '月')

function formatMoney(n) {
  return Number(n || 0).toFixed(2)
}

const totalBudget = computed(() => execution.value.reduce((s, c) => s + Number(c.budget || 0), 0))
const totalSpent = computed(() => execution.value.reduce((s, c) => s + Number(c.spent || 0), 0))
const remaining = computed(() => totalBudget.value - totalSpent.value)
const progressPct = computed(() => {
  if (!totalBudget.value) return 0
  return Math.round((totalSpent.value / totalBudget.value) * 100)
})

async function load() {
  const raw = await api.budgetExecution(currentMonth.value)
  // 计算执行百分比
  execution.value = raw.map(r => ({
    ...r,
    execPct: Number(r.budget) > 0 ? Math.round((Number(r.spent) / Number(r.budget)) * 100) : 0
  }))
}

async function updateBudget(category_id, ev) {
  const amount = Number(ev.target.value) || 0
  await api.budgetUpsert({ category_id, amount, month: currentMonth.value })
  await load()
}

async function quickFill() {
  if (quickAmount.value <= 0) return
  // 找到所有预算为 0 或未在 execution 中的分类，给它们设 quickAmount
  const allCats = await api.categoryList()
  const existing = execution.value.map(e => e.category_id)
  const targets = allCats.filter(c => !existing.includes(c.id))
  for (const cat of targets) {
    await api.budgetUpsert({ category_id: cat.id, amount: quickAmount.value, month: currentMonth.value })
  }
  await load()
}

async function clearAll() {
  // 把所有当前预算设为 0（upsert 覆盖）
  for (const cat of execution.value) {
    await api.budgetUpsert({ category_id: cat.category_id, amount: 0, month: currentMonth.value })
  }
  await load()
}

// ===== AI 预算建议（迭代 1 新增）=====
function getPrevMonth() {
  const [y, m] = currentMonth.value.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

async function loadAiSuggestions() {
  aiLoading.value = true
  try {
    const living = await api.livingBalance(currentMonth.value)
    const res = await api.aiSuggestBudget({
      lastMonth: getPrevMonth(),
      living: living.living || 0
    })
    if (res?.ok) aiSuggestions.value = res
  } catch (e) {
    // 静默失败
  } finally {
    aiLoading.value = false
  }
}

async function applySuggestion(s) {
  await api.budgetUpsert({
    category_id: s.categoryId,
    amount: s.suggestion,
    month: currentMonth.value
  })
  await load()
}

async function applyAllSuggestions() {
  if (!aiSuggestions.value?.suggestions?.length) return
  for (const s of aiSuggestions.value.suggestions) {
    await api.budgetUpsert({
      category_id: s.categoryId,
      amount: s.suggestion,
      month: currentMonth.value
    })
  }
  await load()
}

function prevMonth() {
  const [y, m] = currentMonth.value.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  currentMonth.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  load()
}
function nextMonth() {
  const [y, m] = currentMonth.value.split('-').map(Number)
  const d = new Date(y, m, 1)
  currentMonth.value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
  load()
}

onMounted(load)
</script>

<style scoped>
.page { max-width: 900px; margin: 0 auto; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.page-header h1 { font-size: 22px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 10px; }
.title-bear { width: 34px; height: 34px; border-radius: var(--radius-full); object-fit: cover; box-shadow: var(--shadow-card); }

.month-picker { display: flex; align-items: center; gap: 12px; }
.month-btn {
  width: 30px; height: 30px;
  background: var(--accent-soft); color: var(--text-primary);
  border: none; border-radius: var(--radius-full);
  cursor: pointer; font-size: 16px; font-weight: 700;
}
.month-btn:hover { background: var(--accent); color: #fff; transform: scale(1.08); transition: all var(--dur-fast); }
.month-label { font-weight: 600; color: var(--text-primary); min-width: 100px; text-align: center; }

.grid-3 { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 16px; }

.card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 20px 24px;
  box-shadow: var(--shadow-card);
  margin-bottom: 16px;
}
.card h3 { font-size: 15px; font-weight: 700; color: var(--text-primary); margin-bottom: 14px; }

.overview-card { text-align: center; padding: 22px; }
.ov-label { font-size: 13px; color: var(--text-secondary); font-weight: 500; margin-bottom: 6px; }
.ov-label.warn { color: var(--danger); }
.ov-value { font-size: 28px; font-weight: 800; color: var(--text-primary); }
.ov-value.spent { color: var(--accent); }
.ov-value.warn { color: var(--danger); }

.progress-card { padding: 20px 24px; }
.progress-bar-wrap { height: 14px; background: var(--bg-input); border-radius: var(--radius-full); overflow: hidden; }
.progress-bar {
  height: 100%; background: var(--accent);
  border-radius: var(--radius-full);
  transition: width 0.5s var(--ease);
}
.progress-bar.danger { background: var(--danger); }
.progress-info {
  display: flex; justify-content: space-between; align-items: center;
  margin-top: 10px; font-size: 13px; color: var(--text-secondary);
}
.hint-warn { color: var(--accent-hover); }
.hint-danger { color: var(--danger); font-weight: 700; }

.exec-list { display: flex; flex-direction: column; gap: 14px; }
.exec-row {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 4px;
}
.exec-icon { font-size: 24px; width: 32px; text-align: center; }
.exec-info { flex: 1; }
.exec-name { font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 6px; }
.exec-bar-wrap { height: 8px; background: var(--bg-input); border-radius: var(--radius-full); overflow: hidden; }
.exec-bar { height: 100%; background: var(--success); border-radius: var(--radius-full); transition: width 0.4s var(--ease); }
.exec-bar.warn { background: var(--accent); }
.exec-bar.danger { background: var(--danger); }

.input-sm { padding: 6px 10px; font-size: 13px; width: 90px; text-align: center; }

.exec-col-edit { width: 90px; }
.exec-col-spent { width: 110px; text-align: right; }
.exec-spent { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.exec-pct { font-size: 11px; color: var(--text-muted); }
.exec-pct.warn { color: var(--accent-hover); font-weight: 600; }
.exec-pct.danger { color: var(--danger); font-weight: 700; }

.quick-row { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.quick-actions { display: flex; gap: 10px; align-items: center; }
.danger { background: var(--danger); color: #fff; }

.empty-hint {
  text-align: center; padding: 30px 20px;
  color: var(--text-muted); font-size: 14px;
}

/* ===== AI 预算建议卡（迭代 1 新增）===== */
.ai-budget-card {
  border-top: 3px solid var(--accent);
  background: linear-gradient(135deg, #fff8f0 0%, #fffaf5 100%);
}
.ai-budget-card.loading { opacity: 0.7; }

.ai-header-row {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 14px;
}
.ai-title {
  font-size: 15px; font-weight: 700; color: var(--text-primary);
}
.ai-loading {
  color: var(--text-muted); font-size: 14px; padding: 12px 0;
}
.ai-empty {
  color: var(--text-muted); font-size: 14px; padding: 10px 0;
}

.ai-summary {
  background: rgba(255,165,120,0.12);
  padding: 12px 16px; border-radius: var(--radius-sm);
  font-size: 14px; line-height: 1.6; color: var(--text-primary);
  margin-bottom: 14px; font-weight: 500;
  border-left: 3px solid var(--accent);
}

.ai-suggest-list {
  display: flex; flex-direction: column; gap: 10px;
  margin-bottom: 14px;
}
.ai-suggest-row {
  display: flex; align-items: center; gap: 12px;
  padding: 10px 14px;
  background: rgba(255,255,255,0.7);
  border-radius: var(--radius-md);
  transition: background var(--dur-fast);
}
.ai-suggest-row:hover { background: rgba(255,255,255,1); }
.ai-suggest-icon { font-size: 22px; width: 30px; text-align: center; }
.ai-suggest-info { flex: 1; }
.ai-suggest-name { font-size: 13px; font-weight: 600; color: var(--text-primary); }
.ai-suggest-reason { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
.ai-suggest-action {
  display: flex; align-items: center; gap: 8px;
}
.ai-suggest-amount {
  font-size: 14px; font-weight: 700; color: var(--accent);
}
.btn-xs { padding: 4px 10px; font-size: 12px; }
.ai-apply-all {
  width: 100%; margin-top: 6px;
}
</style>
