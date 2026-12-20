<template>
  <div class="page">
    <h1 class="page-title"><img :src="iconBear" class="title-bear" alt="" /> 记收入</h1>
    <p class="page-sub">进一笔钱，小熊帮你记下来</p>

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
            autofocus
          />
        </div>
      </div>

      <!-- 描述 -->
      <div class="field">
        <label class="field-label">描述</label>
        <input
          class="input"
          type="text"
          v-model="form.description"
          placeholder="比如：本月工资、兼职费..."
        />
      </div>

      <!-- 分类选择 -->
      <div class="field">
        <label class="field-label">选择分类</label>
        <div class="category-grid">
          <div
            v-for="cat in categories"
            :key="cat.id"
            class="category-chip"
            :class="{ active: form.category_id === cat.id }"
            @click="form.category_id = cat.id"
          >
            <span class="cat-icon">{{ cat.icon }}</span>
            <span class="cat-name">{{ cat.name }}</span>
          </div>
        </div>
      </div>

      <!-- 提交 -->
      <div class="actions">
        <button class="btn btn-ghost" @click="reset">清空</button>
        <button
          class="btn btn-primary submit-btn"
          :disabled="!canSubmit || submitting"
          @click="submit"
        >
          <span v-if="submitting">保存中...</span>
          <span v-else>💵 保存这笔</span>
        </button>
      </div>
    </div>

    <!-- 最近收入 -->
    <div v-if="recent.length" class="card recent-card">
      <h3>💵 最近 5 笔收入</h3>
      <ul class="list">
        <li v-for="item in recent" :key="item.id" class="list-item">
          <span class="icon">{{ item.category_icon }}</span>
          <div class="info">
            <div class="desc">{{ item.description || '(无描述)' }}</div>
            <div class="meta">{{ item.category_name }} · {{ item.created_at }}</div>
          </div>
          <div class="amount inc">+{{ formatMoney(item.amount) }}</div>
          <button class="del-btn" @click="del(item.id)" title="删除">🗑️</button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import iconBear from '../assets/bear-rich.jpg'

const api = window.lightledgerAPI
const form = ref({ amount: '', description: '', category_id: null })
const categories = ref([])
const recent = ref([])
const submitting = ref(false)

const canSubmit = computed(() =>
  Number(form.value.amount) > 0 && form.value.category_id
)

function formatMoney(n) { return Number(n || 0).toFixed(2) }

async function load() {
  categories.value = await api.incomeCategoryList()
  recent.value = (await api.incomeList({ order: 'desc' })).slice(0, 5)
  if (categories.value.length && !form.value.category_id) {
    form.value.category_id = categories.value[0].id
  }
}

function reset() {
  form.value = { amount: '', description: '', category_id: categories.value[0]?.id || null }
}

async function submit() {
  if (!canSubmit.value) return
  submitting.value = true
  try {
    await api.incomeCreate({
      amount: Number(form.value.amount),
      description: form.value.description,
      category_id: form.value.category_id
    })
    reset()
    await load()
    // 通知其他页面刷新
    window.dispatchEvent(new Event('lightledger:refresh'))
  } finally {
    submitting.value = false
  }
}

async function del(id) {
  if (!confirm('删除这笔收入？')) return
  await api.incomeDelete(id)
  await load()
  window.dispatchEvent(new Event('lightledger:refresh'))
}

onMounted(load)
</script>

<style scoped>
.page { max-width: 640px; margin: 0 auto; }
.page-title { font-size: 22px; font-weight: 700; color: var(--text-primary); margin-bottom: 4px; display: flex; align-items: center; gap: 10px; }
.title-bear { width: 34px; height: 34px; border-radius: var(--radius-full); object-fit: cover; box-shadow: var(--shadow-card); }
.page-sub { font-size: 13px; opacity: 0.7; margin-bottom: 24px; }

.form-card { padding: 28px; }
.field { margin-bottom: 20px; }
.field-label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 8px; opacity: 0.8; }

.amount-wrap { display: flex; align-items: center; background: #fff; border-radius: 14px; padding: 0 16px; border: 2px solid rgba(180,147,112,0.3); }
.currency { font-size: 22px; font-weight: 700; color: var(--accent); margin-right: 4px; }
.amount-input { border: none; font-size: 32px; font-weight: 800; flex: 1; padding: 12px 0; }
.amount-input:focus { outline: none; }

.input { width: 100%; padding: 12px 14px; border-radius: 12px; border: 2px solid rgba(180,147,112,0.25); font-size: 15px; background: #fff; }
.input:focus { outline: none; border-color: var(--accent); }

.category-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.category-chip {
  display: flex; flex-direction: column; align-items: center; gap: 4px;
  padding: 12px 6px; border-radius: 12px; background: rgba(255,255,255,0.6);
  border: 2px solid transparent; cursor: pointer; transition: all 0.15s;
}
.category-chip:hover { background: rgba(255,255,255,0.9); }
.category-chip.active { background: var(--bg-card); border-color: var(--accent); box-shadow: var(--shadow-card); }
.cat-icon { font-size: 24px; }
.cat-name { font-size: 12px; font-weight: 500; }

.actions { display: flex; gap: 12px; margin-top: 24px; }
.btn { padding: 10px 20px; border-radius: 12px; border: none; font-size: 14px; font-weight: 600; cursor: pointer; transition: all 0.15s; }
.btn-ghost { background: rgba(180,147,112,0.15); color: var(--text-primary); }
.btn-ghost:hover { background: rgba(180,147,112,0.25); }
.btn-primary { flex: 1; background: var(--accent); color: #fff; }
.btn-primary:hover:not(:disabled) { background: var(--accent-hover); }
.btn-primary:disabled { opacity: 0.5; cursor: not-allowed; }

/* 最近 */
.recent-card { margin-top: 20px; padding: 20px; }
.recent-card h3 { font-size: 15px; margin-bottom: 12px; }
.list { list-style: none; padding: 0; margin: 0; }
.list-item { display: flex; align-items: center; gap: 12px; padding: 12px; border-radius: 10px; }
.list-item:hover { background: rgba(255,255,255,0.5); }
.icon { font-size: 22px; }
.info { flex: 1; min-width: 0; }
.desc { font-weight: 600; }
.meta { font-size: 11px; opacity: 0.6; margin-top: 2px; }
.amount { font-weight: 700; }
.amount.inc { color: #2D9C6F; }
.del-btn { background: none; border: none; cursor: pointer; opacity: 0.4; font-size: 14px; }
.del-btn:hover { opacity: 1; }
</style>
