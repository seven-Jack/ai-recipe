// 把一篇 HowToCook Markdown 解析成 ai-recipe 的菜谱结构。
// 这里只放纯函数,文件读写在 scripts/build-data.mjs。

export const CATEGORIES = [
  'vegetable_dish',
  'meat_dish',
  'aquatic',
  'breakfast',
  'staple',
  'soup',
  'dessert',
  'drink',
  'condiment',
  'semi-finished',
]

const BOILERPLATE = /如果您遵循本指南的制作流程而发现有问题或可以改进的流程/
const LIST_ITEM = /^(\s*)([*+-]|\d+[.、)])\s+(.*)$/
const IMAGE_ONLY = /^\s*!\[[^\]]*\]\([^)]*\)\s*$/
const TABLE_SEPARATOR = /^\s*\|?\s*:?-{3,}/
const HEADING = /^#{3,6}\s+(.*)$/

/** 去掉图片、链接地址、HTML 和加粗;保留反引号(HowToCook 用它标记中间产物)。 */
export function cleanInline(text) {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*(?=[（(])|(?<=[）)])\*/g, '')
    // 贴着中文的单个 * 是斜体标记;两侧有空格的 * 是乘号(如 "1g * 份数"),保留
    .replace(/\*(?=[\u4e00-\u9fff（“])|(?<=[\u4e00-\u9fff）”。，])\*/g, '')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/\*\*/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function indentLevel(ws) {
  const n = ws.replace(/\t/g, '    ').length
  if (n === 0) return 0
  return n < 4 ? 1 : 2
}

function stripQuoteAndTable(line) {
  let s = line.replace(/^\s*>\s?/, '')
  if (/^\s*\|/.test(s)) {
    s = s.replace(/^\s*\|/, '').replace(/\|\s*$/, '').replace(/\s*\|\s*/g, ' / ')
  }
  return s
}

function isSkippable(raw) {
  return !raw.trim() || BOILERPLATE.test(raw) || IMAGE_ONLY.test(raw) || TABLE_SEPARATOR.test(raw)
}

/** 按 `#` 标题和 `##` 二级标题切分;代码块整段丢弃(多为 mermaid 流程图)。 */
export function splitSections(markdown) {
  const lines = markdown.replace(/\r\n?/g, '\n').split('\n')
  const result = { title: '', preamble: [], sections: new Map() }
  let current = null
  let inFence = false
  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence
      continue
    }
    if (inFence) continue
    const h1 = /^#\s+(.*)$/.exec(line)
    if (h1 && !result.title) {
      result.title = h1[1].trim()
      continue
    }
    const h2 = /^##\s+(.*?)\s*$/.exec(line)
    if (h2) {
      current = h2[1].trim()
      result.sections.set(current, [])
      continue
    }
    ;(current ? result.sections.get(current) : result.preamble).push(line)
  }
  return result
}

/** 通用展示块:小标题 h、段落 p、列表项 li(带缩进层级)。 */
export function toBlocks(lines) {
  const blocks = []
  for (const raw of lines) {
    if (isSkippable(raw)) continue
    const h = HEADING.exec(raw)
    if (h) {
      const text = cleanInline(h[1])
      if (text) blocks.push({ type: 'h', text })
      continue
    }
    const li = LIST_ITEM.exec(raw)
    if (li) {
      const text = cleanInline(li[3])
      if (text) blocks.push({ type: 'li', text, level: indentLevel(li[1]) })
      continue
    }
    const text = cleanInline(stripQuoteAndTable(raw))
    if (text) blocks.push({ type: 'p', text })
  }
  return blocks
}

// ---------- 原料分类 ----------

