import { ipcMain } from 'electron'
import { expenseDao, categoryDao, budgetDao, livingDao, aiLogDao,
         incomeDao, incomeCategoryDao, ledgerDao, authDao, settingsDao } from './db.js'
import fs from 'node:fs'
import { classifyExpense, analyzeMonth, suggestBudget, generateTip, testConnection } from './ai.js'

/**
 * 注册主进程 IPC handlers。
 * 渲染层通过 preload 暴露的 lightledgerAPI 调用这些方法。
 * 绝大多数业务 handler 第一个参数是 userId（从 localStorage 读，调用时传入）。
 */
/** 把任何返回值都强制转成纯 JSON：
 *  1. DAO 正常返回 → JSON 序列化 + 反序列化，彻底洗干净不可序列化的东西
 *  2. 抛 Error → 转成 { error: message } 普通对象
 *  3. null/undefined → 原样返回（合法 JSON）
 */
const safe = (fn) => (...args) => {
  try {
    const val = fn(...args)
    if (val === undefined || val === null) return val
    // 用 JSON 序列化清洗，丢掉任何不可序列化的内部属性
    return JSON.parse(JSON.stringify(val))
  } catch (e) {
    console.error('[IPC error]', e.message)
    // Error 对象不可 JSON 序列化，手动构造纯对象
    return { error: String(e.message || e) }
  }
}

export function registerIpcHandlers() {

  // ===== 认证 =====
  ipcMain.handle('authRegister', safe((_ev, payload) => authDao.register(payload)))
  ipcMain.handle('authLogin', safe((_ev, payload) => authDao.login(payload)))
  ipcMain.handle('authGetById', safe((_ev, id) => authDao.getById(id)))
  ipcMain.handle('authUpdateProfile', safe((_ev, id, payload) => authDao.updateProfile(id, payload)))
  ipcMain.handle('authChangePassword', safe((_ev, id, payload) => authDao.changePassword(id, payload)))

  // ===== 消费记录 =====
  ipcMain.handle('expenseCreate', safe((_ev, userId, payload) => expenseDao.create(userId, payload)))
  ipcMain.handle('expenseList', safe((_ev, userId, payload) => expenseDao.list(userId, payload || {})))
  ipcMain.handle('expenseDelete', safe((_ev, userId, id) => expenseDao.delete(userId, id)))
  ipcMain.handle('expenseUpdate', safe((_ev, userId, id, payload) => expenseDao.update(userId, id, payload)))
  ipcMain.handle('expenseSummary', safe((_ev, userId, month) => expenseDao.summary(userId, month)))
  ipcMain.handle('expenseExportCsv', safe((_ev, userId, month) => expenseDao.exportCsv(userId, month)))
  ipcMain.handle('expenseDailyTotals', safe((_ev, userId, month) => expenseDao.dailyTotals(userId, month)))

  // ===== 分类 =====
  ipcMain.handle('categoryList', safe((_ev, userId) => categoryDao.all(userId)))
  ipcMain.handle('categorySeed', safe((_ev, userId) => categoryDao.seed(userId)))

  // ===== 预算 =====
  ipcMain.handle('budgetGet', safe((_ev, userId, month) => budgetDao.get(userId, month)))
  ipcMain.handle('budgetUpsert', safe((_ev, userId, payload) => budgetDao.upsert(userId, payload)))
  ipcMain.handle('budgetExecution', safe((_ev, userId, month) => budgetDao.execution(userId, month)))

  // ===== 月度生活费 =====
  ipcMain.handle('livingGet', safe((_ev, userId, month) => livingDao.get(userId, month)))
  ipcMain.handle('livingUpsert', safe((_ev, userId, payload) => livingDao.upsert(userId, payload)))
  ipcMain.handle('livingBalance', safe((_ev, userId, month) => livingDao.balance(userId, month)))

  // ===== 收入 =====
  ipcMain.handle('incomeCategoryList', safe((_ev, userId) => incomeCategoryDao.all(userId)))
  ipcMain.handle('incomeCreate', safe((_ev, userId, payload) => incomeDao.create(userId, payload)))
  ipcMain.handle('incomeList', safe((_ev, userId, payload) => incomeDao.list(userId, payload || {})))
  ipcMain.handle('incomeDelete', safe((_ev, userId, id) => incomeDao.delete(userId, id)))
  ipcMain.handle('incomeSummary', safe((_ev, userId, month) => incomeDao.summary(userId, month)))
  ipcMain.handle('incomeDailyTotals', safe((_ev, userId, month) => incomeDao.dailyTotals(userId, month)))

  // ===== 总账 / 每日查询 =====
  ipcMain.handle('ledgerTotalBalance', safe((_ev, userId) => ledgerDao.totalBalance(userId)))
  ipcMain.handle('ledgerMonthSummary', safe((_ev, userId, month) => ledgerDao.monthSummary(userId, month)))
  ipcMain.handle('ledgerDailyDetail', safe((_ev, userId, day) => ledgerDao.dailyDetail(userId, day)))
  ipcMain.handle('ledgerMonthDaily', safe((_ev, userId, month) => ledgerDao.monthDaily(userId, month)))

  // ===== AI 分类（核心能力） =====
  ipcMain.handle('aiClassify', async (_ev, userId, description, amount) => {
    try {
      const categories = categoryDao.all(userId)
      const result = await classifyExpense({ description, amount, categories })
      aiLogDao.write(userId, {
        description,
        ai_category: result.categoryName,
        user_confirmed: result.confidence >= 0.95 ? 1 : 0
      })
      return result
    } catch (err) {
      console.error('[aiClassify] failed:', err.message)
      return { ok: false, error: err.message, confidence: 0 }
    }
  })

  // ===== AI 设置 =====
  ipcMain.handle('settingsGetAi', (_ev, userId) => settingsDao.getAi(userId))
  ipcMain.handle('settingsSaveAi', (_ev, userId, payload) => settingsDao.saveAi(userId, payload))
  ipcMain.handle('aiTestConnection', () => testConnection())

  // ===== AI 增强能力（迭代 1 新增） =====
  ipcMain.handle('aiAnalyzeMonth', async (_ev, userId, { month, income, expense, byCategory }) => {
    try {
      const categories = categoryDao.all(userId)
      return await analyzeMonth({ month, income, expense, byCategory, categories })
    } catch (err) {
      return { ok: false, error: err.message }
    }
  })

  ipcMain.handle('aiSuggestBudget', async (_ev, userId, { lastMonth, living }) => {
    try {
      const lastMonthSummary = await expenseDao.summary(userId, lastMonth)
      return await suggestBudget({
        lastMonthByCategory: lastMonthSummary.byCategory,
        totalLiving: living
      })
    } catch (err) {
      return { ok: false, error: err.message }
    }
  })

  ipcMain.handle('aiGenerateTip', async (_ev, _userId, payload) => {
    try {
      return { ok: true, tip: await generateTip(payload) }
    } catch (err) {
      return { ok: false, error: err.message }
    }
  })

  // ===== 应用信息 =====
  ipcMain.handle('appVersion', () => '0.3.0')

  // ===== 本地通知 =====
  ipcMain.handle('sendNotification', (_ev, { title, body }) => {
    const { Notification } = require('electron')
    if (Notification.isSupported()) {
      new Notification({ title, body }).show()
      return true
    }
    return false
  })
}
