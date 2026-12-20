/**
 * 数据库层 —— sql.js（SQLite 的 WASM 版本，无需 node-gyp 编译）
 *
 * 与 better-sqlite3 的差异：
 *   - initSqlJs() 返回 Promise，要 await
 *   - 查询用 db.exec(sql, params) 或 db.prepare().bind().all()
 *   - 保存到文件要自己 export() 出 Uint8Array + fs 写入
 */

import initSqlJs from 'sql.js'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

// ESM 环境下拿到 __dirname
const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

let SQL = null      // sql.js 导出的 SQL 类
let db = null       // SQL.Database 实例
let dbPath = ''     // .db 文件路径

/**
 * 初始化 SQL.js + 加载/创建数据库文件。
 */
export async function initDatabase(userDataPath) {
  // sql.js 需要定位 wasm 文件
  const wasmBinary = await loadWasmBinary()
  SQL = await initSqlJs({ wasmBinary })

  const dbDir = path.join(userDataPath, 'data')
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true })
  }
  dbPath = path.join(dbDir, 'lightledger.db')

  // 已有数据库文件 → 加载；没有 → 新建
  if (fs.existsSync(dbPath)) {
    const data = fs.readFileSync(dbPath)
    db = new SQL.Database(new Uint8Array(data))
  } else {
    db = new SQL.Database()
  }

  createTables()
  runMigrations()
  authDao.ensureDefaultUser()
  save()
}

export function closeDatabase() {
  if (db) {
    save()
    db.close()
    db = null
  }
}

/** sql.js 的 wasm 文件在 node_modules 里，要手动读进来传过去
 *  __dirname 在 dev 时指向 electron/，build 后指向 dist-electron/
 *  wasm 固定在 <项目根>/node_modules/sql.js/dist/ 下
 */
async function loadWasmBinary() {
  const candidates = [
    // dist-electron 或 electron/ 的上级 → 项目根
    path.resolve(__dirname, '../node_modules/sql.js/dist/sql-wasm.wasm'),
    path.resolve(__dirname, '../node_modules/sql.js/dist/sql-wasm-debug.wasm'),
    // process.cwd() 兜底（Vite dev 时一般正确）
    path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
    path.resolve(process.cwd(), 'node_modules/sql.js/dist/sql-wasm-debug.wasm'),
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      console.log('[db] ✅ sql-wasm loaded from:', p)
      return fs.readFileSync(p)
    }
  }
  console.warn('[db] ⚠️ No local sql-wasm found at any candidate path, sql.js will try CDN')
  return undefined
}

function save() {
  if (!db || !dbPath) return
  try {
    const data = db.export()
    fs.writeFileSync(dbPath, Buffer.from(data))
  } catch (e) {
    console.error('[db] save failed:', e.message)
  }
}

function getDb() {
  if (!db) throw new Error('Database not initialized (async initDatabase first)')
  return db
}

