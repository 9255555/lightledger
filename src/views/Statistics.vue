<template>
  <div class="page">
    <header class="page-header">
      <h1><img :src="iconBear" class="title-bear" alt="" /> 统计</h1>
      <div class="month-picker">
        <button class="month-btn" @click="prevMonth">‹</button>
        <span class="month-label">{{ monthLabel }}</span>
        <button class="month-btn" @click="nextMonth">›</button>
      </div>
    </header>

    <!-- 月度合计：收入 / 支出 / 净额 三卡 -->
    <div class="summary-row">
      <div class="card summary-card inc-card">
        <h3>本月收入</h3>
        <div class="summary-value">¥ {{ formatMoney(incomeSummary.total) }}</div>
        <div class="summary-meta">共 {{ incomeSummary.byCategory?.length || 0 }} 类</div>
      </div>
      <div class="card summary-card exp-card">
        <h3>本月支出</h3>
        <div class="summary-value">¥ {{ formatMoney(summary.total) }}</div>
        <div class="summary-meta">共 {{ summary.byCategory?.length || 0 }} 类 · {{ expenseDailyTotals.length }} 天有记录</div>
      </div>
      <div class="card summary-card net-card">
        <h3>本月净额</h3>
        <div class="summary-value" :class="netClass">¥ {{ formatMoney(incomeSummary.total - summary.total) }}</div>
        <div class="summary-meta">
          <span v-if="incomeSummary.total >= summary.total">收支平衡</span>
          <span v-else>超支啦</span>
        </div>
      </div>
    </div>

    <!-- 饼图双列：支出分类 + 收入分类 -->
    <div class="grid-2">
      <div class="card chart-card">
        <h3>支出分类占比</h3>
        <div v-if="pieExpenseData.datasets[0].data.length" class="chart-wrap">
          <Doughnut :data="pieExpenseData" :options="pieExpenseOptions" />
        </div>
        <div v-else class="empty-hint">本月还没有支出哦</div>
      </div>

      <div class="card chart-card">
        <h3>收入分类占比</h3>
        <div v-if="pieIncomeData.datasets[0].data.length" class="chart-wrap">
          <Doughnut :data="pieIncomeData" :options="pieIncomeOptions" />
        </div>
        <div v-else class="empty-hint">本月还没有收入哦</div>
      </div>
    </div>

    <!-- 每日收支趋势 -->
    <div class="card chart-card trend-card">
      <h3>每日收支趋势</h3>
      <div v-if="lineData.datasets.some(d => d.data.length)" class="chart-wrap tall">
        <Line :data="lineData" :options="lineOptions" />
      </div>
      <div v-else class="empty-hint">本月还没有记录哦</div>
    </div>

    <!-- 收入分类明细 -->
    <div class="card detail-card">
      <h3>收入分类明细</h3>
      <div v-if="incomeSummary.byCategory?.length" class="category-detail">
        <div
          v-for="cat in incomeSummary.byCategory"
          :key="cat.id"
          class="cat-row"
        >
          <div class="cat-info">
            <div class="cat-name">{{ cat.name }}</div>
            <div class="cat-bar-wrap">
              <div
                class="cat-bar inc-bar"
                :style="{ width: incomePct(cat.amount) + '%', background: incColors[incomeSummary.byCategory.indexOf(cat) % incColors.length] }"
              ></div>
            </div>
          </div>
          <div class="cat-amount-col">
            <div class="cat-amount inc">+¥ {{ formatMoney(cat.amount) }}</div>
            <div class="cat-pct">{{ incomePct(cat.amount) }}%</div>
          </div>
        </div>
      </div>
      <div v-else class="empty-hint">本月还没有收入哦</div>
    </div>

    <!-- 支出分类明细 -->
    <div class="card detail-card">
      <h3>支出分类明细</h3>
      <div v-if="summary.byCategory?.length" class="category-detail">
        <div
          v-for="cat in summary.byCategory"
          :key="cat.id"
          class="cat-row"
        >
          <div class="cat-info">
            <div class="cat-name">{{ cat.name }}</div>
            <div class="cat-bar-wrap">
              <div
                class="cat-bar"
                :style="{ width: pct(cat.amount) + '%', background: expColors[summary.byCategory.indexOf(cat) % expColors.length] }"
              ></div>
            </div>
          </div>
          <div class="cat-amount-col">
            <div class="cat-amount exp">-¥ {{ formatMoney(cat.amount) }}</div>
            <div class="cat-pct">{{ pct(cat.amount) }}%</div>
          </div>
        </div>
      </div>
      <div v-else class="empty-hint">本月还没有支出哦</div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Doughnut, Line } from 'vue-chartjs'