const TOOL =
  /锅|刀|砧板|菜板|案板|碗|盘|盆|筷|铲|勺|烤箱|微波炉|电饭煲|蒸笼|蒸架|保鲜膜|保鲜袋|密封袋|裱花袋|锡纸|锡箔|油纸|吸油纸|厨房纸|烘焙纸|牙签|竹签|擦丝|刨丝|削皮|打蛋器|搅拌|料理机|榨汁机|破壁机|豆浆机|面包机|杯$|电子秤|厨房秤|模具|温度计|计时器|手套|密封罐|擀面杖|烤盘|烤网|烤架|滤网|筛|纱布|棉绳|剪刀|夹子|瓶子|杯子|罐子|容器|器具|工具|冰箱|蒸箱|压面机|研磨|捣|漏斗|刷子|压汁|刮刀|分蛋器|垫$|布$|灶台|电磁炉|篦子|笼屉|簸箕|笊篱|碟|盅$|臼|杵$|打火机|秒表|定时器|燃气灶|炉$|炭火|轻食机|电饼铛|调理机|果汁机|过滤袋|吸管|量酒器|瓶$|汤匙|称$|秤$|铝箔|夹$/
const NOT_TOOL = /锅巴|火锅|锅包|二锅头|盆菜|罐头|杯子蛋糕|刀鱼|碗豆/

const SEASONING = [
  /盐$/,
  /糖$/,
  /^糖粉$/,
  /糖浆$/,
  /蜜$/,
  /酱油|生抽|老抽|味极鲜|豉油/,
  /醋$/,
  /料酒|黄酒|米酒|花雕|绍兴酒|白酒|味醂|味啉|清酒/,
  /味精|鸡精|鸡粉|蘑菇精/,
  /蚝油|耗油|鱼露|酱$|豆瓣|腐乳|南乳|豆豉|豆鼓|老干妈|油泼辣子|味素|麻辣鲜|盐巴/,
  /调料|调味|撒料|烧烤料|卤料|炒料|小料|蘸水|蒸肉粉|蒸肉米粉|姜粉|甜椒粉|黑椒|paprika/i,
  /^香菜(叶|碎|末|段)?$/,
  /油$/,
  /淀粉|生粉|小苏打|泡打粉|酵母|吉士粉|塔塔粉|香草精/,
  /胡椒|花椒|藤椒|八角|大料|桂皮|香叶|草果|丁香|陈皮|白芷|山奈|沙姜|甘草|小茴香|茴香籽|孜然|五香粉|十三香|咖喱粉|辣椒粉|辣椒面|辣椒碎|姜黄|肉桂|豆蔻|香茅|月桂|椒盐|香料|香菜粉|蒜粉|洋葱粉|masala/i,
  /^(干辣椒|干红辣椒|辣椒干|干辣椒段|小米辣|小米椒|朝天椒|二荆条|泡椒|剁椒|野山椒|子弹头辣椒|灯笼椒|红葱头)$/,
  /^(小|大|香|青)?葱(花|段|白|丝|末|叶)?$/,
  /^(生|老|嫩|子)?姜(片|丝|末|块|蓉|汁)?$/,
  /^(大|独头)?蒜(头|瓣|末|蓉|泥|子|片)?$/,
  /^(葱姜蒜|葱姜|姜蒜|葱蒜)$/,
  /^(清|开|温|热|冷|凉|冰|纯净|饮用|矿泉)?水$/,
  /^(凉白开|冰块|冰)$/,
  /芝麻$/,
  /^(芥末|山葵)$/,
]
const MAIN_OVERRIDE =
  /黄油|奶油|牛油果|^牛油$|油条|油麦菜|油豆腐|油面筋|油菜|酥油|啤酒|红酒|葡萄酒|洋葱(?!粉)|蒜苗|蒜薹|蒜苔|蒜台|青蒜|韭葱|芝麻菜|冰淇淋|冰激凌|棉花糖|果酱/

