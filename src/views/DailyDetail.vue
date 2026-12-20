<template>
  <div class="page">
    <header class="page-header">
      <h1><img :src="iconBear" class="title-bear" alt="" /> 每日消费</h1>
      <div class="month-picker">
        <button class="month-btn" @click="prevMonth">‹</button>
        <span class="month-label">{{ monthLabel }}</span>
        <button class="month-btn" @click="nextMonth">›</button>
      </div>
    </header>

    <!-- 日历格子 -->
    <div class="card calendar-card">
      <div class="cal-header">
        <span v-for="d in ['日','一','二','三','四','五','六']" :key="d" class="cal-weekday">{{ d }}</span>
      </div>
      <div class="cal-grid">
        <div
          v-for="(cell, i) in cells"
          :key="i"
          class="cal-cell"
          :class="{
            empty: !cell,
            today: cell === todayStr,
            selected: cell === selectedDay,
            hasData: cell && dailyMap[cell]
          }"
          @click="cell && (selectedDay = cell)"
        >
          <template v-if="cell">
            <div class="cal-day">{{ Number(cell.slice(-2)) }}</div>
            <div v-if="dailyMap[cell]" class="cal-sub">
              <span v-if="dailyMap[cell].expense" class="cal-exp">-{{ formatShort(dailyMap[cell].expense) }}</span>
              <span v-if="dailyMap[cell].income" class="cal-inc">+{{ formatShort(dailyMap[cell].income) }}</span>
            </div>
          </template>
        </div>
      </div>
    </div>

    <!-- 当日明细 -->
    <div class="card detail-card">
      <h3>🐾 {{ selectedDay || '请选一天' }} 明细</h3>

      <div v-if="detail" class="detail-wrap">
        <!-- 当日汇总 -->
        <div class="detail-summary">
          <div class="sum-item">
            <div class="sum-label">收入</div>
            <div class="sum-value inc">+¥ {{ formatMoney(detail.incomeTotal) }}</div>
          </div>
          <div class="sum-item">
            <div class="sum-label">支出</div>
            <div class="sum-value exp">-¥ {{ formatMoney(detail.expenseTotal) }}</div>
          </div>
          <div class="sum-item">
            <div class="sum-label">净额</div>
            <div class="sum-value" :class="detail.net >= 0 ? 'inc' : 'exp'">
              {{ detail.net >= 0 ? '+' : '' }}¥ {{ formatMoney(detail.net) }}
            </div>
          </div>
        </div>

        <!-- 收入明细 -->
        <template v-if="detail.income.length">
          <h4 class="list-title">💵 收入 ({{ detail.income.length }})</h4>
          <ul class="list">
            <li v-for="item in detail.income" :key="'i-'+item.id" class="list-item">
              <span class="icon">{{ item.category_icon }}</span>
              <div class="info">
                <div class="desc">{{ item.description || '(无描述)' }}</div>
                <div class="meta">{{ item.category_name }} · {{ item.created_at }}</div>
              </div>
              <div class="amount inc">+{{ formatMoney(item.amount) }}</div>
            </li>
          </ul>
        </template>

        <!-- 支出明细 -->
        <template v-if="detail.expense.length">
          <h4 class="list-title">🍚 支出 ({{ detail.expense.length }})</h4>
          <ul class="list">
            <li v-for="item in detail.expense" :key="'e-'+item.id" class="list-item">
              <span class="icon">{{ item.category_icon }}</span>
              <div class="info">
                <div class="desc">{{ item.description || '(无描述)' }}</div>
                <div class="meta">{{ item.category_name }} · {{ item.created_at }}</div>
              </div>
              <div class="amount exp">-{{ formatMoney(item.amount) }}</div>
            </li>
          </ul>
        </template>

        <div v-if="!detail.income.length && !detail.expense.length" class="empty">这天没有记录 🐾</div>
      </div>

      <div v-else class="empty">点日历上某一天查看收支明细</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import iconBear from '../assets/bear-draw.jpg'

const api = window.lightledgerAPI
const now = new Date()
const currentMonth = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
const selectedDay = ref('')
const dailyMap = ref({})  // { '2026-12-01': { income: 100, expense: 50 } }
const detail = ref(null)

const monthLabel = computed(() => {
  const [y, m] = currentMonth.value.split('-').map(Number)
  return `${y} 年 ${m} 月`
})