function createTables() {
  const ddl = `
    CREATE TABLE IF NOT EXISTS user_account (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      username      TEXT    NOT NULL UNIQUE,
      password_hash TEXT    NOT NULL,
      nickname      TEXT    NOT NULL DEFAULT '小熊',
      bio           TEXT    DEFAULT '',
      avatar        TEXT    DEFAULT '',
      created_at    TIMESTAMP NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS category (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL DEFAULT 1,
      name       TEXT    NOT NULL,
      icon       TEXT    NOT NULL DEFAULT '💰',
      is_default INTEGER NOT NULL DEFAULT 1,
      UNIQUE (user_id, name)
    );

    CREATE TABLE IF NOT EXISTS expense (
      id            INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id       INTEGER NOT NULL DEFAULT 1,
      amount        REAL    NOT NULL CHECK (amount > 0),
      description   TEXT    NOT NULL DEFAULT '',
      category_id   INTEGER NOT NULL,
      ai_classified INTEGER NOT NULL DEFAULT 0,
      created_at    TIMESTAMP NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS budget (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL DEFAULT 1,
      category_id INTEGER NOT NULL,
      amount      REAL    NOT NULL DEFAULT 0,
      month       TEXT    NOT NULL,
      UNIQUE (user_id, category_id, month)
    );

    CREATE TABLE IF NOT EXISTS ai_log (
      id              INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id         INTEGER NOT NULL DEFAULT 1,
      description     TEXT    NOT NULL,
      ai_category     TEXT    NOT NULL,
      user_confirmed  INTEGER NOT NULL DEFAULT 1,
      created_at      TIMESTAMP NOT NULL DEFAULT (datetime('now','localtime'))
    );

    CREATE TABLE IF NOT EXISTS monthly_living (
      id         INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id    INTEGER NOT NULL DEFAULT 1,
      month      TEXT    NOT NULL,
      amount     REAL    NOT NULL DEFAULT 0,
      updated_at TIMESTAMP NOT NULL DEFAULT (datetime('now','localtime')),
      UNIQUE (user_id, month)
    );

    CREATE TABLE IF NOT EXISTS income_category (
      id      INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL DEFAULT 1,
      name    TEXT NOT NULL,
      icon    TEXT NOT NULL DEFAULT '💵',
      UNIQUE (user_id, name)
    );

    CREATE TABLE IF NOT EXISTS income (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id     INTEGER NOT NULL DEFAULT 1,
      amount      REAL    NOT NULL CHECK (amount > 0),
      description TEXT    NOT NULL DEFAULT '',
      category_id INTEGER NOT NULL,
      created_at  TIMESTAMP NOT NULL DEFAULT (datetime('now','localtime'))
    );
  `
  getDb().run(ddl)
  runMigrations()
  save()
}

/** 给已存在的数据库补 user_id 列（老版本兼容） */
function runMigrations() {
  // 第一步：给普通业务表加 user_id 列（加不上就忽略）
  const simpleCols = ['expense', 'budget', 'ai_log', 'monthly_living', 'income']
  for (const t of simpleCols) {
    try {
      getDb().run(`ALTER TABLE ${t} ADD COLUMN user_id INTEGER NOT NULL DEFAULT 1`)
      getDb().run(`UPDATE ${t} SET user_id = 1 WHERE user_id IS NULL OR user_id = 0`)
    } catch (e) {}
  }

  // 第二步：category —— 旧表 UNIQUE(name)，新表要 UNIQUE(user_id, name)
  // SQLite ALTER 不能改约束，只能备份→删→重建→回填
  migrateCategoryTable('category', 'name')
  migrateCategoryTable('income_category', 'name')
}

/** 迁移一个分类表（category / income_category 通用） */
function migrateCategoryTable(table, nameCol) {
  try {
    // 探测：表结构是否已经是新的 UNIQUE(user_id, name)
    // 不管有没有 user_id 列，都要检查 UNIQUE 约束
    const cols = getDb().exec(`PRAGMA table_info(${table})`)
    const colNames = cols[0]?.values.map(r => r[1]) || []
    const hasUserId = colNames.includes('user_id')

    // 检测 UNIQUE 索引里是否包含 user_id
    let uniqueHasUserId = false
    try {
      const idxList = getDb().exec(`PRAGMA index_list(${table})`)
      for (const idx of idxList[0]?.values || []) {
        // 找每个索引包含哪些列
        const idxInfo = getDb().exec(`PRAGMA index_info(${idx[1]})`)
        const idxCols = (idxInfo[0]?.values || []).map(r => r[2])
        if (idxCols.includes('user_id') && idxCols.includes(nameCol)) {
          uniqueHasUserId = true
          break
        }
      }
    } catch {}

    if (hasUserId && uniqueHasUserId) {
      // ✅ 完全是新结构
      try { getDb().run(`UPDATE ${table} SET user_id = 1 WHERE user_id IS NULL OR user_id = 0`) } catch {}
      return
    }

    // ❌ 需要重建（要么缺 user_id，要么 UNIQUE 约束还是老的）
    const backups = toRows(getDb().exec(`SELECT * FROM ${table}`))
    getDb().run(`DROP TABLE ${table}`)

    // 新表 DDL（必须跟 createTables 里的一致）
    if (table === 'category') {
      getDb().run(`
        CREATE TABLE category (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL DEFAULT 1,
          name TEXT NOT NULL,
          icon TEXT NOT NULL DEFAULT '💰',
          is_default INTEGER NOT NULL DEFAULT 1,
          UNIQUE (user_id, name)
        )`)
    } else {
      getDb().run(`
        CREATE TABLE income_category (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          user_id INTEGER NOT NULL DEFAULT 1,
          name TEXT NOT NULL,
          icon TEXT NOT NULL DEFAULT '💵',
          UNIQUE (user_id, name)
        )`)
    }

    // 回填：全部标到默认用户 user_id=1
    for (const row of backups) {
      getDb().run(
        `INSERT INTO ${table} (id, user_id, ${nameCol}, icon${table === 'category' ? ', is_default' : ''})
         VALUES (?, 1, ?, ?, ?${table === 'category' ? ', ?' : ''})`,
        table === 'category'
          ? [row.id, row.name, row.icon, row.is_default ?? 1]
          : [row.id, row.name, row.icon]
      )
    }
    console.log(`[db] ✅ 迁移 ${table} 到新结构（unique(user_id, ${nameCol})）：${backups.length} 条记录已回填`)
  } catch (e) {
    console.warn(`[db] ⚠️ migrate ${table} failed:`, e.message)
  }
}

