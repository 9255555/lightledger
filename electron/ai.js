/**
 * AI 模块 —— 核心能力（迭代 1 升级）
 *
 * 现在提供 4 个 AI 能力：
 *   1. classifyExpense  —— 记账时自动识别分类（规则 + AI）
 *   2. analyzeMonth      —— 月度消费洞察（AI 生成人话总结）
 *   3. suggestBudget     —— 根据历史数据给每个分类推荐预算
 *   4. generateTip       —— 生成一条消费建议/提醒
 *
 * AI 分层策略：
 *   第一层：本地关键词规则（快、零成本、高置信度）
 *   第二层：AI 模型（Ollama 本地 / 云端 API 兜底）
 *   配置来源：settings.json（用户 Settings 页面）
 */

import { getAiConfig } from './db.js'

// ===== 第一层：关键词规则 =====
const RULE_MAP = [
  { keywords: ['蜜雪', '奶茶', '喜茶', '奈雪', '茶百道', '霸王茶姬', '库迪', '瑞幸'], category: '餐饮-饮品', confidence: 0.98 },
  { keywords: ['食堂', '小炒', '盖饭', '黄焖鸡', '兰州拉面', '沙县'], category: '餐饮-食堂', confidence: 0.97 },
  { keywords: ['美团', '饿了么', '外卖', '肯德基', '麦当劳', '华莱士', '汉堡'], category: '餐饮-外卖', confidence: 0.97 },
  { keywords: ['地铁', '公交', '打车', '滴滴', '高铁', '火车', '加油', '自行车'], category: '交通出行', confidence: 0.95 },
  { keywords: ['书', '教材', '当当', '京东图书', '知网', '打印', '复印'], category: '学习资料', confidence: 0.95 },
  { keywords: ['超市', '便利', '罗森', '全家', '711', '洗衣', '纸巾', '洗衣液'], category: '日用百货', confidence: 0.92 },
  { keywords: ['医院', '药', '诊所', '挂号', '体检'], category: '医疗健康', confidence: 0.93 },
  { keywords: ['话费', '流量', '宽带', '视频会员', '爱奇艺', 'B站', '网易云', '腾讯视频'], category: '通讯网络', confidence: 0.93 },
  { keywords: ['电影', '游戏', 'K书', 'KTV', '演唱会', '门票'], category: '休闲娱乐', confidence: 0.93 },
  { keywords: ['红包', '转账', '给', '帮买'], category: '其他', confidence: 0.6 }
]

function matchByRules(description) {
  const desc = (description || '').toLowerCase()
  for (const rule of RULE_MAP) {
    for (const kw of rule.keywords) {
      if (desc.includes(kw.toLowerCase())) {
        return rule
      }
    }
  }
  return null
}

// ===== 第二层：AI 模型调用 =====

function getActiveConfig() {
  const cfg = getAiConfig()
  // 用户显式启用了 AI 才生效
  if (!cfg.enabled || cfg.provider === 'none') {
    return null
  }
  return cfg
}

async function callOllama(prompt, model) {
  const cfg = getAiConfig()
  const resp = await fetch(`${cfg.ollamaUrl}/api/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: model || cfg.ollamaModel,
      prompt,
      stream: false
    })
  })
  if (!resp.ok) throw new Error(`Ollama HTTP ${resp.status}`)
  const data = await resp.json()
  return data.response || ''
}

async function callCloud(prompt) {
  const cfg = getAiConfig()
  const resp = await fetch(cfg.cloudApiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${cfg.cloudApiKey}`
    },
    body: JSON.stringify({
      model: cfg.cloudModel,
      messages: [{ role: 'user', content: prompt }]
    })
  })
  if (!resp.ok) throw new Error(`Cloud HTTP ${resp.status}`)
  const data = await resp.json()
  return data.choices?.[0]?.message?.content || ''
}

