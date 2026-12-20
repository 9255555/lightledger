/**
 * 生成《轻松账 LightLedger》说明文档
 * 运行: node scripts/gen-doc.mjs
 */
import {
  Document, Packer, Paragraph, TextRun, HeadingLevel,
  AlignmentType, BorderStyle, WidthType, ShadingType,
  Table, TableRow, TableCell, Header, Footer, PageNumber,
  LevelFormat
} from 'docx'
import fs from 'node:fs'
import path from 'node:path'

const FONT = { ascii: 'Arial', hAnsi: 'Arial', eastAsia: 'Microsoft YaHei' }
const baseRun = (text, opts = {}) => new TextRun({ text, font: FONT, size: 22, ...opts })

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 400, after: 200 },
    children: [new TextRun({ text, bold: true, size: 36, font: FONT })]
  })
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 300, after: 120 },
    children: [new TextRun({ text, bold: true, size: 28, font: FONT })]
  })
}
function p(text, opts = {}) {
  return new Paragraph({
    spacing: { after: 120, line: 360 },
    children: [baseRun(text)],
    ...opts
  })
}
function bold(text) { return new TextRun({ text, bold: true, font: FONT, size: 22 }) }

function bullet(text) {
  return new Paragraph({
    numbering: { reference: 'bullets', level: 0 },
    spacing: { after: 80, line: 320 },
    children: [baseRun(text)]
  })
}

function numbered(text) {
  return new Paragraph({
    numbering: { reference: 'numbers', level: 0 },
    spacing: { after: 80, line: 320 },
    children: [baseRun(text)]
  })
}

// ============ 构建文档 ============
const children = []

// 封面
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 2400, after: 400 },
  children: [new TextRun({ text: '轻松账 LightLedger', bold: true, size: 72, font: FONT })]
}))
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 200 },
  children: [new TextRun({ text: '—— 轻松熊风 AI 个人账单管家', size: 32, font: FONT, color: '8B5A2B' })]
}))
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 600 },
  children: [new TextRun({ text: '版本: v1.0.0', size: 24, font: FONT })]
}))
children.push(new Paragraph({ alignment: AlignmentType.CENTER,
  children: [new TextRun({ text: '技术栈: Vue3 + Electron + sql.js + Ollama AI', size: 22, font: FONT, color: '666666' })]
}))
children.push(new Paragraph({ children: [] }))
children.push(new Paragraph({ alignment: AlignmentType.CENTER,
  children: [new TextRun({ text: '2025年12月', size: 22, font: FONT, color: '666666' })]
}))
children.push(new Paragraph({ children: [] }))
children.push(new Paragraph({ children: [] }))

// ============ 1. 项目概述 ============
children.push(h1('一、项目概述'))
children.push(p('轻松账 (LightLedger) 是一款面向个人用户的桌面端 AI 记账应用。应用采用可爱的轻松熊风格 UI，整合本地关键词规则与大语言模型 (Ollama/云端)，将 AI 能力作为核心功能而非可选辅助。'))
children.push(p('与传统记账应用不同，轻松账的 AI 贯穿整个记账流程：'))

const aiTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [2500, 6500],
  rows: [
    new TableRow({ cantSplit: true, children: [
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('AI 能力')] })] }),
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('说明')] })] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('自动分类')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('关键词规则层 (奶茶/地铁/食堂...) + AI 模型层 (Ollama/Cloud) 双层识别')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('月度洞察')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('AI 生成人话点评：本月餐饮-外卖占 35%，储蓄率 42%，小熊建议...')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('预算建议')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('基于上月支出 x 1.1 缓冲，AI 模型生成温暖提醒')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('超支提醒')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('实时生成超支通知话术，不是干巴巴的数字')] })
    ]})
  ]
})
children.push(aiTable)

// ============ 2. 功能清单 ============
children.push(h1('二、功能清单'))

children.push(h2('2.1 用户系统'))
children.push(bullet('注册/登录 —— 用户名 (字母+数字 3-16) + 密码 (字母+数字 6-32)'))
children.push(bullet('用户隔离 —— 所有业务表通过 user_id 字段隔离'))
children.push(bullet('密码哈希 —— SHA-256 存储'))
children.push(bullet('默认用户 —— 老数据库兼容时自动创建'))

children.push(h2('2.2 收支管理'))
children.push(bullet('支出记账 —— 金额 + 描述 + AI 自动分类'))
children.push(bullet('收入记账 —— 独立收入分类体系 (7 个默认)'))
children.push(bullet('分类管理 —— 10 个默认支出分类 + 用户自定义'))
children.push(bullet('删除/修改记录'))
children.push(bullet('CSV 导出'))