/** 原料分三类:main 主料、seasoning 调料(默认家里有)、tool 工具。 */
export function classifyIngredient(name, inToolSection = false) {
  if (inToolSection) return 'tool'
  if (TOOL.test(name) && !NOT_TOOL.test(name)) return 'tool'
  if (MAIN_OVERRIDE.test(name)) return 'main'
  if (SEASONING.some((re) => re.test(name))) return 'seasoning'
  // 葱姜蒜的各种写法:葱姜水、蒜仔、泡姜、大葱葱白……
  if (/[葱姜蒜]/.test(name) && name.length <= 4) return 'seasoning'
  return 'main'
}

const OPTIONAL = /可选|可不放|可以不放|可不用|可以不用|可省略|可无|非必须|不吃辣可/
const UNIT = '(?:ml|mL|ML|L|g|kg|mm|cm|克|千克|毫升|升|厘米|毫米|个|只|袋|包|盒|瓶|罐|根|片|瓣|颗|块|勺|杯|双|把|条|斤|两)'
const NUM = '\\d+(?:\\.\\d+)?(?:\\s*[-~～到至]\\s*\\d+(?:\\.\\d+)?)?'
const LEADING_QTY = new RegExp(`^${NUM}\\s*${UNIT}\\s*`)
const TRAILING_QTY = new RegExp(`\\s*${NUM}\\s*${UNIT}$`)
const CN_QTY = /^(一|两|二|三|四|五|六|七|八|九|十|半)\s*(个|片|段|根|瓣|颗|块|勺|把|只|条|包|袋|盒|瓶|罐)/
const GROUP_LABEL = /^(原料|主料|辅料|配料|调料|调味料|食材|材料|工具|器具|厨具|设备|其他|其它)$/
const TOOL_LABEL = /工具|器具|厨具|设备/
const NOTE_PREFIX = /^(注|备注|提示|说明|原则|建议|tips?|参见|详见)/i
// 逗号后的这类片段是描述,不是新原料:"黑鳕鱼,带皮""耐热容器,用于去皮"
const DESCRIPTOR = /^(带|去|切|选|约|新鲜|最好|推荐|可|或|如|比如|例如|用|需|要|不|也|已|大小|品牌|网孔|直径|整|任意|随意)/

function stripParens(s) {
  return s.replace(/[（(][^）)]*[）)]?/g, '')
}

function stripQuantity(name) {
  return name
    .split('/')
    .map((s) =>
      s
        .trim()
        .replace(LEADING_QTY, '')
        .replace(TRAILING_QTY, '')
        .replace(CN_QTY, '')
        .replace(/(一|两|1|2)\s*(个|双|把|包|块|台|颗|根|只)$/, '')
        .replace(/^若干|若干$/g, '')
        .replace(/^[：:，,、\s]+|[：:，,、\s]+$/g, '')
        .trim(),
    )
    .filter(Boolean)
    .join('/')
}

/** 在括号外按分隔符切分:"盐、搅拌器(筷子、打蛋器)" → ["盐", "搅拌器(筷子、打蛋器)"] */
function splitOutsideParens(text) {
  const parts = []
  let depth = 0
  let buf = ''
  for (const ch of text) {
    if (ch === '（' || ch === '(') depth++
    if (ch === '）' || ch === ')') depth = Math.max(0, depth - 1)
    if (depth === 0 && (ch === '、' || ch === '+' || ch === '＋')) {
      parts.push(buf)
      buf = ''
    } else buf += ch
  }
  parts.push(buf)
  return parts.map((s) => s.trim()).filter(Boolean)
}

/**
 * 解析一行原料文本。
 * "盐、生抽(可选)" → 两个原料,括号、破折号、"前缀:"后的内容作为备注。
 * 返回 { label } 表示分组标题(如"原料:"),{ note } 表示整行只是说明,否则 { items }。
 */
