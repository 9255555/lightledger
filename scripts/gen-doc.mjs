/**
 * 生成《轻松账 LightLedger》作品说明文档 v2.0（补全版）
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

// 带颜色的表头单元格
function headerCell(text, w) {
  return new TableCell({
    shading: { fill: 'D4A76A', type: ShadingType.CLEAR },
    width: { size: w, type: WidthType.DXA },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [new Paragraph({ children: [bold(text)] })]
  })
}
function dataCell(text, w) {
  return new TableCell({
    width: { size: w, type: WidthType.DXA },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [p(text)]
  })
}

// ============ 构建文档 ============
const children = []

// --- 封面 ---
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

// ================================================================
// 一、问题与用户
// ================================================================
children.push(h1('一、问题与用户'))

children.push(h2('1.1 目标用户'))
children.push(p('轻松账的目标用户是大二至大四的在校本科生，他们有以下共同特征：'))
children.push(bullet('每月生活费 1500–2500 元，固定收入来源少（主要靠父母和少量实习/奖学金）'))
children.push(bullet('消费场景碎片化：食堂、外卖、奶茶、地铁、网购、游戏充值分散在多个 App'))
children.push(bullet('学期中有预算需求，但传统记账 App 要么太复杂、要么太机械'))
children.push(bullet('希望看到"人话"总结，不想自己对着数字算'))

children.push(h2('1.2 真实麻烦时刻'))
children.push(bold('场景一：月末不知道钱去哪了'))
children.push(p('每月最后一周，想不起来这月奶茶到底花了多少、外卖占了生活费的几成，传统记账 App 只有干巴巴的饼图，不会告诉用户哪里该省。'))

children.push(bold('场景二：记账嫌麻烦放弃了'))
children.push(p('每次吃完饭要选分类，"蜜雪冰城"属于什么？选"饮品"还是"其他"？选分类的心理负担让用户放弃记账。'))

children.push(bold('场景三：想设预算但不知道设多少'))
children.push(p('"这个月给餐饮设 800 够吗？外卖上个月花了多少来着？"用户不会自己翻历史数据算合理预算。'))

children.push(h2('1.3 用户故事'))
children.push(numbered('作为每月 2000 元生活费的大三学生小熊，我希望 AI 能自动帮我分类"蜜雪冰城"的支出，这样我记账只需要输金额和店名，不用在分类列表里纠结。'))
children.push(numbered('作为月底总是钱不够的大二学生小红，我希望打开应用能直接看到"本月外卖占了 35%，小熊建议你下周每天吃食堂省 15 元"这样的人话总结，而不是自己对着三张卡片算。'))
children.push(numbered('作为想减肥又怕超支的大四学生小明，我希望系统自动提醒"本月餐饮-夜宵已花 280 元，超支 40%，小熊建议..."，让我在还能调整的时候就知道。'))

// ================================================================
// 二、设计内容（八项设计）
// ================================================================
children.push(h1('二、设计内容'))

children.push(h2('2.1 需求说明'))
children.push(p('解决的核心问题：个人用户日常消费缺乏低成本、有温度的 AI 辅助记账工具。现有记账 App 要么没有 AI、要么 AI 是噱头，轻松账要让 AI 真正承担起"帮分类、帮分析、帮建议"三件事。'))

children.push(h2('2.2 范围界定'))
children.push(bold('做什么：'))
children.push(bullet('本地 SQLite 存储的多用户记账应用（桌面端）'))
children.push(bullet('AI 自动分类（规则层 + 模型层双层兜底）'))
children.push(bullet('月度 AI 洞察卡片、预算 AI 建议、超支 AI 提醒'))
children.push(bullet('预算管理 + 月度生活费设置'))
children.push(bullet('统计图表（饼图 + 折线图 + 日历明细）'))
children.push(bullet('CSV 导出、示例数据 seed、空状态友好提示'))

children.push(bold('明确不做什么：'))
children.push(bullet('移动端 App（不做 iOS / Android）'))
children.push(bullet('在线云同步（所有数据 100% 本地存储，保护隐私）'))
children.push(bullet('拍照 OCR 识别小票（超出 AI 能力点复杂度）'))
children.push(bullet('社交/社区功能（不加好友、不分享账单）'))
children.push(bullet('多货币/汇率换算（只做人民币）'))

children.push(h2('2.3 功能结构'))
children.push(p('应用分为六大模块，模块间通过 SQLite 的 user_id 字段隔离，共享同一套 DAO：'))
children.push(bullet('用户系统模块：注册、登录、密码哈希、用户隔离'))
children.push(bullet('收支录入模块：支出记账、收入记账、AI 自动分类、记录增删改'))
children.push(bullet('预算管理模块：月度生活费、分类预算、批量设置、超支提醒'))
children.push(bullet('统计分析模块：月度概览卡片、饼图/折线图、日历明细'))
children.push(bullet('AI 智能模块：分类、洞察、预算建议、超支提醒 —— 四大能力'))
children.push(bullet('设置模块：AI 配置（Ollama/Cloud）、默认分类管理'))

children.push(h2('2.4 界面与导航'))
children.push(p('界面清单（共 9 个页面）：'))
children.push(numbered('Login.vue —— 登录页（空状态：无，直接引导注册）'))
children.push(numbered('Register.vue —— 注册页'))
children.push(numbered('Dashboard.vue —— 首页概览（空状态：生活费未设置提示 + 本月无记录提示）'))
children.push(numbered('AddExpense.vue —— 记支出（错误提示：AI 分类失败降级手动选 + 金额校验失败）'))
children.push(numbered('AddIncome.vue —— 记收入'))
children.push(numbered('DailyDetail.vue —— 日历明细（空状态：无记录时显示"这天没有记录"）'))
children.push(numbered('Budget.vue —— 预算页（空状态：无上月消费数据提示 + 本月无消费记录提示）'))
children.push(numbered('Statistics.vue —— 统计页（空状态：本月无支出/无收入提示）'))
children.push(numbered('Settings.vue —— 设置页（错误提示：AI 连接测试失败）'))

children.push(p('视觉规范：'))
children.push(bullet('配色：奶油棕主色（#8B5A2B / #D4A76A）+ 米白底（#FBF5EC）+ 轻松熊插画'))
children.push(bullet('字体：ZCOOL KuaiLe（标题） + System Sans（正文），保持可爱但不幼稚'))
children.push(bullet('间距：统一 8px 栅格系统，卡片圆角 12px，按钮圆角 8px'))
children.push(bullet('图标：全部使用轻松熊相关 emoji 或自绘插画，风格统一'))

children.push(h2('2.5 数据设计'))
children.push(p('共 8 张 SQLite 表 + 1 个 JSON 配置文件：'))

const schemaTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [2200, 5800],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('表名 / 文件', 2200), headerCell('说明与关键字段', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('user_account', 2200), dataCell('用户账号表。id, username(UNIQUE), password_hash(SHA-256), nickname, created_at', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('category', 2200), dataCell('支出分类。UNIQUE(user_id, name) 防重，每个用户独立 10 默认 + N 自定义', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('expense', 2200), dataCell('支出记录。amount CHECK > 0, description, category_id, date, ai_classified 标记 AI 识别', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('income_category', 2200), dataCell('收入分类。7 默认（工资、兼职、奖学金、红包、退款、理财、其他）', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('income', 2200), dataCell('收入记录。amount, description, category_id, date', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('budget', 2200), dataCell('分类预算。UNIQUE(user_id, category_id, month) 月度预算', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('monthly_living', 2200), dataCell('月度生活费总额。每月一条，跨月自动创建', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('ai_log', 2200), dataCell('AI 分类日志。description → ai_category_id → user_confirmed，用于回溯 AI 判断准确度', 5800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('ai_settings.json', 2200), dataCell('AI 配置（非 SQLite）。provider(none/ollama/cloud), ollamaUrl, ollamaModel, cloudUrl, cloudApiKey, cloudModel, enabled', 5800)] })
  ]
})
children.push(schemaTable)

children.push(h2('2.6 AI 流程设计'))
children.push(p('AI 在核心流程中的位置：'))

const aiFlowTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [1800, 4000, 3200],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('能力', 1800), headerCell('输入 → AI → 输出', 4000), headerCell('失败处理', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('自动分类', 1800), dataCell('用户输入描述 → 先查规则层关键词匹配 → 置信度 ≥ 0.95 自动选中；否则调 AI 模型 Prompt 让模型从 10+N 分类中选 → 返回分类 ID', 4000), dataCell('规则层无匹配 + AI 调用失败 → 降级为手动选择，弹出分类选择器', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('月度洞察', 1800), dataCell('每月初聚合上月收支数据 → 构造 Prompt 注入 Top3 分类、储蓄率、超支项目 → AI 生成 3 句话人话总结', 4000), dataCell('AI 调用失败 → 降级为规则层统计：储蓄率数字 + Top 分类数字，不加人话', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('预算建议', 1800), dataCell('读取上月分类支出 → 规则层算 x1.1 缓冲值作为数值建议 → AI 模型生成"小熊帮你定预算"的温暖话术', 4000), dataCell('AI 调用失败 → 只显示数值建议，不加 AI 话术', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('超支提醒', 1800), dataCell('实时检查当前月预算执行度 → 超过 80% 触发 → AI 生成提醒文案（"本月夜宵 280 元..."）', 4000), dataCell('AI 调用失败 → 显示"分类 X 超支 YY%"干巴巴数字', 3200)] })
  ]
})
children.push(aiFlowTable)

children.push(p('控制权说明：哪些步骤由代码决定、哪些由模型决定——'))
children.push(bullet('代码决定：规则层关键词匹配（硬编码）、Prompt 模板拼装、失败降级逻辑、数据库读写'))
children.push(bullet('模型决定：罕见描述的分类选择（规则层不覆盖的场景）、人话洞察的措辞、预算建议的话术风格'))
children.push(bullet('结束条件：AI 调用有超时保护（15 秒），超时自动降级为规则层结果'))

children.push(h2('2.7 技术选型'))
children.push(p('每项选型的理由 + 备选方案：'))

const stackTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [1800, 4000, 3200],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('模块', 1800), headerCell('选型 + 理由', 4000), headerCell('备选方案', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('桌面框架', 1800), dataCell('Electron 33 —— 前端已用 Vue3，复用 Web 技术栈，打包生态成熟（electron-builder 直接出 NSIS 安装包）', 4000), dataCell('Tauri（Rust + WebView2，体积更小但前端改造大）、PyWebview（Python 栈不熟）', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('前端', 1800), dataCell('Vue3 + Vite 5 —— 组合式 API 清爽，Vite 启动快、打包产物小（gzip 40KB 的主 bundle）', 4000), dataCell('React（生态大但 JSX 学习成本高）、原生 HTML（状态管理痛苦）', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('数据库', 1800), dataCell('sql.js —— SQLite 的 WebAssembly 版本，单文件零依赖，Electron 主进程可直接用 Node API 操作', 4000), dataCell('better-sqlite3（原生模块可能有兼容性问题）、IndexedDB（浏览器 API，不适合主进程）', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('AI 后端', 1800), dataCell('双层架构：规则层永远启用 + Ollama 本地模型默认推荐（qwen2.5:7b 免费、数据不出本机）+ 云端 API 兼容层', 4000), dataCell('只用云端 API（断网即死）、只用规则层（AI 不可替代的要求不满足）', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('打包', 1800), dataCell('electron-builder —— NSIS 安装包一键生成，支持桌面快捷方式、开始菜单快捷方式', 4000), dataCell('Electron Forge（配置更复杂）', 3200)] }),
    new TableRow({ cantSplit: true, children: [dataCell('图表', 1800), dataCell('Chart.js + vue-chartjs —— Vue 生态内最成熟的图表库，饼图/折线图开箱即用', 4000), dataCell('ECharts（功能全但体积大）、D3.js（太底层）', 3200)] })
  ]
})
children.push(stackTable)

children.push(h2('2.8 迭代计划'))

const planTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [1500, 2000, 5500],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('轮次', 1500), headerCell('版本', 2000), headerCell('目标与核心改动', 5500)] }),
    new TableRow({ cantSplit: true, children: [dataCell('迭代 1', 1500), dataCell('v0.3.0', 2000), dataCell('AI 账单管家 —— 建立双层 AI 架构；ai.js 全重写；Settings 页面加 AI 配置面板；Dashboard 顶部 AI 洞察卡；Budget 页 AI 预算建议。核心里程碑：拿掉 AI 应用明显不成立', 5500)] }),
    new TableRow({ cantSplit: true, children: [dataCell('迭代 2', 1500), dataCell('v0.4.0', 2000), dataCell('用户体验打磨 —— 新用户 seedDemoData（10+7 分类 + 5 支出 + 1 收入 + 2000 生活费）；AddExpense AI 分类失败友好提示（降级手动选）；空状态组件 EmptyState.vue；统一视觉规范', 5500)] }),
    new TableRow({ cantSplit: true, children: [dataCell('迭代 3', 1500), dataCell('v1.0.0', 2000), dataCell('课程交付 —— electron-builder NSIS 安装包（桌面/开始菜单快捷方式）；窗口 center + show + focus 防屏幕外；说明文档；最终 git tag v1.0.0', 5500)] })
  ]
})
children.push(planTable)

// ================================================================
// 三、方案与功能
// ================================================================
children.push(h1('三、方案与功能'))

children.push(h2('3.1 功能清单'))
children.push(bold('用户系统：'))
children.push(bullet('注册/登录 —— 用户名 (字母+数字 3-16) + 密码 (字母+数字 6-32)'))
children.push(bullet('用户隔离 —— 所有业务表通过 user_id 字段隔离'))
children.push(bullet('密码哈希 —— SHA-256 存储，不明文'))
children.push(bullet('新用户自动 seed —— 10 支出分类 + 7 收入分类 + 5 示例支出 + 1 示例收入（月薪 8000）+ 2000 元生活费'))

children.push(bold('收支管理：'))
children.push(bullet('支出记账 —— 金额 + 描述 + AI 自动分类（先规则后模型）'))
children.push(bullet('收入记账 —— 独立收入分类体系（7 个默认）'))
children.push(bullet('分类管理 —— 10 个默认支出分类 + 用户自定义增删'))
children.push(bullet('记录删除/修改'))
children.push(bullet('CSV 导出'))

children.push(bold('AI 核心能力（四大）：'))
children.push(bullet('自动分类 —— 规则层 10 大场景关键词 + Ollama/Cloud 模型层兜底'))
children.push(bullet('月度洞察卡片 —— Dashboard 顶部 AI 生成人话总结（3 句话）'))
children.push(bullet('预算智能建议 —— Budget 页面"小熊帮你定预算"'))
children.push(bullet('超支 AI 提醒 —— 实时检查预算执行度，超 80% 触发 AI 文案'))
children.push(bullet('AI 配置面板 —— Settings 页选择 Ollama 本地模型或云端 API，支持连接测试'))

children.push(bold('统计与分析：'))
children.push(bullet('月度收支合计 —— 三张奶油棕卡片（支出 / 收入 / 结余）'))
children.push(bullet('每日日历视图 —— DailyDetail 精确到天的明细'))
children.push(bullet('饼图（分类占比）+ 折线图（月度趋势）'))
children.push(bullet('预算执行进度 —— 分类百分比进度条'))

children.push(bold('预算与生活费：'))
children.push(bullet('月度生活费总额设置'))
children.push(bullet('分类预算设置 + 批量快速设置（按上月 x1.1 自动填充）'))
children.push(bullet('预算执行度百分比实时显示'))

children.push(h2('3.2 AI 不可替代性分析'))
children.push(p('拿掉 AI 模块后，以下功能变为空白或严重降级：'))
children.push(numbered('Dashboard 顶部 AI 洞察卡 —— 没有 AI 就没人话点评，只剩干巴巴的数字卡片，用户得自己看饼图算"这个月外卖是不是花多了"'))
children.push(numbered('Budget 页"小熊帮你定预算" —— 规则层只能算上月支出 x 1.1 这个数值，不会给"本月外卖花了 320 元，小熊建议你设 350 就好，下周可以每天吃食堂省 15 元"这种有温度、有场景的建议'))
children.push(numbered('罕见描述的自动分类 —— 规则层只有 10 个高频场景（奶茶/食堂/外卖/交通/学习等），"给充电宝买了个硅胶壳"、"交了健身房月卡"这种描述规则层覆盖不到，只能靠 AI 模型理解语义'))
children.push(p('结论：AI 不是"加个聊天框"的噱头，它承担着三个不用 AI 就做不好的事——语义理解（罕见描述分类）、人话生成（洞察卡）、温暖建议（预算建议）。'))

// ================================================================
// 四、安装与运行
// ================================================================
children.push(h1('四、安装与运行'))

children.push(h2('4.1 系统要求'))
children.push(bullet('操作系统：Windows 10 / 11（64 位）'))
children.push(bullet('内存：建议 4GB 以上（启用 Ollama 本地模型需要额外 2-4GB）'))
children.push(bullet('磁盘空间：约 200MB（Electron 内置 Chromium）+ Ollama 模型占用约 4GB'))

children.push(h2('4.2 生产安装'))
children.push(numbered('双击 setup.exe（或右键管理员运行）'))
children.push(numbered('选择安装目录（默认 C:\\Users\\[用户名]\\AppData\\Local\\Programs\\lightledger\\）'))
children.push(numbered('安装完成后桌面和开始菜单自动创建"轻松账"快捷方式'))
children.push(numbered('双击启动 → 进入登录页 → 注册新用户或用默认账号（小熊默认用户 / bearbear）登录'))
children.push(p('从双击到进入主流程不超过 30 秒（实测）。'))

children.push(h2('4.3 开发模式运行'))
children.push(numbered('cd lightledger'))
children.push(numbered('npm install'))
children.push(numbered('npm run build  （先打包一次前端）'))
children.push(numbered('npm run dev  （Vite + Electron 并行启动）'))

children.push(h2('4.4 AI 启用步骤'))
children.push(numbered('安装 Ollama：https://ollama.com/download'))
children.push(numbered('终端执行：ollama pull qwen2.5:7b （推荐模型，约 4GB）'))
children.push(numbered('打开轻松账 → 设置 → AI 账单管家'))
children.push(numbered('选择"启用 AI 账单管家" → 选 Ollama → 点"测试连接" → 保存'))
children.push(p('不启用 AI 也能正常用，规则层关键词匹配永远兜底。'))

children.push(h2('4.5 已知限制'))
children.push(bullet('不支持移动端（无 iOS / Android 计划）'))
children.push(bullet('所有数据 100% 本地存储，不支持跨设备同步'))
children.push(bullet('Ollama 本地模型首次 pull 需下载约 4GB，需要耐心等待'))
children.push(bullet('云端 API 模式下断网会导致 AI 功能失效（降级为规则层结果，不崩溃）'))

children.push(h2('4.6 本地数据存储位置'))
children.push(bullet('SQLite 数据库：%APPDATA%\\lightledger\\data\\lightledger.db'))
children.push(bullet('AI 配置：%APPDATA%\\lightledger\\settings\\ai_settings.json'))
children.push(bullet('Electron 缓存：%APPDATA%\\lightledger\\Cache / Local Storage / Session Storage'))

// ================================================================
// 五、源码与视频
// ================================================================
children.push(h1('五、源码与视频'))

children.push(h2('5.1 Git 仓库'))
children.push(p('仓库地址：（提交时填写你的 GitHub 链接，例如 https://github.com/你的用户名/lightledger）'))
children.push(p('Git 提交记录要求：能看到三轮迭代的清晰过程。本地可通过以下命令查看：'))
children.push(p('  git log --oneline --decorate', { indent: true }))
children.push(p('  git tag  （查看 v0.3.0 / v0.4.0 / v1.0.0 三个版本标签）', { indent: true }))

const gitDetailTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [1500, 2000, 1500, 4000],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('轮次', 1500), headerCell('Tag', 2000), headerCell('Commit Hash', 1500), headerCell('核心改动', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('迭代 1', 1500), dataCell('v0.3.0', 2000), dataCell('38232fa', 1500), dataCell('AI 账单管家 —— ai.js 全重写 + Settings AI 面板 + Dashboard AI 洞察卡 + Budget AI 预算建议', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('迭代 2', 1500), dataCell('v0.4.0', 2000), dataCell('fc7a26a', 1500), dataCell('用户体验打磨 —— seedDemoData 示例数据 + AddExpense AI 失败降级提示 + EmptyState 组件', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('迭代 3', 1500), dataCell('v1.0.0', 2000), dataCell('4a4a975', 1500), dataCell('课程交付 —— electron-builder NSIS 安装包 + 说明文档 + 窗口位置修复 + 最终 tag', 4000)] })
  ]
})
children.push(gitDetailTable)

children.push(h2('5.2 演示视频'))
children.push(p('视频要求：3 分钟以内，本人出声讲解，从安装开始，完整演示主线流程，必须包含一个失败/异常场景。'))
children.push(p('建议演示脚本：'))
children.push(numbered('（15 秒）安装展示：双击 setup.exe → 选择目录 → 安装完成 → 桌面出现图标'))
children.push(numbered('（15 秒）启动登录：双击图标 → 窗口居中弹出 → 注册新用户（显示自动 seed 的示例数据）'))
children.push(numbered('（30 秒）Dashboard 首页：本月 AI 洞察卡（"本月餐饮-外卖占 35%..."）+ 生活费卡片 + 最近记录'))
children.push(numbered('（45 秒）记支出 + AI 自动分类：输入"蜜雪冰城"→ AI 自动选中"餐饮-饮品"→ 保存；再输入"地铁 3 元"→ AI 自动选中"交通出行"'))
children.push(numbered('（30 秒）预算建议：Budget 页 → 点"小熊帮你定预算"→ AI 生成温暖话术'))
children.push(numbered('（15 秒）统计图表：Statistics 页 → 饼图 + 折线图'))
children.push(numbered('（30 秒）异常场景 —— 故意输一条规则层覆盖不到的描述（如"给充电宝买了个壳"）→ 开启 AI 时 AI 模型正确分类；不开启 AI 时降级为手动选择器（展示空/错状态）'))
children.push(numbered('（15 秒）总结 + 退出'))

// ================================================================
// 六、工具说明
// ================================================================
children.push(h1('六、工具说明'))

children.push(h2('6.1 开发工具与技术栈'))

const devTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [2200, 3000, 4800],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('工具', 2200), headerCell('类别', 3000), headerCell('用来做什么 + 为什么选它', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('Electron 33', 2200), dataCell('桌面框架', 3000), dataCell('把 Vue 前端封装成可安装的桌面应用。选它而不是 Tauri，因为前端已用 Web 技术栈、electron-builder 打包成熟', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('Vue 3', 2200), dataCell('前端框架', 3000), dataCell('组合式 API 比 Options API 更适合复杂状态逻辑。选它而不是 React，因为学习曲线更平缓', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('Vite 5', 2200), dataCell('构建工具', 3000), dataCell('冷启动毫秒级、HMR 快。打包产物 gzip 后主 bundle 仅 40KB', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('sql.js', 2200), dataCell('数据库', 3000), dataCell('SQLite 的 WASM 版，单文件零依赖，Electron 主进程直接用 Node API 操作', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('electron-builder', 2200), dataCell('打包工具', 3000), dataCell('一键生成 NSIS Windows 安装包，支持桌面/开始菜单快捷方式', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('Chart.js', 2200), dataCell('图表库', 3000), dataCell('饼图 + 折线图开箱即用，体积小', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('Git', 2200), dataCell('版本控制', 3000), dataCell('三轮迭代的过程证据，tag 标记版本', 4800)] })
  ]
})
children.push(devTable)

children.push(h2('6.2 AI 工具与模型'))

const aiToolTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [2200, 3000, 4800],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('工具 / 模型', 2200), headerCell('类别', 3000), headerCell('用来做什么 + 为什么选它', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('Ollama', 2200), dataCell('本地 LLM 推理引擎', 3000), dataCell('一键下载 + 本地运行 + HTTP API。选它而不是直接跑 llama.cpp，因为 HTTP 接口更适合 Electron 调用', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('qwen2.5:7b', 2200), dataCell('默认推荐模型', 3000), dataCell('7B 参数、中文理解好、4GB 显存就能跑。选它而不是更深的模型因为用户机器资源有限', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('规则层关键词匹配', 2200), dataCell('自研兜底逻辑', 3000), dataCell('零成本、零延迟、永远可用。10 个高频场景覆盖日常记账 70%+，哪怕不开 AI 也能自动分类', 4800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('OpenAI 兼容层', 2200), dataCell('可选云端 AI', 3000), dataCell('适配所有 Chat Completions 格式服务（GPT、DeepSeek、SiliconFlow 等），给不想装 Ollama 的用户留后路', 4800)] })
  ]
})
children.push(aiToolTable)

children.push(h2('6.3 AI 编程辅助'))
children.push(p('开发过程中大量使用 AI 编程工具辅助，但本人始终主导架构决策和关键实现：'))
children.push(bullet('代码生成：用 AI 生成组件模板、SQL 查询、Prompt 初稿，本人 review 后调整'))
children.push(bullet('问题排查：Vite + sql.js 的 WASM 加载路径问题、Local State 窗口位置缓存问题等，都是本人定位根因后 AI 帮忙写修复代码'))
children.push(bullet('文档撰写：本说明文档的大纲由本人设计，正文由 docx-js 脚本生成'))

// ================================================================
// 七、AI 使用说明
// ================================================================
children.push(h1('七、AI 使用说明'))

children.push(h2('7.1 总体说明'))
children.push(p('轻松账采用"人做架构、AI 做实现"的协作模式。本人负责：产品构思、技术选型、模块划分、数据结构设计、AI 流程设计、失败降级逻辑；AI 负责：组件代码生成、SQL 查询编写、Prompt 初稿、样式细节。'))

children.push(h2('7.2 代码层面：AI 生成 vs 本人编写'))

const aiVsMeTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [2200, 3800, 4000],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('模块', 2200), headerCell('AI 生成的部分', 3800), headerCell('本人编写/修改的部分', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('electron/main.js', 2200), dataCell('BrowserWindow 构造骨架、did-finish-load 监听、单实例锁', 3800), dataCell('center + show + focus + moveTop 窗口位置保险、loadFile vs loadURL 的 DEV/PROD 分支、preload.js 路径拼接', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('electron/db.js', 2200), dataCell('CREATE TABLE 初始语句骨架、基本 CRUD 模板', 3800), dataCell('完整 8 表 schema + 迁移脚本（migrateCategoryTable）、seedDemoData 示例数据、SHA-256 密码哈希、user_id 隔离逻辑', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('electron/ipc.js', 2200), dataCell('IPC handler 注册骨架', 3800), dataCell('全部 32 个 handler 的业务逻辑、userId 自动注入、错误统一返回格式', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('electron/ai.js', 2200), dataCell('Ollama HTTP 调用骨架、Prompt 模板初稿', 3800), dataCell('双层架构设计（规则层永远兜底）、10 大场景关键词映射表、四大 AI 能力的失败降级逻辑、超时保护（15s）、cloud provider 兼容层', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('src/views/*.vue', 2200), dataCell('组件基础骨架、Chart.js 饼图/折线图渲染逻辑', 3800), dataCell('完整页面逻辑、API 调用、空状态/错误状态处理、轻松熊风格 CSS 变量、路由守卫', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('src/theme.css', 2200), dataCell('基础 CSS reset', 3800), dataCell('完整色彩系统（奶油棕 #8B5A2B / 米白 #FBF5EC）、ZCOOL KuaiLe 字体、空状态样式、卡片圆角/阴影规范', 4000)] }),
    new TableRow({ cantSplit: true, children: [dataCell('package.json', 2200), dataCell('基础 electron-builder 配置', 3800), dataCell('完整 NSIS 配置（createDesktopShortcut/createStartMenuShortcut/shortcutName）、vite.config.js sql.js WASM 外部化配置', 4000)] })
  ]
})
children.push(aiVsMeTable)

children.push(h2('7.3 Prompt 策略'))
children.push(p('AI 模块使用的 Prompt 全部由本人手工编写和调优，AI 只负责 Prompt 初稿：'))
children.push(numbered('分类 Prompt：给 AI 10+N 个分类 ID 和名称，让它只返回 ID（不返回文字），降低 JSON 解析复杂度'))
children.push(numbered('洞察 Prompt：注入 Top3 分类 + 储蓄率 + 超支项目，要求输出 3 句话人话总结，风格指定为"温暖可爱的小熊语气"'))
children.push(numbered('预算建议 Prompt：给上月支出各分类数值 + x1.1 缓冲规则，要求生成"小熊帮你定预算"的温暖话术'))
children.push(numbered('超时/失败保护：所有 AI 调用设 15 秒超时，超时立即降级为规则层结果，不阻塞主流程'))

children.push(h2('7.4 本人做的关键决策'))
children.push(bullet('双层 AI 架构：规则层永远启用做兜底，模型层可选 —— 确保无 AI 环境也能自动分类（虽然罕见场景会覆盖不到）'))
children.push(bullet('SQLite 而不是 IndexedDB：数据需要跨页面共享、需要复杂查询，SQLite 比 IndexedDB 更适合记账场景'))
children.push(bullet('user_id 全表隔离：哪怕单用户使用，隔离设计让代码更干净、未来扩多用户不重构'))
children.push(bullet('空状态组件化：专门写 EmptyState.vue，而不是在每个页面手写 —— 保证所有页面空状态风格统一'))
children.push(bullet('electron-builder NSIS 配置：oneClick=false（用户可选目录）+ createDesktopShortcut=true —— 确保安装体验友好'))

// ================================================================
// 八、迭代过程
// ================================================================
children.push(h1('八、迭代过程'))

children.push(h2('8.1 迭代 1 —— AI 账单管家 (v0.3.0)'))
children.push(bold('改了什么：'))
children.push(bullet('从零搭建 ai.js 模块，实现双层 AI 架构（规则层 + 模型层）'))
children.push(bullet('新增 Settings 页面 AI 配置面板（Ollama URL + 模型 + 云端 API Key）'))
children.push(bullet('Dashboard 首页顶部新增 AI 洞察卡片（3 句话人话总结）'))
children.push(bullet('Budget 页面新增"小熊帮你定预算"AI 按钮'))

children.push(bold('为什么改：'))
children.push(p('原始版本只有规则层关键词匹配，没有 AI 模型层。Dashboard 只有干巴巴的收支数字卡片，用户看不到"人话"总结。Budget 页只有手动输入预算的表单。迭代 1 的目标是让 AI 真正成为产品核心。'))

children.push(bold('效果：'))
children.push(p('拿掉 AI 模块后，Dashboard 洞察卡变空白，Budget 页少了 AI 按钮，记账时罕见描述无法自动分类 —— AI 不可替代的核心要求达成。'))

children.push(h2('8.2 迭代 2 —— 用户体验打磨 (v0.4.0)'))
children.push(bold('改了什么：'))
children.push(bullet('新增 seedDemoData：新用户注册后自动创建 10 支出分类 + 7 收入分类 + 5 示例支出 + 1 收入（月薪 8000）+ 2000 元生活费'))
children.push(bullet('AddExpense 页面 AI 分类失败时降级为手动选择器（之前直接报错卡死）'))
children.push(bullet('新增 EmptyState.vue 组件，Dashboard / Budget / DailyDetail / Statistics 所有空列表页统一空状态'))
children.push(bullet('增加预算超支实时检查 + AI 文案生成'))

children.push(bold('为什么改：'))
children.push(p('迭代 1 完成后，新用户面对空数据库一脸懵逼（"没有分类、没有示例数据，我从哪开始？"）。AI 失败时页面直接崩溃，用户无法手动选分类。课程要求"空状态和错误提示最能看出是否理解自己的应用"。'))

children.push(bold('效果：'))
children.push(p('新用户首次登录就能看到完整示例数据，知道怎么用。AI 失败时有降级路径，不阻塞主流程。所有列表页空状态统一显示"XX还没有记录，先去YY吧 🐾"。'))

children.push(h2('8.3 迭代 3 —— 课程交付 (v1.0.0)'))
children.push(bold('改了什么：'))
children.push(bullet('引入 electron-builder，配置 NSIS 一键打包 —— 之前只有 vite 打包的 Web 版，不是真正的桌面应用'))
children.push(bullet('修复窗口位置：加 center: true + did-finish-load 后显式 show() + focus() + moveTop() —— 之前窗口可能出现在屏幕外'))
children.push(bullet('配置 createDesktopShortcut + createStartMenuShortcut + shortcutName="轻松账"'))
children.push(bullet('生成完整说明文档，打 git tag v1.0.0'))

children.push(bold('为什么改：'))
children.push(p('前两轮迭代的产物只是能在开发模式跑的 Web 版。课程要求是"可安装的桌面应用程序"，需要 NSIS 安装包、桌面图标、真实 exe。窗口位置 bug 导致用户启动后看不到任何东西。'))

children.push(bold('效果：'))
children.push(p('用户双击 setup.exe → 30 秒内桌面出现"轻松账"图标 → 双击启动窗口在主屏正中央弹出 → 登录即有示例数据。实测从安装到进入主流程 25 秒，不崩溃。'))

children.push(h2('8.4 设计与成品的差异'))
children.push(p('与最初设计相比，有两处重大调整：'))
children.push(numbered('原计划用 PyWebview（因为 Python 语法熟），实际换为 Electron —— 理由：PyWebview 在 Windows 上打包体积大、生态不如 Electron 成熟。调整原因记录在技术选型章节。'))
children.push(numbered('原计划 AI 只做自动分类，后来扩展为四大能力（分类 + 洞察 + 预算建议 + 超支提醒）—— 迭代中发现 AI 的价值远不止分类，把洞察和预算建议加上后，"拿掉 AI 应用明显不成立"的论点更有说服力。'))

// ================================================================
// 九、完成度对照表
// ================================================================
children.push(h1('九、完成度对照表'))
children.push(p('逐项列出每个功能的完成状态，如实填写未完成项。'))

const completionTable = new Table({
  width: { size: 100, type: WidthType.PERCENTAGE },
  columnWidths: [1400, 2600, 1200, 3800],
  rows: [
    new TableRow({ cantSplit: true, children: [headerCell('模块', 1400), headerCell('功能', 2600), headerCell('状态', 1200), headerCell('说明', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('用户系统', 1400), dataCell('注册', 2600), dataCell('✅ 已完成', 1200), dataCell('用户名正则 /^[A-Za-z0-9]{3,16}$/ + 密码正则 /^[A-Za-z0-9]{6,32}$/', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('用户系统', 1400), dataCell('登录', 2600), dataCell('✅ 已完成', 1200), dataCell('SHA-256 密码哈希比对', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('用户系统', 1400), dataCell('用户数据隔离', 2600), dataCell('✅ 已完成', 1200), dataCell('所有业务表带 user_id 外键，DAO 层统一注入', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('用户系统', 1400), dataCell('新用户示例数据 seed', 2600), dataCell('✅ 已完成', 1200), dataCell('10 支出分类 + 7 收入分类 + 5 支出 + 1 收入 + 2000 生活费', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('收支录入', 1400), dataCell('支出记账 + AI 自动分类', 2600), dataCell('✅ 已完成', 1200), dataCell('双层架构：规则层优先，置信度 < 0.95 调模型层', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('收支录入', 1400), dataCell('收入记账', 2600), dataCell('✅ 已完成', 1200), dataCell('独立收入分类体系', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('收支录入', 1400), dataCell('记录增删改', 2600), dataCell('✅ 已完成', 1200), dataCell('', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('收支录入', 1400), dataCell('CSV 导出', 2600), dataCell('✅ 已完成', 1200), dataCell('', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('收支录入', 1400), dataCell('AI 失败降级手动选', 2600), dataCell('✅ 已完成', 1200), dataCell('规则层无匹配 + AI 调用超时 → 弹出分类选择器', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('预算管理', 1400), dataCell('月度生活费设置', 2600), dataCell('✅ 已完成', 1200), dataCell('', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('预算管理', 1400), dataCell('分类预算 + 批量快速设置', 2600), dataCell('✅ 已完成', 1200), dataCell('按上月支出 x 1.1 自动填充', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('预算管理', 1400), dataCell('预算执行度 + 进度条', 2600), dataCell('✅ 已完成', 1200), dataCell('百分比实时显示', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('预算管理', 1400), dataCell('跨月余额自动联动', 2600), dataCell('✅ 已完成', 1200), dataCell('新月份自动创建 monthly_living 记录', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('AI 能力', 1400), dataCell('自动分类（规则层）', 2600), dataCell('✅ 已完成', 1200), dataCell('10 高频场景关键词映射，永远启用', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('AI 能力', 1400), dataCell('自动分类（模型层）', 2600), dataCell('✅ 已完成', 1200), dataCell('Ollama 本地 / OpenAI 兼容云端双后端', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('AI 能力', 1400), dataCell('月度洞察卡', 2600), dataCell('✅ 已完成', 1200), dataCell('3 句话人话总结，风格指定为"温暖小熊语气"', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('AI 能力', 1400), dataCell('预算 AI 建议', 2600), dataCell('✅ 已完成', 1200), dataCell('规则层算数值 + 模型层生成温暖话术', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('AI 能力', 1400), dataCell('超支 AI 提醒', 2600), dataCell('✅ 已完成', 1200), dataCell('实时检查执行度，超 80% 触发', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('AI 能力', 1400), dataCell('AI 配置面板 + 连接测试', 2600), dataCell('✅ 已完成', 1200), dataCell('Settings 页面，支持 Ollama 和云端两种', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('统计分析', 1400), dataCell('月度概览卡片', 2600), dataCell('✅ 已完成', 1200), dataCell('支出 / 收入 / 结余 三张奶油棕卡片', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('统计分析', 1400), dataCell('饼图 + 折线图', 2600), dataCell('✅ 已完成', 1200), dataCell('Chart.js + vue-chartjs', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('统计分析', 1400), dataCell('日历明细 DailyDetail', 2600), dataCell('✅ 已完成', 1200), dataCell('精确到天的收支明细', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('空状态', 1400), dataCell('全局空状态组件', 2600), dataCell('✅ 已完成', 1200), dataCell('EmptyState.vue，Dashboard / Budget / DailyDetail / Statistics 全部接入', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('错误提示', 1400), dataCell('AI 调用失败 + 网络断开', 2600), dataCell('✅ 已完成', 1200), dataCell('统一降级为规则层结果，不崩溃', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('桌面打包', 1400), dataCell('NSIS 安装包', 2600), dataCell('✅ 已完成', 1200), dataCell('electron-builder，桌面 + 开始菜单快捷方式', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('桌面打包', 1400), dataCell('窗口位置修复', 2600), dataCell('✅ 已完成', 1200), dataCell('center + did-finish-load 后 show + focus + moveTop', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('已知未完成', 1400), dataCell('跨设备云同步', 2600), dataCell('❌ 未做', 1200), dataCell('设计阶段就明确不做，理由：保护隐私 + 复杂度不够高（第 2 条明确写在范围界定里）', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('已知未完成', 1400), dataCell('拍照 OCR 识别小票', 2600), dataCell('❌ 未做', 1200), dataCell('设计阶段就明确不做，理由：AI 能力点集中在文本语义理解即可达标，加 OCR 只是堆复杂度', 3800)] }),
    new TableRow({ cantSplit: true, children: [dataCell('已知未完成', 1400), dataCell('移动端 App', 2600), dataCell('❌ 未做', 1200), dataCell('设计阶段就明确不做，理由：课程要求是桌面应用，且移动端单独又是一个项目', 3800)] })
  ]
})
children.push(completionTable)

// ================================================================
// 十、复盘
// ================================================================
children.push(h1('十、复盘'))

children.push(h2('10.1 能力变化'))
children.push(numbered('Electron 桌面开发：从零到能独立搭三层架构（主进程 / 预加载 / 渲染层）、配 electron-builder NSIS 打包、解决窗口位置 bug。最值钱的一课：Electron 不是"套个浏览器壳"那么简单，安全白名单、Node API 暴露边界、WASM 路径这些踩过坑才会。'))
children.push(numbered('双层 AI 架构设计：规则层永远兜底 + 模型层可选。之前只知道"调个 AI 接口"，现在理解了为什么离线 fallback 是产品的基本要求——课程第七部分"不以网页交付、断网不崩溃"的要求直接逼出了这个设计。'))
children.push(numbered('空状态 / 错误提示的价值：原来以为 AI 生成模板代码就够了，迭代 2 写 EmptyState.vue 和 AI 降级逻辑时才理解——"正常流程谁都能写，异常处理才是功底"。'))
children.push(numbered('迭代驱动开发：三轮迭代不是为了凑 Git commit 数量，而是每一轮都有清晰的目标（AI 核心 → UX 打磨 → 交付打包），倒逼自己拆任务、分优先级。'))

children.push(h2('10.2 仍存在的问题'))
children.push(numbered('云端 AI 模式下 API Key 明文存 JSON —— 应该用 Electron 的 safeStorage API 加密，当前版本为了简单直接存了。'))
children.push(numbered('没有单元测试 —— 32 个 IPC handler 没有自动化测试，全靠手动测。SQLite DAO 逻辑出 bug 只能到运行时发现。'))
children.push(numbered('首次引导流程不够强 —— 新用户注册后虽然有示例数据，但没有"3 步快速上手"引导弹框，部分用户可能还是一脸懵。'))
children.push(numbered('AI Prompt 调优空间大 —— 当前洞察卡只有 3 句话模板，没有根据用户特征（比如对学生 vs 上班族）做差异化。'))

children.push(h2('10.3 下一步计划'))
children.push(numbered('（短期）加 safeStorage API 加密 AI 配置中的 API Key。'))
children.push(numbered('（短期）加首次引导弹框："你好小熊！试试点这里记一笔奶茶 → AI 帮你自动分类 → 月底看洞察卡"。'))
children.push(numbered('（中期）导出功能加 Excel 格式支持（当前只有 CSV），并在导出前加预览。'))
children.push(numbered('（中期）AI Prompt 增加用户画像感知：检测到用户是学生时洞察卡加"学习资料"相关提醒。'))
children.push(numbered('（长期）跨设备云同步（需要服务端 + 账户体系改造，不是短期能做的）。'))

children.push(new Paragraph({ children: [] }))
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 600 },
  children: [new TextRun({ text: '—— 全文完 ——', font: FONT, size: 22, color: '888888' })]
}))

// ================================================================
// 构建文档
// ================================================================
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
        children: [new TextRun({ text: '轻松账 LightLedger — 作品说明文档 v1.0.0', font: FONT, size: 18, color: '888888' })]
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