function seedIfEmpty(userId = 1) {
  // 每个用户独立 seed 自己的分类
  const result = getDb().exec('SELECT COUNT(*) AS c FROM category WHERE user_id = ?', [userId])
  const count = result[0]?.values?.[0]?.[0] ?? 0
  if (count === 0) {
    const defaults = [
      ['餐饮-食堂', '🍚'], ['餐饮-外卖', '🥡'], ['餐饮-饮品', '🧋'],
      ['日用百货', '🧴'], ['交通出行', '🚇'], ['学习资料', '📚'],
      ['休闲娱乐', '🎮'], ['医疗健康', '💊'], ['通讯网络', '📱'], ['其他', '📦']
    ]
    const stmt = getDb().prepare('INSERT INTO category (user_id, name, icon, is_default) VALUES (?, ?, ?, 1)')
    for (const [n, i] of defaults) stmt.run([userId, n, i])
    stmt.free()
  }

  const incResult = getDb().exec('SELECT COUNT(*) AS c FROM income_category WHERE user_id = ?', [userId])
  const incCount = incResult[0]?.values?.[0]?.[0] ?? 0
  if (incCount === 0) {
    const defaults = [
      ['工资', '💰'], ['兼职', '💼'], ['红包', '🧧'], ['理财收益', '📈'],
      ['退款/报销', '💳'], ['家人给的', '👨‍👩‍👧'], ['其他收入', '💵']
    ]
    const stmt = getDb().prepare('INSERT INTO income_category (user_id, name, icon) VALUES (?, ?, ?)')
    for (const [n, i] of defaults) stmt.run([userId, n, i])
    stmt.free()
  }
  save()
}