/** 统一调用 AI，不关心底层是 Ollama 还是 Cloud */
async function callAi(prompt) {
  const cfg = getActiveConfig()
  if (!cfg) return null
  if (cfg.provider === 'ollama') return callOllama(prompt)
  if (cfg.provider === 'cloud') return callCloud(prompt)
  return null
}

// ===== 能力 1：记账分类 =====

export async function classifyExpense({ description, amount, categories }) {
  const trimmed = (description || '').trim()
  if (!trimmed) {
    return { ok: false, confidence: 0, reason: '描述为空，请手动选择分类' }
  }

  // 第一层：规则（永远启用，快速路径）
  const ruleHit = matchByRules(trimmed)
  if (ruleHit) {
    const cat = categories.find(c => c.name === ruleHit.category)
    if (cat) {
      return {
        ok: true,
        categoryId: cat.id,
        categoryName: cat.name,
        confidence: ruleHit.confidence,
        reason: `匹配关键词规则: ${ruleHit.keywords.join('/')}`
      }
    }
  }

  // 第二层：AI 模型（需要用户在设置里启用）
  const cfg = getActiveConfig()
  if (cfg) {
    try {
      const categoryList = categories.map(c => `${c.id}:${c.name}`).join(', ')
      const prompt = `你是账单分类助手。根据消费描述选最合适的分类。只返回一个分类ID数字，不要其他文字。
可选分类（id:名称）：${categoryList}
消费描述："${trimmed}"
金额：¥${amount}
返回格式：数字`
      const raw = await callAi(prompt)
      if (raw) {
        const idMatch = raw.match(/\d+/)
        if (idMatch) {
          const id = Number(idMatch[0])
          const cat = categories.find(c => c.id === id)
          if (cat) {
            return {
              ok: true,
              categoryId: cat.id,
              categoryName: cat.name,
              confidence: 0.85,
              reason: `AI 模型判断: ${raw.slice(0, 40)}`
            }
          }
        }
      }
    } catch (err) {
      console.warn('[classifyExpense] AI fallback:', err.message)
    }
  }

  return {
    ok: false,
    confidence: 0,
    reason: cfg ? '规则和 AI 都未能确定分类，请手动选择' : '请先在设置里启用 AI，或手动选择分类'
  }
}

// ===== 能力 2：月度消费洞察 =====

export async function analyzeMonth({ month, income, expense, byCategory, categories }) {
  // 规则层：本地就能算出的洞察（AI 不可用时也能给有用信息）
  const insights = []
  const totalExpense = Number(expense) || 0
  const totalIncome = Number(income) || 0
  const net = totalIncome - totalExpense

  if (totalExpense === 0 && totalIncome === 0) {
    return { ok: true, insights: ['本月还没有任何收支记录哦，小熊等着帮你记第一笔 🐾'], aiUsed: false }
  }

  // 规则洞察
  if (byCategory && byCategory.length > 0) {
    const top = byCategory[0]
    const topPct = Math.round((Number(top.amount) / totalExpense) * 100)
    insights.push(`本月「${top.name}」花了 ¥${Number(top.amount).toFixed(0)}，占支出的 ${topPct}%，是花钱最多的分类`)
  }

  if (totalIncome > 0) {
    const saveRate = Math.round((net / totalIncome) * 100)
    if (saveRate < 0) insights.push(`本月支出超过收入 ¥${Math.abs(net).toFixed(0)}，小心别月光哦 🐻`)
    else if (saveRate < 10) insights.push(`本月储蓄率只有 ${saveRate}%，小熊建议攒点钱`)
    else if (saveRate >= 50) insights.push(`储蓄率高达 ${saveRate}%，你是理财小能手 💰`)
    else insights.push(`本月储蓄率 ${saveRate}%`)
  }

  // AI 层：如果启用了 AI，生成一段更人话的总结
  const cfg = getActiveConfig()
  if (cfg) {
    try {
      const catText = (byCategory || []).map(b => `${b.name}: ¥${Number(b.amount).toFixed(0)}`).join('、')
      const prompt = `你是一个温暖的记账小熊助手。根据以下数据，用 2-3 句话给用户一段亲切的月度消费点评。
语气要可爱、像朋友聊天，不要用"数据显示""综上所述"这类词。

月份：${month}
本月收入：¥${totalIncome.toFixed(0)}
本月支出：¥${totalExpense.toFixed(0)}
结余：¥${net.toFixed(0)}
分类明细：${catText || '无'}

你的点评：`
      const aiText = await callAi(prompt)
      if (aiText && aiText.trim().length > 5) {
        // AI 的话放在最前面
        insights.unshift(aiText.trim().replace(/^["「"]+|["」"]+$/g, ''))
      }
    } catch (err) {
      console.warn('[analyzeMonth] AI fallback:', err.message)
    }
  }

  return { ok: true, insights, aiUsed: !!cfg }
}

