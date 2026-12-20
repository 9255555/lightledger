<template>
  <div class="page">
    <h1 class="page-title"><img :src="iconBear" class="title-bear" alt="" /> 设置</h1>
    <p class="page-sub">轻松熊在守护你的账本 🐻</p>

    <!-- AI 设置（迭代 1 新增） -->
    <div class="card ai-card">
      <h3>🤖 AI 账单管家</h3>
      <div class="setting-row">
        <div class="setting-info">
          <div class="setting-name">启用 AI</div>
          <div class="setting-desc">开启后，AI 会帮你做月度洞察、预算建议和消费提醒</div>
        </div>
        <div class="setting-actions">
          <label class="toggle">
            <input type="checkbox" v-model="aiForm.enabled" />
            <span class="toggle-slider"></span>
          </label>
        </div>
      </div>

      <div class="setting-row" :class="{ disabled: !aiForm.enabled }">
        <div class="setting-info">
          <div class="setting-name">AI 服务商</div>
          <div class="setting-desc">Ollama 本地模型免费但要自己跑，云端 API 需要 Key</div>
        </div>
        <div class="setting-actions">
          <select v-model="aiForm.provider" class="input-select input-sm">
            <option value="ollama">Ollama（本地）</option>
            <option value="cloud">云端 API</option>
          </select>
        </div>
      </div>

      <!-- Ollama 配置 -->
      <template v-if="aiForm.provider === 'ollama'">
        <div class="setting-row" :class="{ disabled: !aiForm.enabled }">
          <div class="setting-info">
            <div class="setting-name">Ollama 地址</div>
            <div class="setting-desc">默认 http://localhost:11434</div>
          </div>
          <div class="setting-actions">
            <input v-model="aiForm.ollamaUrl" class="input input-sm input-w" placeholder="http://localhost:11434" />
          </div>
        </div>
        <div class="setting-row" :class="{ disabled: !aiForm.enabled }">
          <div class="setting-info">
            <div class="setting-name">模型名</div>
            <div class="setting-desc">需要 Ollama 先 pull 这个模型</div>
          </div>
          <div class="setting-actions">
            <input v-model="aiForm.ollamaModel" class="input input-sm input-w" placeholder="qwen2.5:7b" />
          </div>
        </div>
      </template>

      <!-- 云端配置 -->
      <template v-if="aiForm.provider === 'cloud'">
        <div class="setting-row" :class="{ disabled: !aiForm.enabled }">
          <div class="setting-info">
            <div class="setting-name">API URL</div>
            <div class="setting-desc">兼容 OpenAI 格式的 /v1/chat/completions</div>
          </div>
          <div class="setting-actions">
            <input v-model="aiForm.cloudApiUrl" class="input input-sm input-w" placeholder="https://api.example.com/v1/chat/completions" />
          </div>
        </div>
        <div class="setting-row" :class="{ disabled: !aiForm.enabled }">
          <div class="setting-info">
            <div class="setting-name">API Key</div>
            <div class="setting-desc">会加密存储在本地配置文件中</div>
          </div>
          <div class="setting-actions">
            <input v-model="aiForm.cloudApiKey" class="input input-sm input-w" type="password" placeholder="sk-..." />
          </div>
        </div>
        <div class="setting-row" :class="{ disabled: !aiForm.enabled }">
          <div class="setting-info">
            <div class="setting-name">模型名</div>
            <div class="setting-desc">例如 gpt-4o、qwen-plus 等</div>
          </div>
          <div class="setting-actions">
            <input v-model="aiForm.cloudModel" class="input input-sm input-w" placeholder="gpt-4o-mini" />
          </div>
        </div>
      </template>

      <!-- 操作 -->
      <div class="setting-row" style="border-bottom: none;">
        <div class="setting-info">
          <div class="setting-name">测试连接</div>
          <div class="setting-desc">验证 AI 能正常响应</div>
        </div>
        <div class="setting-actions">
          <button class="btn btn-ghost btn-sm" :disabled="!aiForm.enabled || testing" @click="testAi">
            {{ testing ? '测试中...' : '🔌 测试' }}
          </button>
          <button class="btn btn-primary btn-sm" @click="saveAi" :disabled="!aiForm.enabled">💾 保存</button>
        </div>
      </div>
      <div v-if="testResult" class="test-result" :class="testResult.ok ? 'ok' : 'fail'">
        {{ testResult.ok ? '✅ AI 连接成功！' + (testResult.response ? ' (' + testResult.response + ')' : '') : '❌ 连接失败：' + testResult.error }}
      </div>
      <div class="hint-soft">💡 即使不开 AI，本地关键词规则仍能自动识别大部分常见消费（奶茶、食堂、地铁...），AI 只是锦上添花的增强</div>
    </div>

    <!-- 数据管理 -->
    <div class="card">
      <h3>📦 数据管理</h3>

      <div class="setting-row">
        <div class="setting-info">
          <div class="setting-name">导出 CSV</div>
          <div class="setting-desc">把当前月份的账单导出成 Excel 可打开的 CSV 文件</div>
        </div>
        <div class="setting-actions">
          <select v-model="exportMonth" class="input-select input-sm">
            <option v-for="m in exportMonths" :key="m.value" :value="m.value">{{ m.label }}</option>
          </select>
          <button class="btn btn-primary btn-sm" @click="exportCsv">下载</button>
        </div>
      </div>

      <div class="setting-row">
        <div class="setting-info">
          <div class="setting-name">重置分类</div>
          <div class="setting-desc">清空所有分类和账单，恢复默认 10 个分类。⚠️ 会清空所有消费记录！</div>
        </div>
        <div class="setting-actions">
          <button class="btn btn-sm btn-danger" @click="confirmReset">重置</button>
        </div>
      </div>
    </div>

    <!-- 关于 -->
    <div class="card">
      <h3>🐻 关于轻松账</h3>
      <div class="about">
        <div class="about-row">
          <span class="about-label">版本</span>
          <span class="about-value">v{{ version }}</span>
        </div>
        <div class="about-row">
          <span class="about-label">技术栈</span>
          <span class="about-value">Electron · Vue 3 · SQLite · Chart.js</span>
        </div>
        <div class="about-row">
          <span class="about-label">核心能力</span>
          <span class="about-value">AI 自动识别分类 · 月度预算 · 可视化统计</span>
        </div>
        <div class="about-row">
          <span class="about-label">数据位置</span>
          <span class="about-value">{{ dbPath }}</span>
        </div>
      </div>
    </div>

    <!-- 确认弹窗 -->
    <div v-if="showConfirm" class="modal-mask" @click.self="showConfirm = false">
      <div class="modal-body">
        <h4 style="margin-bottom: 12px; font-size: 17px;">⚠️ 确认重置？</h4>
        <p style="font-size: 13px; color: var(--text-secondary); line-height: 1.8; margin-bottom: 20px;">
          这个操作会<strong>清空所有消费记录和分类</strong>，恢复默认 10 个分类。<br/>
          清空后无法恢复，确定要继续吗？
        </p>
        <div style="display: flex; gap: 10px; justify-content: flex-end;">
          <button class="btn btn-ghost btn-sm" @click="showConfirm = false">取消</button>
          <button class="btn btn-sm btn-danger" @click="doReset">确认重置</button>
        </div>
      </div>
    </div>

    <!-- Toast -->
    <div v-if="toast" class="toast">{{ toast }}</div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, reactive } from 'vue'