import {
  Chart as ChartJS,
  ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, PointElement, LineElement, Filler
} from 'chart.js'
import iconBear from '../assets/bear-magnifier.jpg'

ChartJS.register(ArcElement, Tooltip, Legend, CategoryScale, LinearScale, PointElement, LineElement, Filler)

const api = window.lightledgerAPI
const now = new Date()
const currentMonth = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

const summary = ref({ month: '', total: 0, byCategory: [] })
const incomeSummary = ref({ month: '', total: 0, byCategory: [] })
const expenseDailyTotals = ref([])
const incomeDailyTotals = ref([])

const expColors = [
  '#C9895C', '#E8C9A0', '#8BBF8B', '#FAD0D0',
  '#8C7BB5', '#6FA8DC', '#D4A373', '#A96E45',
  '#99B080', '#E08A7B'
]
const incColors = [
  '#2D9C6F', '#5CB89D', '#7ED6A4', '#A8E6CF',
  '#4CAF84', '#66BB9B', '#3A7D5E', '#55B88A'
]

const monthLabel = computed(() => currentMonth.value.replace('-', '年') + '月')
const netClass = computed(() =>
  incomeSummary.value.total >= summary.value.total ? 'pos' : 'neg'
)

function formatMoney(n) {
  return Number(n || 0).toFixed(2)
}
function pct(amount) {
  if (!summary.value.total) return 0
  return Math.round((amount / summary.value.total) * 100)
}
function incomePct(amount) {
  if (!incomeSummary.value.total) return 0
  return Math.round((amount / incomeSummary.value.total) * 100)
}

// ===== 支出饼图 =====
const pieExpenseData = computed(() => {
  const cats = summary.value.byCategory || []
  return {
    labels: cats.map(c => c.name),
    datasets: [{
      data: cats.map(c => c.amount),
      backgroundColor: cats.map((c, i) => expColors[i % expColors.length]),
      borderWidth: 0,
      hoverOffset: 6
    }]
  }
})

// ===== 收入饼图 =====
const pieIncomeData = computed(() => {
  const cats = incomeSummary.value.byCategory || []
  return {
    labels: cats.map(c => c.name),
    datasets: [{
      data: cats.map(c => c.amount),
      backgroundColor: cats.map((c, i) => incColors[i % incColors.length]),
      borderWidth: 0,
      hoverOffset: 6
    }]
  }
})

const pieExpenseOptions = {
  responsive: true,
  plugins: {
    legend: {
      position: 'right',
      labels: { padding: 14, font: { size: 12 }, color: '#4A3728', boxWidth: 14 }
    },
    tooltip: {
      backgroundColor: '#4A3728', titleFont: { size: 13 }, bodyFont: { size: 13 },
      padding: 10, cornerRadius: 8,
      callbacks: {
        label: (ctx) => ` ¥ ${Number(ctx.parsed).toFixed(2)} (${Math.round(ctx.parsed / ctx.dataset.data.reduce((a, b) => a + b, 0) * 100)}%)`
      }
    }
  }
}
const pieIncomeOptions = { ...pieExpenseOptions }

// ===== 每日收支趋势 =====
const lineData = computed(() => {
  const expMap = {}, incMap = {}
  for (const r of expenseDailyTotals.value) expMap[r.day] = Number(r.amount)
  for (const r of incomeDailyTotals.value) incMap[r.day] = Number(r.amount)

  const allDays = [...new Set([...Object.keys(expMap), ...Object.keys(incMap)])].sort()
  const labels = allDays.map(d => d.slice(8) + '日')
  const expData = allDays.map(d => expMap[d] || 0)
  const incData = allDays.map(d => incMap[d] || 0)

  return {
    labels,
    datasets: [
      {
        label: '收入',
        data: incData,
        borderColor: '#2D9C6F',
        backgroundColor: 'rgba(45, 156, 111, 0.18)',
        fill: true, tension: 0.4,
        pointBackgroundColor: '#2D9C6F', pointBorderColor: '#fff',
        pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 6
      },
      {
        label: '支出',
        data: expData,
        borderColor: '#C9895C',
        backgroundColor: 'rgba(201, 137, 92, 0.15)',
        fill: true, tension: 0.4,
        pointBackgroundColor: '#C9895C', pointBorderColor: '#fff',
        pointBorderWidth: 2, pointRadius: 4, pointHoverRadius: 6
      }
    ]
  }
})