// ===== 能力 3：预算建议 =====

export async function suggestBudget({ lastMonthByCategory, totalLiving }) {
  const suggestions = []

  // 规则层：基于上月实际支出 × 1.1（留 10% 缓冲）
  for (const cat of lastMonthByCategory || []) {
    const spent = Number(cat.amount) || 0
    let suggested = Math.ceil(spent * 1.1 / 10) * 10 // 取整到 10
    if (suggested < 50) suggested = 50 // 最低 50
    suggestions.push({
      categoryId: cat.id,
      categoryName: cat.name,
      categoryIcon: cat.icon,
      suggestion: suggested,
      reason: `基于上月实际支出 ¥${spent.toFixed(0)} × 1.1 缓冲`
    })
  }

  // 按建议值倒序
  suggestions.sort((a, b) => b.suggestion - a.suggestion)

  // AI 层：如果启用了 AI，生成一段建议理由
  const cfg = getActiveConfig()
  let aiSummary = null
  if (cfg && suggestions.length > 0) {
    try {
      const prompt = `你是一个记账小熊。基于上月消费数据，给用户一句温暖的预算提醒。
上月生活费：¥${totalLiving || '(未设)'}
预算建议总额：¥${suggestions.reduce((s, x) => s + x.suggestion, 0)}
建议按：${suggestions.slice(0, 3).map(s => `${s.categoryName} ¥${s.suggestion}`).join('、')}

只说 1-2 句话，口语化，像朋友聊天。`
      aiSummary = await callAi(prompt)
    } catch (err) {
      console.warn('[suggestBudget] AI fallback:', err.message)
    }
  }

  return { ok: true, suggestions, aiSummary }
}

// ===== 能力 4：消费提醒/建议 =====

export async function generateTip({ overBudget, categoryName, spent, budget }) {
  const cfg = getActiveConfig()
  if (!cfg) {
    // 规则兜底
    if (overBudget) {
      return `小熊提醒：「${categoryName}」已超支 ¥${(spent - budget).toFixed(0)}，这个类别先省省吧 🐻`
    }
    return `本月「${categoryName}」已用 ${Math.round((spent / budget) * 100)}%，还剩 ¥${(budget - spent).toFixed(0)} 可用 👍`
  }

  try {
    const prompt = `你是记账小熊，要给用户一句超支提醒。
分类：${categoryName}
预算：¥${budget}
已花：¥${spent}
超支金额：¥${(spent - budget).toFixed(0)}

用一句话说，口语化，像朋友在提醒。不要用 markdown。`
    const text = await callAi(prompt)
    return text?.trim() || `「${categoryName}」超支啦，小熊帮你看着钱包 🐻`
  } catch {
    return `「${categoryName}」超支 ¥${(spent - budget).toFixed(0)}，注意控制`
  }
}

/** 测试 AI 连接 */
export async function testConnection() {
  const cfg = getActiveConfig()
  if (!cfg) {
    return { ok: false, error: '请先启用 AI 并选择服务商' }
  }
  try {
    const resp = await callAi('回复一个字：好')
    return { ok: true, provider: cfg.provider, response: resp?.slice(0, 30) }
  } catch (err) {
    return { ok: false, error: err.message, provider: cfg.provider }
  }
}