/** 给新用户种子一些示例数据（迭代 2 新增） —— 让首次打开不空 */
function seedDemoData(userId = 1) {
  // 只在完全没有支出记录时才 seed
  const check = getDb().exec('SELECT COUNT(*) AS c FROM expense WHERE user_id = ?', [userId])
  const count = check[0]?.values?.[0]?.[0] ?? 0
  if (count > 0) return

  // 取本月
  const now = new Date()
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  // 先 seed 分类（确保有）
  seedIfEmpty(userId)

  // 查分类 id
  const cats = toRows(getDb().exec('SELECT id, name FROM category WHERE user_id = ?', [userId]))
  const findCat = (name) => cats.find(c => c.name === name)?.id

  // 示例支出（5 条，分布在今天和前几天）
  const today = new Date()
  const demoExpenses = [
    { desc: '食堂午餐', amount: 15.5, cat: '餐饮-食堂', dayOffset: 0 },
    { desc: '蜜雪冰城奶茶', amount: 8.0, cat: '餐饮-饮品', dayOffset: 0 },
    { desc: '地铁通勤', amount: 6.0, cat: '交通出行', dayOffset: -1 },
    { desc: '京东买书', amount: 89.0, cat: '学习资料', dayOffset: -2 },
    { desc: '美团外卖', amount: 32.8, cat: '餐饮-外卖', dayOffset: -3 }
  ]

  const expStmt = getDb().prepare(
    'INSERT INTO expense (user_id, amount, description, category_id, created_at) VALUES (?, ?, ?, ?, ?)'
  )
  for (const d of demoExpenses) {
    const catId = findCat(d.cat)
    if (!catId) continue
    const date = new Date(today)
    date.setDate(date.getDate() + d.dayOffset)
    const created_at = date.toISOString().slice(0, 19).replace('T', ' ')
    expStmt.run([userId, d.amount, d.desc, catId, created_at])
  }
  expStmt.free()

  // 示例收入（1 条）
  const incCats = toRows(getDb().exec('SELECT id, name FROM income_category WHERE user_id = ?', [userId]))
  const salaryCat = incCats.find(c => c.name === '工资')?.id
  if (salaryCat) {
    const incStmt = getDb().prepare(
      'INSERT INTO income (user_id, amount, description, category_id, created_at) VALUES (?, ?, ?, ?, ?)'
    )
    incStmt.run([userId, 8000, '月薪', salaryCat, `${month}-01 10:00:00`])
    incStmt.free()
  }

  // 示例生活费（2000 元/月）
  const livingStmt = getDb().prepare(
    'INSERT OR REPLACE INTO monthly_living (user_id, month, amount, updated_at) VALUES (?, ?, ?, ?)'
  )
  livingStmt.run([userId, month, 2000, new Date().toISOString().slice(0, 19).replace('T', ' ')])
  livingStmt.free()

  save()
  console.log(`[db] ✅ seedDemoData: userId=${userId} 已种子示例数据`)
}

// ===== 密码哈希 =====
function hashPassword(pwd) {
  return crypto.createHash('sha256').update(String(pwd)).digest('hex')
}

// ===== 认证 DAO =====

// 用户名：只能字母+数字，6-16 字符
const USERNAME_RE = /^[A-Za-z0-9]{3,16}$/
// 密码：只能字母+数字，6-32 字符（不能有特殊字符）
const PASSWORD_RE = /^[A-Za-z0-9]{6,32}$/

export const authDao = {
  /** 注册。返回 user 对象（不含 password_hash），或抛错 */
  register({ username, password, nickname = '小熊' }) {
    if (!username) throw new Error('用户名不能为空')
    if (!USERNAME_RE.test(username)) {
      throw new Error('用户名只能是字母和数字，3-16 个字符')
    }
    if (!password || !PASSWORD_RE.test(password)) {
      throw new Error('密码必须是字母和数字的组合，6 位以上，不能有特殊字符')
    }

    const exists = toRows(getDb().exec(
      'SELECT id FROM user_account WHERE username = ?', [username]
    ))
    if (exists.length) throw new Error('这个用户名已经被占用啦 🐻')

    getDb().run(
      'INSERT INTO user_account (username, password_hash, nickname) VALUES (?, ?, ?)',
      [username, hashPassword(password), nickname]
    )
    const id = getDb().exec('SELECT last_insert_rowid() AS id')[0].values[0][0]
    seedIfEmpty(id) // 新用户 seed 默认分类（空分类也没法记账）
    // seedDemoData(id) // 已移除：新用户注册后保持空白
    save()
    return this.getById(id)
  },

  /** 登录。返回 user 对象或 null */
  login({ username, password }) {
    const rows = toRows(getDb().exec(
      'SELECT * FROM user_account WHERE username = ? AND password_hash = ?',
      [username, hashPassword(password)]
    ))
    if (!rows.length) return null
    return this.getById(rows[0].id)
  },

  getById(id) {
    const rows = toRows(getDb().exec(
      'SELECT id, username, nickname, bio, avatar, created_at FROM user_account WHERE id = ?', [id]
    ))
    return rows[0] || null
  },

  updateProfile(id, { nickname, bio }) {
    const stmt = getDb().prepare(
      'UPDATE user_account SET nickname = COALESCE(?, nickname), bio = COALESCE(?, bio) WHERE id = ?'
    )
    stmt.run([nickname || null, bio ?? null, id])
    stmt.free()
    save()
    return this.getById(id)
  },

  changePassword(id, { oldPassword, newPassword }) {
    const rows = toRows(getDb().exec(
      'SELECT password_hash FROM user_account WHERE id = ?', [id]
    ))
    if (!rows.length) throw new Error('用户不存在')
    if (rows[0].password_hash !== hashPassword(oldPassword)) throw new Error('原密码不正确')
    if (!newPassword || !PASSWORD_RE.test(newPassword)) {
      throw new Error('新密码必须是字母和数字的组合，6 位以上，不能有特殊字符')
    }
    getDb().run(
      'UPDATE user_account SET password_hash = ? WHERE id = ?',
      [hashPassword(newPassword), id]
    )
    save()
    return { ok: true }
  },

  /** 确保有一个默认用户（老数据库兼容：自动创建 id=1 的用户） */
  ensureDefaultUser() {
    const rows = toRows(getDb().exec('SELECT COUNT(*) AS c FROM user_account'))
    if (rows[0]?.c === 0) {
      getDb().run(
        'INSERT INTO user_account (id, username, password_hash, nickname) VALUES (1, "小熊默认用户", ?, "小熊")',
        [hashPassword('bearbear')]
      )
      seedIfEmpty(1)
      seedDemoData(1) // 默认用户也种子示例数据
      save()
    }
  }
}