export function splitIngredient(text) {
  let body = text
    .replace(/`/g, '')
    .replace(/(\s*\*)+\s*$/, '')
    .replace(/\s\*\s/g, '、')
    .replace(/^[：:，,、\s]+/, '')
    .trim()
  if (!body) return { items: [] }
  if (/[：:]$/.test(body) || GROUP_LABEL.test(body)) {
    return { label: stripParens(body).replace(/[：:]$/, '').trim() }
  }
  if (NOTE_PREFIX.test(body)) return { note: body }

  let lineOptional = false
  let forceTool = false
  const lineNotes = []
  body = body.replace(/^\[可选\]\s*/, () => {
    lineOptional = true
    return ''
  })
  let m = /^(可选|选配|非必须)\s*[：:]\s*(.+)$/.exec(body)
  if (m) {
    lineOptional = true
    body = m[2]
  }
  body = body.replace(/^(必备|必须|需要)\s*[：:]?\s*/, '')
  m = /^([^：:（(]{1,8})[：:]\s*(.+)$/.exec(body)
  if (m) {
    const prefix = m[1].trim()
    if (GROUP_LABEL.test(prefix)) {
      forceTool = TOOL_LABEL.test(prefix)
      body = m[2]
    } else {
      body = prefix
      lineNotes.push(m[2])
    }
  } else {
    const bare = stripParens(body).trim()
    if (/[。！!？?]$/.test(bare) || bare.length > 30) return { note: body }
  }

  const items = []
  for (const part of splitOutsideParens(body)) {
    const notes = [...lineNotes]
    let rest = part.replace(/[（(]([^）)]*)[）)]?/g, (_, inner) => {
      notes.push(inner.trim())
      return ' '
    })
    m = /^(.+?)\s*(?:——|—| - )\s*(.+)$/.exec(rest)
    if (m) {
      rest = m[1]
      notes.push(m[2])
    }
    const optional = lineOptional || OPTIONAL.test(part)
    const names = []
    rest
      .split(/[，,；;]/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((seg, i) => {
        if (i > 0 && (DESCRIPTOR.test(seg) || seg.length > 10)) notes.push(seg)
        else names.push(seg)
      })
    const note = notes
      .map((n) => n.replace(/^可选[，,、;；]?\s*/, '').trim())
      .filter(Boolean)
      .join(';')
    names
      .map((n) => stripQuantity(n.replace(/[，,]?\s*可选\s*$/, '').replace(/\s+/g, ' ').replace(/\s*\/\s*/g, '/')))
      .filter((name) => name && !GROUP_LABEL.test(name) && !/^[\d.\s]+$/.test(name))
      .forEach((name, i) => {
        const item = { name, optional }
        if (note && i === 0) item.note = note
        if (forceTool) item.forceTool = true
        items.push(item)
      })
  }
  return { items }
}

export function parseIngredients(lines) {
  const items = []
  let inToolSection = false
  let underLabel = false // 上一个顶层项是分组标题,其缩进子项是真正的原料
  const appendNote = (text) => {
    const last = items.at(-1)
    if (last) last.note = last.note ? `${last.note};${text}` : text
  }
  for (const raw of lines) {
    if (!raw.trim()) continue
    const h = HEADING.exec(raw)
    if (h) {
      inToolSection = TOOL_LABEL.test(h[1])
      underLabel = false
      continue
    }
    const li = LIST_ITEM.exec(raw)
    const text = cleanInline(li ? li[3] : stripQuoteAndTable(raw))
    if (!text) continue
    if (!li) {
      // 段落:只认"原料:""工具:"这类分组行,其余说明文字忽略
      const parsed = splitIngredient(text)
      if (parsed.label !== undefined) inToolSection = TOOL_LABEL.test(parsed.label)
      continue
    }
    const nested = indentLevel(li[1]) > 0
    if (nested && !underLabel) {
      appendNote(text)
      continue
    }
    const parsed = splitIngredient(text)
    if (parsed.label !== undefined) {
      inToolSection = TOOL_LABEL.test(parsed.label)
      underLabel = true
      continue
    }
    if (!nested) underLabel = false
    if (parsed.note) {
      appendNote(parsed.note)
      continue
    }
    for (const item of parsed.items) {
      const { forceTool, ...rest } = item
      items.push({ ...rest, kind: classifyIngredient(item.name, inToolSection || forceTool) })
    }
  }
  // 同名去重:保留首次出现,只要有一处必需就视为必需
  const byName = new Map()
  for (const item of items) {
    const prev = byName.get(item.name)
    if (!prev) byName.set(item.name, item)
    else prev.optional = prev.optional && item.optional
  }
  return [...byName.values()].map(({ name, kind, optional, note }) =>
    note ? { name, kind, optional, note } : { name, kind, optional },
  )
}

// ---------- 步骤 ----------

/**
 * 顶层编号项 = 一步;缩进项 = 该步的细节。
 * 没有编号的小节里,顶层圆点和段落各自成一步。
 */
export function parseSteps(lines) {
  const steps = []
  let section = undefined
  let current = null
  let currentIsNumbered = false
  const startStep = (text, numbered) => {
    current = section ? { text, details: [], section } : { text, details: [] }
    currentIsNumbered = numbered
    steps.push(current)
  }
  for (const raw of lines) {
    if (isSkippable(raw)) continue
    const h = HEADING.exec(raw)
    if (h) {
      section = cleanInline(h[1]) || undefined
      current = null
      continue
    }
    const li = LIST_ITEM.exec(raw)
    if (li) {
      const text = cleanInline(li[3])
      if (!text) continue
      const level = indentLevel(li[1])
      const numbered = /\d/.test(li[2])
      if (level === 0 && numbered) startStep(text, true)
      else if (level === 0 && (!current || !currentIsNumbered)) startStep(text, false)
      else if (current) current.details.push(text)
      else startStep(text, false)
      continue
    }
    const text = cleanInline(stripQuoteAndTable(raw))
    if (!text) continue
    if (current) current.details.push(text)
    else startStep(text, false)
  }
  return steps.map((s) => {
    const out = { text: s.text }
    if (s.details.length) out.details = s.details
    if (s.section) out.section = s.section
    return out
  })
}

// ---------- 整篇 ----------

/**
 * @param {string} markdown
 * @param {{ relPath: string, category: string, exists?: (repoPath: string) => boolean }} ctx
 */
export function parseRecipe(markdown, ctx) {
  const { title, preamble, sections } = splitSections(markdown)
  const id = ctx.relPath.split('/').pop().replace(/\.md$/, '')
  const name = title.replace(/的做法\s*$/, '').trim() || id

  let difficulty = null
  let calories = null
  const description = []
  for (const raw of preamble) {
    if (isSkippable(raw)) continue
    const d = /预估烹饪难度\s*[：:]\s*(★+)/.exec(raw)
    if (d) {
      difficulty = Math.min(5, d[1].length)
      continue
    }
    const c = /预估卡路里\s*[：:]\s*(\d+)/.exec(raw)
    if (c) {
      calories = Number(c[1])
      continue
    }
    const text = cleanInline(stripQuoteAndTable(raw))
    if (text) description.push(text)
  }

  let image = null
  const img = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?/.exec(markdown)
  if (img && !/^[a-z]+:/i.test(img[1])) {
    const dir = ctx.relPath.split('/').slice(0, -1)
    for (const part of safeDecode(img[1]).split('/')) {
      if (part === '..') dir.pop()
      else if (part && part !== '.') dir.push(part)
    }
    const repoPath = dir.join('/')
    if (!ctx.exists || ctx.exists(repoPath)) image = repoPath
  }

  const section = (key) => sections.get(key) ?? []
  return {
    id,
    name,
    category: ctx.category,
    difficulty,
    calories,
    description: description.join('\n'),
    image,
    ingredients: parseIngredients(section('必备原料和工具')),
    quantities: toBlocks(section('计算')),
    steps: parseSteps(section('操作')),
    tips: toBlocks(section('附加内容')),
    source: ctx.relPath,
  }
}

function safeDecode(s) {
  try {
    return decodeURI(s)
  } catch {
    return s
  }
}
