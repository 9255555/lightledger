<template>
  <div class="page">
    <header class="page-header">
      <h1><img :src="iconBear" class="title-bear" alt="" /> 概览</h1>
      <div class="month-picker">
        <button class="month-btn" @click="prevMonth">‹</button>
        <span class="month-label">{{ monthLabel }}</span>
        <button class="month-btn" @click="nextMonth">›</button>
      </div>
    </header>

    <!-- 生活费余额卡（核心新增） -->
    <div
      class="living-card"
      :class="{ over: balance.set && balance.remaining < 0, empty: !balance.set }"
      @click="openLivingModal"
    >
      <template v-if="balance.set">
        <div class="living-top">
          <div class="living-title"><img :src="livingIcon" class="living-title-icon" alt="" /> 本月生活费余额</div>
          <button class="edit-btn" @click.stop="openLivingModal" title="修改">✏️</button>
        </div>
        <div class="living-amount" :class="{ over: balance.remaining < 0 }">
          ¥ {{ formatMoney(Math.abs(balance.remaining)) }}
        </div>
        <div class="living-sub">
          <span v-if="balance.remaining >= 0">剩余</span>
          <span v-else>超支</span>
          · 期初 ¥{{ formatMoney(balance.living) }} · 已花 ¥{{ formatMoney(balance.spent) }}
        </div>
        <div class="living-progress-wrap">
          <div
            class="living-progress"
            :class="{ warn: balance.pct >= 80 && balance.pct < 100, over: balance.pct >= 100 }"
            :style="{ width: Math.min(balance.pct, 100) + '%' }"
          ></div>
        </div>
        <div class="living-pct-hint" :class="{ warn: balance.pct >= 80, over: balance.pct >= 100 }">
          已用 {{ balance.pct }}%
          <span v-if="balance.pct >= 100" class="hint-bad"> 🔥 超支啦！</span>
          <span v-else-if="balance.pct >= 80" class="hint-warn"> ⚠️ 快花光了</span>
        </div>
      </template>
      <template v-else>
        <div class="living-empty">
          <img :src="livingIcon" class="empty-emoji" alt="" />
          <div class="empty-text">还没设置本月生活费</div>
          <div class="empty-hint">点击这里输入，记账后自动更新余额</div>
          <div class="empty-btn">去设置 →</div>
        </div>
      </template>
    </div>

    <!-- AI 洞察卡（迭代 1 新增 —— AI 不可替代的核心） -->
    <div class="card ai-card" :class="{ loading: aiLoading }" v-if="aiInsights || aiLoading">
      <div class="ai-header">
        <span class="ai-badge">🤖 AI 洞察</span>
        <button v-if="!aiLoading" class="ai-refresh" @click="loadAiInsights" title="重新生成">🔄</button>
      </div>
      <div v-if="aiLoading" class="ai-loading">🐾 小熊正在帮你分析本月账单...</div>
      <ul v-else class="ai-list">
        <li v-for="(ins, i) in aiInsights.insights" :key="i" class="ai-item" :class="{ ai: i === 0 && aiInsights.aiUsed }">
          {{ ins }}
        </li>
      </ul>
      <div v-if="aiInsights?.aiUsed" class="ai-used-hint">✨ 其中带 AI 图标的是人工智能生成的点评</div>
    </div>

    <!-- 月度合计 · 奶油棕卡片（三张并排） -->
    <div class="summary-row">
      <div class="summary-card">
        <div class="summary-bear">🐾 本月收入</div>
        <div class="summary-value inc">¥ {{ formatMoney(monthly.income) }}</div>
        <div class="summary-sub">到 {{ monthLabel }}</div>
      </div>
      <div class="summary-card">
        <div class="summary-bear">🐾 本月支出</div>
        <div class="summary-value exp">¥ {{ formatMoney(monthly.expense) }}</div>
        <div class="summary-sub">共 {{ recent.length }} 条记录</div>
      </div>
      <div class="summary-card">
        <div class="summary-bear">🐾 总余额</div>
        <div class="summary-value" :class="{ inc: total.balance >= 0, exp: total.balance < 0 }">
          ¥ {{ formatMoney(total.balance) }}
        </div>
        <div class="summary-sub">累计收入 ¥{{ formatMoney(total.income) }}</div>
      </div>
    </div>

    <!-- 最近记录 -->
    <div class="card recent-card">
      <h3>🐾 最近 5 条</h3>
      <EmptyState v-if="!loading && recent.length === 0" text="本月还没有记录，点左侧「记账」开始吧" />
      <ul v-else class="list">
        <li v-for="item in recent" :key="item.id" class="list-item">
          <span class="icon">{{ item.category_icon }}</span>
          <div class="info">
            <div class="desc">{{ item.description || '(无描述)' }}</div>
            <div class="meta">{{ item.category_name }} · {{ item.created_at }}</div>
          </div>
          <div class="amount">-{{ formatMoney(item.amount) }}</div>
        </li>
      </ul>
    </div>

    <!-- 设置生活费弹窗 -->
    <div v-if="showModal" class="modal-mask" @click.self="closeModal">
      <div class="modal-body">
        <h4>💰 设置 {{ monthLabel }} 生活费</h4>
        <p class="modal-hint">月初输入一次就好，记账后剩余余额会自动更新</p>
        <div class="modal-field">
          <label>金额</label>
          <div class="modal-amount-wrap">
            <span class="modal-currency">¥</span>
            <input
              class="input modal-amount"
              type="number"
              step="0.01"
              min="0"
              v-model="livingInput"
              placeholder="比如 2000"
              autofocus
            />
          </div>
        </div>
        <div class="modal-actions">
          <button class="btn btn-ghost btn-sm" @click="closeModal">取消</button>
          <button class="btn btn-primary btn-sm" :disabled="Number(livingInput) <= 0" @click="saveLiving">
            保存
          </button>
        </div>
      </div>
    </div>

    <!-- 新手引导弹窗（新用户注册后首次进入触发） -->
    <Tutorial :show="showTutorial" @close="showTutorial = false" />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import EmptyState from '../components/EmptyState.vue'