children.push(h2('2.3 AI 核心功能'))
children.push(bullet('自动分类 —— 规则层 10 大场景 + Ollama/Cloud 模型层兜底'))
children.push(bullet('月度洞察卡片 —— Dashboard 顶部 AI 生成人话总结'))
children.push(bullet('预算智能建议 —— Budget 页面"小熊帮你定预算"'))
children.push(bullet('超支 AI 提醒 —— 设置 AI 预算阈值自动生成通知'))
children.push(bullet('AI 配置面板 —— Settings 页选择 Ollama 本地模型或云端 API'))

children.push(h2('2.4 统计与分析'))
children.push(bullet('月度收支合计 —— 三张奶油棕卡片'))
children.push(bullet('每日日历视图 —— DailyDetail 精确到天的明细'))
children.push(bullet('饼图 + 折线图 —— 收/支双轨统计'))
children.push(bullet('预算执行进度 —— 分类百分比进度条'))

children.push(h2('2.5 预算与生活费'))
children.push(bullet('月度生活费总额设置'))
children.push(bullet('分类预算设置 + 批量快速设置'))
children.push(bullet('预算执行度百分比'))
children.push(bullet('跨月余额自动联动'))

// ============ 3. 技术架构 ============
children.push(h1('三、技术架构'))

children.push(h2('3.1 整体架构'))
children.push(p('轻松账采用经典的 Electron 三层架构：'))
children.push(numbered('主进程 (main.js) —— 应用入口、数据库初始化、IPC 注册'))
children.push(numbered('预加载层 (preload.js) —— 安全白名单 + userId 自动注入'))
children.push(numbered('渲染层 (Vue3) —— 路由守卫 + 页面组件'))

children.push(h2('3.2 技术栈'))
const techTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [2500, 6500],
  rows: [
    new TableRow({ cantSplit: true, children: [
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('模块')] })] }),
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('技术')] })] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('桌面框架')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('Electron 33')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('前端')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('Vue3 + Vite 5 + Vue Router 4')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('数据库')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('sql.js —— SQLite 的 WebAssembly 版本')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('AI 层')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('本地关键词规则 + Ollama (本地) / 兼容 OpenAI 的云端 API')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('打包')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('electron-builder —— NSIS Windows 安装包')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('图表')] }),
      new TableCell({ width: { size: 6500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('Chart.js + vue-chartjs')] })
    ]})
  ]
})
children.push(techTable)

// ============ 4. 数据库设计 ============
children.push(h1('四、数据库设计'))
children.push(p('数据库文件位置: %APPDATA%\\lightledger\\data\\lightledger.db'))

children.push(h2('4.1 认证核心表'))
children.push(bullet('user_account —— 用户账号 (id, username UNIQUE, password_hash SHA-256, nickname, bio, avatar, created_at)'))

children.push(h2('4.2 业务表 (全部带 user_id 外键隔离)'))
children.push(bullet('category —— 支出分类 (UNIQUE(user_id, name))'))
children.push(bullet('expense —— 支出记录 (amount CHECK > 0, ai_classified 标记 AI 识别)'))
children.push(bullet('income_category —— 收入分类'))
children.push(bullet('income —— 收入记录'))
children.push(bullet('budget —— 分类预算 (UNIQUE(user_id, category_id, month))'))
children.push(bullet('monthly_living —— 月度生活费'))
children.push(bullet('ai_log —— AI 分类历史日志 (description → ai_category → user_confirmed)'))

children.push(h2('4.3 配置存储'))
children.push(p('AI 配置不存 SQLite，而是 JSON 文件: %APPDATA%\\lightledger\\settings\\ai_settings.json，按 user_id 隔离。'))
children.push(p('包含 provider 选择 (none/ollama/cloud)、Ollama URL + 模型、云端 API URL + Key + 模型。'))

// ============ 5. AI 模块详解 ============
children.push(h1('五、AI 模块详解'))

children.push(h2('5.1 双层架构'))
children.push(p('AI 模块采用分层策略，确保任何环境下都能工作：'))

children.push(h2('第一层: 本地关键词规则 (永远启用)'))
children.push(p('内置 10 个高频消费场景的关键词映射，零成本、极速响应：'))
children.push(bullet('奶茶: 蜜雪/喜茶/奈雪/霸王茶姬/库迪/瑞幸 → 餐饮-饮品'))
children.push(bullet('食堂: 食堂/小炒/盖饭/黄焖鸡 → 餐饮-食堂'))
children.push(bullet('外卖: 美团/饿了么/肯德基/麦当劳 → 餐饮-外卖'))
children.push(bullet('交通: 地铁/公交/打车/滴滴 → 交通出行'))
children.push(bullet('学习: 书/教材/当当/知网 → 学习资料'))
children.push(p('规则层可覆盖日常记账 70%+ 的场景，即使不开 AI 也能自动分类。'))