// ===== 查询辅助 =====

/** exec 结果 → 扁平对象数组 */
function toRows(execResult) {
  if (!execResult || execResult.length === 0) return []
  const { columns, values } = execResult[0]
  return values.map(row => {
    const obj = {}
    columns.forEach((col, i) => { obj[col] = row[i] })
    return obj
  })
}

// ===== CRUD 操作 =====

export const expenseDao = {
  create(userId, { amount, description, category_id, ai_classified = 0 }) {
    const stmt = getDb().prepare(
      'INSERT INTO expense (user_id, amount, description, category_id, ai_classified) VALUES (?, ?, ?, ?, ?)'
    )
    stmt.run([userId, amount, description || '', category_id, ai_classified ? 1 : 0])
    stmt.free()
    save()
    return toRows(getDb().exec('SELECT * FROM expense WHERE id = last_insert_rowid()'))[0]
  },

  list(userId, { month, order = 'desc' } = {}) {
    const orderSql = order === 'asc' ? 'ASC' : 'DESC'
    const sqlBase = `SELECT e.*, c.name AS category_name, c.icon AS category_icon
         FROM expense e JOIN category c ON e.category_id = c.id
         WHERE e.user_id = ?`
    const sql = month
      ? sqlBase + ` AND strftime('%Y-%m', e.created_at) = ? ORDER BY e.created_at ${orderSql}`
      : sqlBase + ` ORDER BY e.created_at ${orderSql}`
    if (month) return toRows(getDb().exec(sql, [userId, month]))
    return toRows(getDb().exec(sql, [userId]))
  },

  update(userId, id, { amount, description, category_id }) {
    getDb().run(
      'UPDATE expense SET amount=?, description=?, category_id=? WHERE id=? AND user_id=?',
      [amount, description || '', category_id, id, userId]
    )
    save()
    return toRows(getDb().exec('SELECT * FROM expense WHERE id = ?', [id]))[0]
  },

  delete(userId, id) {
    getDb().run('DELETE FROM expense WHERE id = ? AND user_id = ?', [id, userId])
    save()
    return { changes: 1 }
  },

  summary(userId, month) {
    const total = Number(toRows(getDb().exec(
      `SELECT SUM(amount) AS total FROM expense WHERE user_id = ? AND strftime('%Y-%m', created_at) = ?`,
      [userId, month]
    ))[0]?.total || 0)

    const byCategory = toRows(getDb().exec(
      `SELECT c.id, c.name, c.icon, SUM(e.amount) AS amount
       FROM expense e JOIN category c ON e.category_id = c.id
       WHERE e.user_id = ? AND strftime('%Y-%m', e.created_at) = ?
       GROUP BY c.id ORDER BY amount DESC`, [userId, month]
    )).map(r => ({ ...r, total }))

    return { month, total, byCategory }
  },

  dailyTotals(userId, month) {
    return toRows(getDb().exec(
      `SELECT strftime('%Y-%m-%d', created_at) AS day, SUM(amount) AS amount
       FROM expense WHERE user_id = ? AND strftime('%Y-%m', created_at) = ?
       GROUP BY day ORDER BY day ASC`, [userId, month]
    ))
  },

  exportCsv(userId, month) {
    const rows = this.list(userId, { month, order: 'asc' })
    const header = 'id,时间,金额,描述,分类\n'
    const body = rows.map(r =>
      [r.id, r.created_at, r.amount, `"${(r.description || '').replace(/"/g, '""')}"`, r.category_name].join(',')
    ).join('\n')
    return header + body
  }
}