import iconBear from '../assets/bear-glasses.jpg'

const api = window.lightledgerAPI

const version = ref('0.1.0')
const dbPath = ref('(首次启动后自动创建于用户数据目录)')
const showConfirm = ref(false)
const toast = ref('')

// AI 设置表单（迭代 1 新增）
const aiForm = reactive({
  enabled: false,
  provider: 'ollama',
  ollamaUrl: 'http://localhost:11434',
  ollamaModel: 'qwen2.5:7b',
  cloudApiUrl: '',
  cloudApiKey: '',
  cloudModel: ''
})
const testing = ref(false)
const testResult = ref(null)

const now = new Date()
const exportMonth = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)

const exportMonths = computed(() => {
  const list = []
  for (let i = -2; i <= 2; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() + i, 1)
    const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
    list.push({ value: v, label: v.replace('-', '年') + '月' + (i === 0 ? ' (当前)' : '') })
  }
  return list
})

function showToast(msg) {
  toast.value = msg
  setTimeout(() => toast.value = '', 2000)
}

async function exportCsv() {
  try {
    const csv = await api.expenseExportCsv(exportMonth.value)
    // 触发下载
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `lightledger-${exportMonth.value}.csv`
    a.click()
    URL.revokeObjectURL(url)
    showToast('✅ 导出成功！')
  } catch (e) {
    showToast('❌ 导出失败：' + e.message)
  }
}

function confirmReset() { showConfirm.value = true }

