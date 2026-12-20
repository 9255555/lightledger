import { contextBridge, ipcRenderer } from 'electron'

const validChannels = {
  // 认证
  authRegister: true,
  authLogin: true,
  authGetById: true,
  authUpdateProfile: true,
  authChangePassword: true,

  // 消费记录
  expenseCreate: true,
  expenseList: true,
  expenseDelete: true,
  expenseUpdate: true,
  expenseSummary: true,
  expenseExportCsv: true,
  expenseDailyTotals: true,

  // 分类
  categoryList: true,
  categorySeed: true,

  // 预算
  budgetGet: true,
  budgetUpsert: true,
  budgetExecution: true,

  // 月度生活费
  livingGet: true,
  livingUpsert: true,
  livingBalance: true,

  // 收入
  incomeCategoryList: true,
  incomeCreate: true,
  incomeList: true,
  incomeDelete: true,
  incomeSummary: true,
  incomeDailyTotals: true,

  // 总账 / 每日查询
  ledgerTotalBalance: true,
  ledgerMonthSummary: true,
  ledgerDailyDetail: true,
  ledgerMonthDaily: true,

  // AI 分类
  aiClassify: true,

  // AI 增强能力（迭代 1）
  aiAnalyzeMonth: true,
  aiSuggestBudget: true,
  aiGenerateTip: true,
  aiTestConnection: true,

  // 设置（迭代 1）
  settingsGetAi: true,
  settingsSaveAi: true,

  // 应用版本/信息
  appVersion: true,

  // 通知
  sendNotification: true
}

// 构建 API：业务方法第一个参数自动 prepend localStorage 里的 userId
// 认证方法直接透传参数（不需要 userId）
const AUTH_METHODS = new Set([
  'authRegister', 'authLogin', 'authGetById', 'authUpdateProfile', 'authChangePassword'
])

const api = {}
for (const channel of Object.keys(validChannels)) {
  api[channel] = (...args) => {
    if (AUTH_METHODS.has(channel)) {
      return ipcRenderer.invoke(channel, ...args)
    }
    // 业务方法：把 userId prepend 到参数列表最前面
    const uid = Number(localStorage.getItem('ll_user_id') || '1')
    return ipcRenderer.invoke(channel, uid, ...args)
  }
}

contextBridge.exposeInMainWorld('lightledgerAPI', api)