children.push(h2('第二层: AI 模型 (可选，Settings 页面启用)'))
children.push(p('支持两种 AI 后端：'))
children.push(bold('Ollama 本地模型'))
children.push(p('默认模型 qwen2.5:7b，完全免费、数据不出本机。需要用户先安装 Ollama 并 pull 模型。'))
children.push(bold('云端 API'))
children.push(p('兼容 OpenAI 格式的 /v1/chat/completions 接口，可接入任意支持 Chat Completions 的服务。'))

children.push(h2('5.2 AI 四大能力'))

const aiCapTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [2000, 3500, 3500],
  rows: [
    new TableRow({ cantSplit: true, children: [
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('能力')] })] }),
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('规则层')] })] }),
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('AI 模型层')] })] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('自动分类')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('关键词匹配 + 0.95+ 自动选中')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('Prompt 选择分类 ID')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('月度洞察')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('储蓄率/超支/Top 分类')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('人话点评 Prompt，风格化输出')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('预算建议')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('上月支出 x 1.1 缓冲')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('温暖总结 Prompt')] })
    ]})
  ]
})
children.push(aiCapTable)

children.push(h2('5.3 为什么 AI 不可替代'))
children.push(p('拿掉 AI 模块后，以下功能变为空白或降级：'))
children.push(numbered('Dashboard 顶部 AI 洞察卡 —— 没有 AI 就没人话点评，只剩干巴巴的数字'))
children.push(numbered('Budget 页"小熊帮你定预算" —— 规则层只能算数值，不会给"本月外卖花了 300 多，小熊提醒你省省哦"这种温度化建议'))
children.push(numbered('罕见描述的分类 —— 规则层只有 10 个高频场景，"给充电宝买了个壳"这种描述只能靠 AI 模型理解'))

// ============ 6. 安装与启动 ============
children.push(h1('六、安装与启动'))

children.push(h2('6.1 开发模式'))
children.push(numbered('cd lightledger'))
children.push(numbered('npm install'))
children.push(numbered('npm run dev'))
children.push(p('Vite 启动开发服务器 + Electron 自动连接，支持 HMR 热更新。'))

children.push(h2('6.2 生产构建'))
children.push(numbered('npm run build —— 仅打包前端 (dist/)'))
children.push(numbered('npm run pack —— 解包版本 (release/win-unpacked/)'))
children.push(numbered('npm run dist —— 完整 NSIS 安装包 (release/轻松账 Setup x.x.x.exe)'))

children.push(h2('6.3 AI 启用'))
children.push(numbered('安装 Ollama: https://ollama.com/download'))
children.push(numbered('拉模型: ollama pull qwen2.5:7b'))
children.push(numbered('打开轻松账 → 设置 → AI 账单管家 → 启用 → 选 Ollama → 测试 → 保存'))

// ============ 7. 项目文件结构 ============
children.push(h1('七、项目文件结构'))

children.push(p('lightledger/'))
children.push(p('├── electron/                  主进程模块', { indent: true }))
children.push(p('│   ├── main.js                Electron 入口，initDatabase + registerIpcHandlers', { indent: true }))
children.push(p('│   ├── db.js                  所有 DAO + 迁移脚本 + settingsDao', { indent: true }))
children.push(p('│   ├── ipc.js                 32 个 IPC handlers', { indent: true }))
children.push(p('│   ├── preload.js             安全白名单 + userId 自动注入', { indent: true }))
children.push(p('│   └── ai.js                  AI 四大能力 + 双层架构', { indent: true }))
children.push(p('├── src/                       渲染层 (Vue3)', { indent: true }))
children.push(p('│   ├── router/index.js        Hash 路由 + beforeEach 守卫', { indent: true }))
children.push(p('│   ├── theme.css              CSS 变量 + ZCOOL KuaiLe 字体', { indent: true }))
children.push(p('│   └── views/                 9 个页面组件', { indent: true }))
children.push(p('├── vite.config.js             sql.js WASM + node:* rollup external', { indent: true }))
children.push(p('└── package.json               electron-builder NSIS 配置', { indent: true }))

// ============ 8. Git 迭代历史 ============
children.push(h1('八、Git 迭代历史'))

children.push(p('项目三轮迭代，每轮对应一个 Git commit：'))

const gitTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [1500, 2000, 5500],
  rows: [
    new TableRow({ cantSplit: true, children: [
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 1500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('轮次')] })] }),
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('版本')] })] }),
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 5500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('核心改动')] })] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 1500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('迭代 1')] }),
      new TableCell({ width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('v0.3.0')] }),
      new TableCell({ width: { size: 5500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('AI 账单管家 —— ai.js 全重写, Settings AI 面板, Dashboard AI 洞察卡, Budget AI 预算建议')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 1500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('迭代 2')] }),
      new TableCell({ width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('v0.4.0')] }),
      new TableCell({ width: { size: 5500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('用户体验打磨 —— seedDemoData 示例数据, AddExpense AI 失败友好提示')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 1500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('迭代 3')] }),
      new TableCell({ width: { size: 2000, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('v1.0.0')] }),
      new TableCell({ width: { size: 5500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('课程交付 —— electron-builder NSIS 安装包, 说明文档, 最终 tag')] })
    ]})
  ]
})
children.push(gitTable)

children.push(p('Git 命令查看: git log --oneline'))

// ============ 9. 课程目标对照 ============
children.push(h1('九、课程目标对照'))

const goalTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [3500, 2500, 3500],
  rows: [
    new TableRow({ cantSplit: true, children: [
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('课程要求')] })] }),
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('状态')] })] }),
      new TableCell({ shading: { fill: 'D4A76A', type: ShadingType.CLEAR }, width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [new Paragraph({ children: [bold('说明')] })] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('Electron 桌面应用')] }),
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('✅ 完成')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('Electron 33 + Vite 5')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('AI 不可替代')] }),
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('✅ 完成')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('拿掉 AI, 洞察卡/预算建议变空白')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('Git 三轮迭代')] }),
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('✅ 完成')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('v0.3.0 / v0.4.0 / v1.0.0')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('安装包')] }),
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('✅ 完成')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('NSIS .exe 安装包')] })
    ]}),
    new TableRow({ cantSplit: true, children: [
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('说明文档')] }),
      new TableCell({ width: { size: 2500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('✅ 完成')] }),
      new TableCell({ width: { size: 3500, type: WidthType.DXA }, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children: [p('本 Word 文档 + AI 使用说明')] })
    ]})
  ]
})
children.push(goalTable)

// ============ 10. 总结 ============
children.push(h1('十、总结'))
children.push(p('轻松账 v1.0.0 完成了从"能用的记账本"到"AI 账单管家"的跨越。核心亮点：'))
children.push(bullet('AI 真正成为不可替代的核心：洞察卡、预算建议、自动分类，拿掉 AI 应用明显不成立'))
children.push(bullet('双层 AI 架构确保离线也能用：规则层永远兜底，Ollama 本地模型免费且数据安全'))
children.push(bullet('完整三轮 Git 迭代记录：v0.3.0 (AI 核心) → v0.4.0 (UX) → v1.0.0 (交付)'))
children.push(bullet('全用户隔离 + 示例数据 seed：新用户首次打开就有完整体验'))
children.push(bullet('Cute UI：轻松熊图标 + ZCOOL KuaiLe 可爱字体'))

// ============ 构建文档 ============
const doc = new Document({
  numbering: {
    config: [
      { reference: 'bullets', levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] },
      { reference: 'numbers', levels: [{ level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 720, hanging: 360 } } } }] }
    ]
  },
  styles: {
    default: {
      document: { run: { font: FONT, size: 22 } }
    }
  },
  sections: [{
    properties: {
      page: {
        size: { width: 11906, height: 16838 }, // A4
        margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 }
      }
    },
    headers: {
      default: new Header({ children: [new Paragraph({
        alignment: AlignmentType.RIGHT,
        children: [new TextRun({ text: '轻松账 LightLedger — 说明文档', font: FONT, size: 18, color: '888888' })]
      })] })
    },
    footers: {
      default: new Footer({ children: [new Paragraph({
        alignment: AlignmentType.CENTER,
        children: [
          new TextRun({ text: '第 ', font: FONT, size: 18, color: '888888' }),
          new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18, color: '888888' }),
          new TextRun({ text: ' 页', font: FONT, size: 18, color: '888888' })
        ]
      })] })
    },
    children
  }]
})

const outPath = path.resolve('docs', '轻松账-说明文档-v1.0.0.docx')
fs.mkdirSync(path.dirname(outPath), { recursive: true })
const buf = await Packer.toBuffer(doc)
fs.writeFileSync(outPath, buf)
console.log(`✅ 文档已生成: ${outPath} (${(buf.length / 1024).toFixed(1)} KB)`)