export const categoryDao = {
  all(userId) {
    return toRows(getDb().exec(
      'SELECT * FROM category WHERE user_id = ? ORDER BY id ASC', [userId]
    ))
  },

  seed(userId) {
    getDb().run('DELETE FROM expense WHERE user_id = ?', [userId])
    getDb().run('DELETE FROM budget WHERE user_id = ?', [userId])
    getDb().run('DELETE FROM category WHERE user_id = ?', [userId])
    seedIfEmpty(userId)
    return this.all(userId)
  }
}

export const budgetDao = {
  get(userId, month) {
    return toRows(getDb().exec(
      `SELECT b.*, c.name AS category_name, c.icon AS category_icon
       FROM budget b JOIN category c ON b.category_id = c.id
       WHERE b.user_id = ? AND b.month = ? ORDER BY b.amount DESC`, [userId, month]
    ))
  },

  upsert(userId, { category_id, amount, month }) {
    getDb().run(
      `INSERT INTO budget (user_id, category_id, amount, month) VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, category_id, month) DO UPDATE SET amount=excluded.amount`,
      [userId, category_id, amount, month]
    )
    save()
    return this.get(userId, month)
  },

  execution(userId, month) {
    return toRows(getDb().exec(
      `SELECT c.id AS category_id, c.name AS category_name, c.icon AS category_icon,
              COALESCE(b.amount, 0) AS budget,
              COALESCE(SUM(e.amount), 0) AS spent
       FROM category c
       LEFT JOIN budget b ON b.category_id = c.id AND b.month = ? AND b.user_id = c.user_id
       LEFT JOIN expense e ON e.category_id = c.id AND strftime('%Y-%m', e.created_at) = ? AND e.user_id = c.user_id
       WHERE c.user_id = ? AND (b.amount > 0 OR e.amount IS NOT NULL)
       GROUP BY c.id
       ORDER BY budget DESC`, [month, month, userId]
    ))
  }
}

export const aiLogDao = {
  write(userId, { description, ai_category, user_confirmed }) {
    getDb().run(
      'INSERT INTO ai_log (user_id, description, ai_category, user_confirmed) VALUES (?, ?, ?, ?)',
      [userId, description, ai_category, user_confirmed ? 1 : 0]
    )
    save()
  }
}

export const livingDao = {
  get(userId, month) {
    const rows = toRows(getDb().exec(
      'SELECT * FROM monthly_living WHERE user_id = ? AND month = ?', [userId, month]
    ))
    return rows[0] || null
  },

  upsert(userId, { month, amount }) {
    getDb().run(
      `INSERT INTO monthly_living (user_id, month, amount) VALUES (?, ?, ?)
       ON CONFLICT(user_id, month) DO UPDATE SET amount=excluded.amount,
                                                 updated_at=datetime('now','localtime')`,
      [userId, month, amount]
    )
    save()
    return this.get(userId, month)
  },

  balance(userId, month) {
    const row = this.get(userId, month)
    const living = row ? Number(row.amount) : 0

    const spent = Number(toRows(getDb().exec(
      `SELECT COALESCE(SUM(amount), 0) AS spent
       FROM expense WHERE user_id = ? AND strftime('%Y-%m', created_at) = ?`, [userId, month]
    ))[0]?.spent || 0)

    const remaining = living - spent
    const pct = living > 0 ? Math.round((spent / living) * 100) : 0
    return { month, living, spent, remaining, pct, set: living > 0 }
  }
}