import Tutorial from '../components/Tutorial.vue'
import iconBear from '../assets/bear-magnifier.jpg'
import livingIcon from '../assets/living-icon.jpg'

const api = window.lightledgerAPI
const showTutorial = ref(false)
const now = new Date()
const currentMonth = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

const summary = ref({ total: 0, byCategory: [] })
const recent = ref([])
const balance = ref({ month: '', living: 0, spent: 0, remaining: 0, pct: 0, set: false })
const monthly = ref({ month: '', income: 0, expense: 0, balance: 0 })
const total = ref({ income: 0, expense: 0, balance: 0 })
const loading = ref(false)

// AI 洞察（迭代 1 新增）
const aiInsights = ref(null)
const aiLoading = ref(false)

const showModal = ref(false)
const livingInput = ref('')

const monthLabel = computed(() => currentMonth.value.replace('-', '年') + '月')

function formatMoney(n) {
  return Number(n || 0).toFixed(2)
}

async function load() {
  loading.value = true
  try {
    summary.value = await api.expenseSummary(currentMonth.value)
    const all = await api.expenseList({ month: currentMonth.value, order: 'desc' })
    recent.value = all.slice(0, 5)
    balance.value = await api.livingBalance(currentMonth.value)
    monthly.value = await api.ledgerMonthSummary(currentMonth.value)
    total.value = await api.ledgerTotalBalance()
  } finally {
    loading.value = false
  }
  loadAiInsights() // 每月数据更新后重新跑 AI 洞察
}