async function doReset() {
  try {
    await api.categorySeed()
    showConfirm.value = false
    showToast('✅ 已重置，所有数据已清空')
  } catch (e) {
    showToast('❌ 重置失败：' + e.message)
  }
}

// ===== AI 设置（迭代 1 新增）=====
async function loadAiSettings() {
  try {
    const cfg = await api.settingsGetAi()
    if (cfg) {
      Object.assign(aiForm, cfg)
    }
  } catch {}
}

async function saveAi() {
  try {
    await api.settingsSaveAi({ ...aiForm })
    showToast('✅ AI 设置已保存')
    testResult.value = null
  } catch (e) {
    showToast('❌ 保存失败：' + e.message)
  }
}

async function testAi() {
  testing.value = true
  testResult.value = null
  try {
    // 先保存再测试
    await api.settingsSaveAi({ ...aiForm })
    const res = await api.aiTestConnection()
    testResult.value = res
  } catch (e) {
    testResult.value = { ok: false, error: e.message }
  } finally {
    testing.value = false
  }
}

onMounted(async () => {
  try { version.value = await api.appVersion() } catch {}
  loadAiSettings() // 加载 AI 设置（迭代 1）
})
</script>

<style scoped>
.page { max-width: 720px; margin: 0 auto; }
.page-title { font-size: 22px; font-weight: 700; color: var(--text-primary); display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.title-bear { width: 34px; height: 34px; border-radius: var(--radius-full); object-fit: cover; box-shadow: var(--shadow-card); }
.page-sub { font-size: 13px; color: var(--text-secondary); margin-bottom: 20px; }

.card {
  background: var(--bg-card);
  border-radius: var(--radius-lg);
  padding: 22px 24px;
  box-shadow: var(--shadow-card);
  margin-bottom: 16px;
}
.card h3 { font-size: 15px; font-weight: 700; color: var(--text-primary); margin-bottom: 16px; }

.setting-row {
  display: flex; justify-content: space-between; align-items: center;
  padding: 14px 0;
  border-bottom: 1px dashed var(--border);
}
.setting-row:last-child { border-bottom: none; }

.setting-info { flex: 1; }
.setting-name { font-size: 14px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
.setting-desc { font-size: 12px; color: var(--text-secondary); line-height: 1.6; }

.setting-actions { display: flex; gap: 10px; align-items: center; }

.input-sm { padding: 6px 10px; font-size: 13px; }

.btn-danger { background: var(--danger); color: #fff; }

.about { display: flex; flex-direction: column; gap: 10px; }
.about-row {
  display: flex; justify-content: space-between;
  padding: 8px 0; border-bottom: 1px dashed var(--border);
}
.about-row:last-child { border-bottom: none; }
.about-label { font-size: 13px; color: var(--text-secondary); }
.about-value { font-size: 13px; font-weight: 500; color: var(--text-primary); max-width: 60%; text-align: right; word-break: break-all; }

/* Toast */
.toast {
  position: fixed; bottom: 40px; left: 50%;
  transform: translateX(-50%);
  background: var(--text-primary); color: #fff;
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

/* ===== AI 设置卡 ===== */
.ai-card { border-top: 3px solid var(--accent); }
.ai-card .setting-row.disabled { opacity: 0.5; pointer-events: none; }

.toggle { position: relative; width: 46px; height: 26px; cursor: pointer; }
.toggle input { opacity: 0; width: 0; height: 0; }
.toggle-slider {
  position: absolute; inset: 0;
  background: var(--border);
  border-radius: 999px;
  transition: background 0.2s;
}
.toggle-slider::before {
  content: ''; position: absolute;
  width: 20px; height: 20px; left: 3px; top: 3px;
  background: #fff; border-radius: 50%;
  transition: transform 0.2s;
  box-shadow: 0 1px 3px rgba(0,0,0,0.15);
}
.toggle input:checked + .toggle-slider { background: var(--success); }
.toggle input:checked + .toggle-slider::before { transform: translateX(20px); }

.input-w { width: 240px; max-width: 240px; }
.input-select.input-sm { padding: 6px 10px; font-size: 13px; }

.test-result {
  margin-top: 10px; padding: 10px 14px;
  border-radius: var(--radius-sm);
  font-size: 13px; font-weight: 500;
}
.test-result.ok { background: rgba(84, 160, 118, 0.12); color: #3a7a55; }
.test-result.fail { background: rgba(224, 138, 123, 0.12); color: var(--danger); }

.hint-soft {
  margin-top: 12px; font-size: 12px;
  color: var(--text-muted); line-height: 1.7;
}
</style>