export const incomeCategoryDao = {
  all(userId) {
    return toRows(getDb().exec(
      'SELECT * FROM income_category WHERE user_id = ? ORDER BY id ASC', [userId]
    ))
  }
}

export const incomeDao = {
  create(userId, { amount, description, category_id }) {
    const stmt = getDb().prepare(
      'INSERT INTO income (user_id, amount, description, category_id) VALUES (?, ?, ?, ?)'
    )
    stmt.run([userId, amount, description || '', category_id])
    stmt.free()
    save()
    return toRows(getDb().exec('SELECT * FROM income WHERE id = last_insert_rowid()'))[0]
  },

  list(userId, { month, order = 'desc' } = {}) {
    const orderSql = order === 'asc' ? 'ASC' : 'DESC'
    const sqlBase = `SELECT i.*, c.name AS category_name, c.icon AS category_icon
         FROM income i JOIN income_category c ON i.category_id = c.id
         WHERE i.user_id = ?`
    const sql = month
      ? sqlBase + ` AND strftime('%Y-%m', i.created_at) = ? ORDER BY i.created_at ${orderSql}`
      : sqlBase + ` ORDER BY i.created_at ${orderSql}`
    if (month) return toRows(getDb().exec(sql, [userId, month]))
    return toRows(getDb().exec(sql, [userId]))
  },

  delete(userId, id) {
    getDb().run('DELETE FROM income WHERE id = ? AND user_id = ?', [id, userId])
    save()
    return { changes: 1 }
  },

  summary(userId, month) {
    const total = Number(toRows(getDb().exec(
      `SELECT SUM(amount) AS total FROM income WHERE user_id = ? AND strftime('%Y-%m', created_at) = ?`,
      [userId, month]
    ))[0]?.total || 0)

    const byCategory = toRows(getDb().exec(
      `SELECT c.id, c.name, c.icon, SUM(i.amount) AS amount
       FROM income i JOIN income_category c ON i.category_id = c.id
       WHERE i.user_id = ? AND strftime('%Y-%m', i.created_at) = ?
       GROUP BY c.id ORDER BY amount DESC`, [userId, month]
    )).map(r => ({ ...r, total }))

    return { month, total, byCategory }
  },

  dailyTotals(userId, month) {
    return toRows(getDb().exec(
      `SELECT strftime('%Y-%m-%d', created_at) AS day, SUM(amount) AS amount
       FROM income WHERE user_id = ? AND strftime('%Y-%m', created_at) = ?
       GROUP BY day ORDER BY day ASC`, [userId, month]
    ))
  }
}