// AI 洞察（迭代 1 新增）
async function loadAiInsights() {
  aiLoading.value = true
  try {
    const res = await api.aiAnalyzeMonth({
      month: currentMonth.value,
      income: monthly.value.income,
      expense: monthly.value.expense,
      byCategory: summary.value.byCategory
    })
    if (res?.ok) aiInsights.value = res
  } catch (e) {
    // AI 失败不阻塞主流程
  } finally {
    aiLoading.value = false
  }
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

function openLivingModal() {
  livingInput.value = balance.value.set ? String(balance.value.living) : ''
  showModal.value = true
}
function closeModal() { showModal.value = false }

async function saveLiving() {
  const amount = Number(livingInput.value)
  if (!amount || amount < 0) return
  await api.livingUpsert({ month: currentMonth.value, amount })
  closeModal()
  await load()
}

// 监听全局事件：其他页面记账/删记录后通知刷新
window.addEventListener('lightledger:refresh', load)

onMounted(() => {
  load()
  // 新用户注册后首次进入 → 弹新手引导
  if (localStorage.getItem('ll_show_tutorial') === '1') {
    showTutorial.value = true
  }
})
</script>

<style scoped>
.page { max-width: 880px; margin: 0 auto; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 24px; }
.page-header h1 { font-size: 22px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 10px; }
.title-bear { width: 34px; height: 34px; border-radius: var(--radius-full); object-fit: cover; box-shadow: var(--shadow-card); }

.month-picker { display: flex; align-items: center; gap: 12px; }
.month-btn {
  width: 30px; height: 30px;
  background: var(--accent-soft); color: var(--text-primary);
  border: none; border-radius: var(--radius-full);
  cursor: pointer; font-size: 16px; font-weight: 700;
  transition: background var(--dur-fast) var(--ease), transform var(--dur-fast) var(--ease);
}
.month-btn:hover { background: var(--accent); color: #fff; transform: scale(1.08); }
.month-label { font-weight: 600; color: var(--text-primary); min-width: 100px; text-align: center; }

/* ===== 生活费余额卡（新增） ===== */
.living-card {
  background: linear-gradient(135deg, var(--bg-sidebar) 0%, #D9A778 100%);
  color: var(--text-on-accent);
  border-radius: var(--radius-xl);
  padding: 24px 28px 20px;
  margin-bottom: 16px;
  box-shadow: var(--shadow-hover);
  cursor: pointer;
  transition: transform var(--dur-fast) var(--ease), box-shadow var(--dur-fast) var(--ease);
}
.living-card:hover { transform: translateY(-2px); box-shadow: 0 10px 32px rgba(107, 68, 35, 0.2); }
.living-card.over {
  background: linear-gradient(135deg, #E08A7B 0%, #C06758 100%);
}
.living-card.empty {
  background: linear-gradient(135deg, var(--bg-tag) 0%, var(--accent-soft) 100%);
  color: var(--text-primary);
  text-align: center;
  padding: 32px 24px;
}

.living-top { display: flex; justify-content: space-between; align-items: center; }
.living-title {
  font-size: 13px; opacity: 0.9; font-weight: 500;
  display: flex; align-items: center; gap: 6px;
}
.living-title-icon {
  width: 22px; height: 22px;
  border-radius: var(--radius-full);
  object-fit: cover;
  flex-shrink: 0;
  box-shadow: 0 1px 4px rgba(0,0,0,0.15);
}
.edit-btn {
  background: rgba(255,255,255,0.2); border: none; border-radius: var(--radius-full);
  width: 28px; height: 28px; color: #fff; cursor: pointer; font-size: 14px;
  display: flex; align-items: center; justify-content: center;
  transition: background var(--dur-fast) var(--ease);
}
.edit-btn:hover { background: rgba(255,255,255,0.35); }

.living-amount { font-size: 42px; font-weight: 800; margin: 8px 0 4px; letter-spacing: 1px; }
.living-amount.over { font-size: 36px; }
.living-sub { font-size: 13px; opacity: 0.85; margin-bottom: 12px; }

.living-progress-wrap {
  height: 10px; background: rgba(255,255,255,0.3);
  border-radius: var(--radius-full); overflow: hidden; margin-bottom: 8px;
}
.living-progress {
  height: 100%; background: rgba(255,255,255,0.9);
  border-radius: var(--radius-full);
  transition: width 0.5s var(--ease);
}
.living-progress.warn { background: #FFE699; }
.living-progress.over { background: #fff; }

.living-pct-hint { font-size: 12px; opacity: 0.85; }
.living-pct-hint.warn { color: #FFF3B0; }
.living-pct-hint.over { color: #fff; font-weight: 700; }

.hint-warn, .hint-bad { opacity: 1; font-weight: 600; }

/* 空状态 */
.living-empty .empty-emoji {
  width: 72px; height: 72px;
  border-radius: var(--radius-full);
  object-fit: cover;
  margin-bottom: 8px;
  box-shadow: 0 4px 14px rgba(107, 68, 35, 0.18);
}
.living-empty .empty-text { font-size: 16px; font-weight: 700; color: var(--text-primary); }
.living-empty .empty-hint { font-size: 12px; color: var(--text-secondary); margin: 4px 0 10px; }
.living-empty .empty-btn {
  display: inline-block; padding: 8px 20px;
  background: var(--accent); color: #fff;
  border-radius: var(--radius-full); font-weight: 600; font-size: 13px;
}

/* ===== 月度合计卡 ===== */
.summary-row {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-bottom: 20px;
}
.summary-card {
  background: linear-gradient(135deg, #B49370 0%, var(--accent) 100%);
  color: var(--text-on-accent);
  border-radius: var(--radius-xl);
  padding: 20px 22px;
  box-shadow: var(--shadow-card);
}
.summary-bear { font-size: 13px; opacity: 0.9; }
.summary-value { font-size: 28px; font-weight: 800; margin: 6px 0; letter-spacing: 1px; }
.summary-value.inc { color: #A8E6CF; }
.summary-value.exp { color: #FFD3B6; }
.summary-sub { font-size: 12px; opacity: 0.85; }

/* ===== 最近记录 ===== */
.card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 22px 24px;
  box-shadow: var(--shadow-card);
}
.card h3 { font-size: 16px; font-weight: 700; color: var(--text-primary); margin-bottom: 14px; }

.list { list-style: none; }
.list-item {
  display: flex; align-items: center; gap: 14px;
  padding: 12px 0; border-bottom: 1px dashed var(--border);
  transition: background var(--dur-fast) var(--ease);
}
.list-item:last-child { border-bottom: none; }
.list-item:hover { background: var(--bg-hover); border-radius: var(--radius-sm); padding-left: 8px; padding-right: 8px; }

.icon { font-size: 24px; width: 36px; text-align: center; }
.info { flex: 1; }
.desc { font-size: 14px; color: var(--text-primary); font-weight: 500; }
.meta { font-size: 12px; color: var(--text-secondary); margin-top: 3px; }
.amount { color: var(--accent-hover); font-weight: 700; font-size: 15px; }

/* ===== 弹窗 ===== */
.modal-body h4 { font-size: 17px; font-weight: 700; margin-bottom: 4px; }
.modal-hint { font-size: 12px; color: var(--text-secondary); margin-bottom: 16px; }
.modal-field label { font-size: 13px; font-weight: 600; color: var(--text-secondary); display: block; margin-bottom: 8px; }
.modal-amount-wrap {
  display: flex; align-items: center;
  background: var(--bg-input); border-radius: var(--radius-md);
  padding: 0 16px;
  border: 1.5px solid transparent;
}
.modal-amount-wrap:focus-within { border-color: var(--border-focus); box-shadow: 0 0 0 3px rgba(201, 137, 92, 0.15); }
.modal-currency { font-size: 20px; font-weight: 700; color: var(--accent); margin-right: 6px; }
.modal-amount {
  flex: 1; border: none; background: transparent; outline: none;
  font-size: 22px; font-weight: 700; padding: 10px 0;
}
.modal-amount::-webkit-outer-spin-button,
.modal-amount::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }

.modal-actions { display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px; }
.btn-sm { padding: 8px 16px; font-size: 13px; }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

/* ===== AI 洞察卡（迭代 1 新增）===== */
.ai-card {
  border-top: 3px solid var(--accent);
  background: linear-gradient(135deg, #fff8f0 0%, #fffbff 100%);
  margin-bottom: 16px;
}
.ai-card.loading { opacity: 0.7; }
.ai-header {
  display: flex; justify-content: space-between; align-items: center;
  margin-bottom: 12px;
}
.ai-badge {
  font-size: 13px; font-weight: 600;
  background: var(--accent); color: white;
  padding: 3px 10px; border-radius: 999px;
}
.ai-refresh {
  background: none; border: none; cursor: pointer;
  font-size: 16px; padding: 2px 6px;
  border-radius: 50%; transition: background 0.15s;
}
.ai-refresh:hover { background: rgba(0,0,0,0.05); }
.ai-loading {
  color: var(--text-muted); font-size: 14px;
  padding: 8px 0;
}
.ai-list { list-style: none; padding: 0; margin: 0; }
.ai-item {
  padding: 8px 0 8px 20px;
  position: relative;
  font-size: 14px; line-height: 1.6;
  color: var(--text);
  border-bottom: 1px dashed var(--border);
}
.ai-item:last-child { border-bottom: none; }
.ai-item::before {
  content: '🐾'; position: absolute; left: 0; top: 8px;
  font-size: 12px;
}
.ai-item.ai {
  background: linear-gradient(90deg, rgba(255,165,120,0.12), transparent);
  border-radius: var(--radius-sm);
  padding: 10px 12px 10px 28px;
  margin: 4px -12px;
  border-bottom: none;
}
.ai-item.ai::before { content: '🤖'; font-size: 14px; }
.ai-used-hint {
  margin-top: 8px; font-size: 11px;
  color: var(--text-muted); font-style: italic;
}
</style>