const todayStr = computed(() => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`
})

function formatMoney(n) { return Number(n || 0).toFixed(2) }
function formatShort(n) {
  const v = Number(n || 0)
  if (v >= 10000) return (v/10000).toFixed(1) + 'w'
  if (v >= 1000) return (v/1000).toFixed(1) + 'k'
  return v.toFixed(0)
}

function buildCalendarCells(yyyymm) {
  const [y, m] = yyyymm.split('-').map(Number)
  const firstDay = new Date(y, m - 1, 1)
  const lastDay = new Date(y, m, 0)
  const startWeekday = firstDay.getDay()  // 0=Sun
  const daysInMonth = lastDay.getDate()
  const cells = []
  for (let i = 0; i < startWeekday; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(`${yyyymm}-${String(d).padStart(2,'0')}`)
  }
  return cells
}

const cells = computed(() => buildCalendarCells(currentMonth.value))

async function loadMonth() {
  const rows = await api.ledgerMonthDaily(currentMonth.value)
  const map = {}
  for (const r of rows) map[r.day] = { income: r.income, expense: r.expense }
  dailyMap.value = map
}

async function loadDay(day) {
  if (!day) { detail.value = null; return }
  detail.value = await api.ledgerDailyDetail(day)
}

watch(selectedDay, loadDay)
watch(currentMonth, loadMonth)

function prevMonth() {
  const [y, m] = currentMonth.value.split('-').map(Number)
  const d = new Date(y, m - 2, 1)
  currentMonth.value = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
  selectedDay.value = ''
}
function nextMonth() {
  const [y, m] = currentMonth.value.split('-').map(Number)
  const d = new Date(y, m, 1)
  currentMonth.value = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`
  selectedDay.value = ''
}

async function init() {
  await loadMonth()
  selectedDay.value = todayStr.value
  await loadDay(selectedDay.value)
}

// 监听刷新
window.addEventListener('lightledger:refresh', async () => {
  await loadMonth()
  if (selectedDay.value) await loadDay(selectedDay.value)
})

onMounted(init)
</script>

<style scoped>
.page { max-width: 820px; margin: 0 auto; }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; }
.page-header h1 { font-size: 22px; font-weight: 700; display: flex; align-items: center; gap: 10px; }
.title-bear { width: 34px; height: 34px; border-radius: var(--radius-full); object-fit: cover; box-shadow: var(--shadow-card); }

.month-picker { display: flex; align-items: center; gap: 12px; }
.month-btn {
  width: 32px; height: 32px; border-radius: var(--radius-full); border: none;
  background: var(--bg-card); font-size: 18px; font-weight: 700; cursor: pointer;
  box-shadow: var(--shadow-card);
}
.month-btn:hover { background: var(--accent); color: #fff; }
.month-label { font-weight: 600; min-width: 90px; text-align: center; }

.card { background: var(--bg-card); border-radius: var(--radius-xl); padding: 20px; margin-bottom: 20px; box-shadow: var(--shadow-card); }

/* 日历 */
.calendar-card { padding: 16px; }
.cal-header { display: grid; grid-template-columns: repeat(7, 1fr); text-align: center; margin-bottom: 8px; }
.cal-weekday { font-size: 12px; opacity: 0.6; font-weight: 600; padding: 6px 0; }
.cal-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
.cal-cell {
  min-height: 58px; border-radius: 10px; display: flex; flex-direction: column;
  align-items: center; justify-content: center; padding: 4px;
  cursor: pointer; transition: all 0.15s; position: relative;
  background: rgba(255,255,255,0.4);
}
.cal-cell:not(.empty):hover { background: rgba(180,147,112,0.15); }
.cal-cell.empty { background: transparent; cursor: default; }
.cal-cell.today { background: rgba(255,211,182,0.6); font-weight: 700; }
.cal-cell.selected { background: var(--accent); color: #fff; box-shadow: var(--shadow-card); }
.cal-cell.selected .cal-exp, .cal-cell.selected .cal-inc { color: rgba(255,255,255,0.85); }
.cal-cell.hasData { border: 1.5px solid rgba(180,147,112,0.5); }
.cal-day { font-size: 14px; font-weight: 600; }
.cal-sub { font-size: 10px; line-height: 1.3; margin-top: 2px; text-align: center; }
.cal-exp { color: #C0794F; }
.cal-inc { color: #2D9C6F; }

/* 明细 */
.detail-card h3 { font-size: 15px; margin-bottom: 16px; }

.detail-summary { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 16px; }
.sum-item { background: rgba(255,255,255,0.6); border-radius: 10px; padding: 12px; text-align: center; }
.sum-label { font-size: 11px; opacity: 0.6; margin-bottom: 4px; }
.sum-value { font-size: 18px; font-weight: 800; }
.sum-value.inc { color: #2D9C6F; }
.sum-value.exp { color: #C0794F; }

.list-title { font-size: 13px; margin: 16px 0 8px; opacity: 0.7; }
.list-title:first-of-type { margin-top: 0; }
.list { list-style: none; padding: 0; margin: 0; }
.list-item { display: flex; align-items: center; gap: 12px; padding: 10px 8px; border-radius: 8px; }
.list-item:hover { background: rgba(255,255,255,0.5); }
.icon { font-size: 22px; }
.info { flex: 1; min-width: 0; }
.desc { font-weight: 600; font-size: 14px; }
.meta { font-size: 11px; opacity: 0.55; margin-top: 2px; }
.amount { font-weight: 700; }
.amount.inc { color: #2D9C6F; }
.amount.exp { color: #C0794F; }

.empty { text-align: center; padding: 32px; opacity: 0.6; font-size: 14px; }
</style>