export const ledgerDao = {
  totalBalance(userId) {
    const income = Number(toRows(getDb().exec(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM income WHERE user_id = ?', [userId]
    ))[0]?.total || 0)
    const expense = Number(toRows(getDb().exec(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM expense WHERE user_id = ?', [userId]
    ))[0]?.total || 0)
    return { income, expense, balance: income - expense }
  },

  monthSummary(userId, month) {
    const income = Number(toRows(getDb().exec(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM income WHERE user_id = ? AND strftime(\'%Y-%m\', created_at) = ?',
      [userId, month]
    ))[0]?.total || 0)
    const expense = Number(toRows(getDb().exec(
      'SELECT COALESCE(SUM(amount), 0) AS total FROM expense WHERE user_id = ? AND strftime(\'%Y-%m\', created_at) = ?',
      [userId, month]
    ))[0]?.total || 0)
    return { month, income, expense, balance: income - expense }
  },

  dailyDetail(userId, day) {
    const income = toRows(getDb().exec(
      `SELECT i.*, c.name AS category_name, c.icon AS category_icon
       FROM income i JOIN income_category c ON i.category_id = c.id
       WHERE i.user_id = ? AND strftime('%Y-%m-%d', i.created_at) = ?
       ORDER BY i.created_at DESC`, [userId, day]
    ))
    const expense = toRows(getDb().exec(
      `SELECT e.*, c.name AS category_name, c.icon AS category_icon
       FROM expense e JOIN category c ON e.category_id = c.id
       WHERE e.user_id = ? AND strftime('%Y-%m-%d', e.created_at) = ?
       ORDER BY e.created_at DESC`, [userId, day]
    ))
    const incomeTotal = income.reduce((s, r) => s + Number(r.amount), 0)
    const expenseTotal = expense.reduce((s, r) => s + Number(r.amount), 0)
    return { day, income, expense, incomeTotal, expenseTotal, net: incomeTotal - expenseTotal }
  },

  monthDaily(userId, month) {
    const rows = toRows(getDb().exec(
      `SELECT strftime('%Y-%m-%d', created_at) AS day,
              'income' AS type, SUM(amount) AS amount
       FROM income WHERE user_id = ? AND strftime('%Y-%m', created_at) = ?
       GROUP BY day
       UNION ALL
       SELECT strftime('%Y-%m-%d', created_at) AS day,
              'expense' AS type, SUM(amount) AS amount
       FROM expense WHERE user_id = ? AND strftime('%Y-%m', created_at) = ?
       GROUP BY day
       ORDER BY day ASC`, [userId, month, userId, month]
    ))
    const map = {}
    for (const r of rows) {
      if (!map[r.day]) map[r.day] = { day: r.day, income: 0, expense: 0 }
      if (r.type === 'income') map[r.day].income = Number(r.amount)
      else map[r.day].expense = Number(r.amount)
    }
    return Object.values(map).sort((a, b) => a.day.localeCompare(b.day))
  }
}

// ===== 设置存储（JSON 文件，不走 SQLite） =====
// 存 userDataPath/settings.json，按 user_id 隔离
let settingsDir = ''
let settingsFilePath = ''

export function initSettingsStore(userDataPath) {
  settingsDir = path.join(userDataPath, 'settings')
  if (!fs.existsSync(settingsDir)) {
    fs.mkdirSync(settingsDir, { recursive: true })
  }
  settingsFilePath = path.join(settingsDir, 'ai_settings.json')
  if (!fs.existsSync(settingsFilePath)) {
    fs.writeFileSync(settingsFilePath, JSON.stringify({}, null, 2))
  }
}

function readAllSettings() {
  try {
    return JSON.parse(fs.readFileSync(settingsFilePath, 'utf-8'))
  } catch {
    return {}
  }
}

function writeAllSettings(data) {
  fs.writeFileSync(settingsFilePath, JSON.stringify(data, null, 2))
}

export const settingsDao = {
  /** 读取某用户的 AI 设置 */
  getAi(userId) {
    const all = readAllSettings()
    return all[userId]?.ai || {
      provider: 'none',
      ollamaUrl: 'http://localhost:11434',
      ollamaModel: 'qwen2.5:7b',
      cloudApiUrl: '',
      cloudApiKey: '',
      cloudModel: '',
      enabled: false
    }
  },

  /** 保存某用户的 AI 设置 */
  saveAi(userId, aiConfig) {
    const all = readAllSettings()
    all[userId] = all[userId] || {}
    all[userId].ai = { ...this.getAi(userId), ...aiConfig }
    writeAllSettings(all)
    return all[userId].ai
  }
}

/** 供 ai.js 读取当前 AI 配置（不经过 IPC） */
export function getAiConfig() {
  // 优先从 settings 文件读
  if (settingsFilePath && fs.existsSync(settingsFilePath)) {
    // 这里简化处理：如果有 userId 上下文的话应该用 userId 隔离
    // 但 ai.js 里直接用全局配置，所以从第一个用户读
    try {
      const all = JSON.parse(fs.readFileSync(settingsFilePath, 'utf-8'))
      const keys = Object.keys(all)
      if (keys.length > 0 && all[keys[0]]?.ai) {
        return all[keys[0]].ai
      }
    } catch {}
  }
  // 兜底：环境变量
  return {
    provider: process.env.LL_PROVIDER || 'none',
    ollamaUrl: process.env.LL_OLLAMA_URL || 'http://localhost:11434',
    ollamaModel: process.env.LL_OLLAMA_MODEL || 'qwen2.5:7b',
    cloudApiUrl: process.env.LL_CLOUD_URL || '',
    cloudApiKey: process.env.LL_CLOUD_KEY || '',
    cloudModel: '',
    enabled: false
  }
}