const lineOptions = {
  responsive: true,
  plugins: {
    legend: {
      display: true, position: 'top', align: 'end',
      labels: { boxWidth: 12, padding: 16, font: { size: 12 }, color: '#4A3728' }
    },
    tooltip: {
      backgroundColor: '#4A3728', cornerRadius: 8,
      callbacks: {
        label: (ctx) => {
          const isExp = ctx.dataset.label === '支出'
          return ` ${ctx.dataset.label}: ${isExp ? '-' : '+'}¥ ${Number(ctx.parsed.y).toFixed(2)}`
        }
      }
    }
  },
  scales: {
    x: { grid: { display: false }, ticks: { color: '#8B7560', font: { size: 11 } } },
    y: {
      grid: { color: '#E8DCC8' },
      ticks: { color: '#8B7560', font: { size: 11 }, callback: (v) => '¥' + v }
    }
  }
}

async function load() {
  summary.value = await api.expenseSummary(currentMonth.value)
  incomeSummary.value = await api.incomeSummary(currentMonth.value)
  expenseDailyTotals.value = await api.expenseDailyTotals(currentMonth.value)
  incomeDailyTotals.value = await api.incomeDailyTotals(currentMonth.value)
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
window.addEventListener('lightledger:refresh', load)
</script>

<style scoped>
.page { max-width: 1100px; margin: 0 auto; }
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

.card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 22px 24px;
  box-shadow: var(--shadow-card);
}
.card h3 { font-size: 15px; font-weight: 700; color: var(--text-primary); margin-bottom: 14px; }

.summary-row {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 14px;
  margin-bottom: 20px;
}
.summary-card {
  background: linear-gradient(135deg, var(--bg-sidebar), var(--accent));
  color: var(--text-on-accent);
}
.summary-card h3 { color: rgba(255,255,255,0.9); font-size: 14px; }
.summary-value { font-size: 30px; font-weight: 800; margin: 8px 0; letter-spacing: 1px; }
.summary-value.pos { color: #A8E6CF; }
.summary-value.neg { color: #FFB6B6; }
.summary-meta { font-size: 12px; opacity: 0.9; }

.inc-card { background: linear-gradient(135deg, #5CB89D, #2D9C6F); }
.exp-card { background: linear-gradient(135deg, #D4A373, #C9895C); }
.net-card { background: linear-gradient(135deg, var(--bg-sidebar), var(--accent)); }

.grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 20px; }

.chart-wrap { height: 200px; display: flex; align-items: center; justify-content: center; }
.chart-wrap.tall { height: 280px; }

.empty-hint {
  text-align: center; padding: 30px 20px;
  color: var(--text-muted); font-size: 14px;
}

.trend-card { margin-bottom: 20px; }
.detail-card { margin-bottom: 20px; }

.category-detail { display: flex; flex-direction: column; gap: 12px; }
.cat-row {
  display: flex; align-items: center; gap: 12px;
  padding: 8px 4px;
}
.cat-info { flex: 1; }
.cat-name { font-size: 13px; font-weight: 600; color: var(--text-primary); margin-bottom: 6px; }
.cat-bar-wrap { height: 8px; background: var(--bg-input); border-radius: var(--radius-full); overflow: hidden; }
.cat-bar { height: 100%; border-radius: var(--radius-full); transition: width 0.5s var(--ease); }
.cat-amount-col { text-align: right; min-width: 120px; }
.cat-amount { font-size: 14px; font-weight: 700; }
.cat-amount.inc { color: #2D9C6F; }
.cat-amount.exp { color: #C9895C; }
.cat-pct { font-size: 11px; color: var(--text-muted); }

@media (max-width: 800px) {
  .summary-row { grid-template-columns: 1fr; }
  .grid-2 { grid-template-columns: 1fr; }
}
</style>
