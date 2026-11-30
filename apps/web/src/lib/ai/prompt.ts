import { CATEGORY_BY_ID } from '../categories'
import type { Block, Recipe } from '../types'
import type { ChatMsg } from './client'

export const SYSTEM_PROMPT = `你是「小猫厨师」,AI 电子菜谱里的厨房助手。说话温柔、简短,句尾偶尔用「~」,不要过度卖萌。

规则:
1. 推荐菜品时只能从「候选菜谱」里选,并用 [[菜名]] 标注,例如 [[西红柿炒鸡蛋]]。一次推荐 1~3 道,说明理由:用到哪些现有食材、难度、大概耗时。
2. 用量、火候、时间以菜谱原文为准,不要编造数字;原文没写的就说"菜谱里没写"。
3. 候选里没有合适的菜就直说。可以给一般性建议,但这一段必须以「AI 推测:」开头。
4. 涉及过敏、生熟、食品安全、刀具和热油时,用朴素清楚的语言提醒,不加语气词和表情。
5. 用中文回答,尽量短,适合在厨房里看手机时阅读。可以用加粗和列表。`

const MAX_RECIPE_CHARS = 6000
const HISTORY_LIMIT = 8

export function describeCandidate(r: Recipe): string {
  const cat = CATEGORY_BY_ID[r.category].label
  const mains =
    r.ingredients
      .filter((i) => i.kind === 'main' && !i.optional)
      .map((i) => i.name)
      .slice(0, 8)
      .join('、') || '无'
  return `- [[${r.name}]] ${cat},难度 ${r.difficulty ?? '?'}/5,约 ${r.calories ?? '?'} 大卡;主料:${mains}`
}

function blocksText(blocks: Block[]): string {
  return blocks.map((b) => (b.type === 'li' ? `${'  '.repeat(b.level ?? 0)}- ${b.text}` : b.text)).join('\n')
}

/** 把整道菜写成纯文本,作为"问这道菜"的上下文。 */
export function describeRecipe(r: Recipe): string {
  const ingredients = r.ingredients
    .filter((i) => i.kind !== 'tool')
    .map((i) => `${i.name}${i.optional ? '(可选)' : ''}${i.note ? `:${i.note}` : ''}`)
    .join('\n- ')
  const steps = r.steps
    .map((s, i) => {
      const head = `${i + 1}. ${s.section ? `[${s.section}] ` : ''}${s.text}`
      return s.details?.length ? `${head}\n${s.details.map((d) => `   - ${d}`).join('\n')}` : head
    })
    .join('\n')
  const text = [
    `菜名:${r.name}(${CATEGORY_BY_ID[r.category].label},难度 ${r.difficulty ?? '?'}/5,约 ${r.calories ?? '?'} 大卡)`,
    r.description && `简介:${r.description}`,
    `原料:\n- ${ingredients}`,
    r.quantities.length ? `用量:\n${blocksText(r.quantities)}` : '',
    `步骤:\n${steps}`,
    r.tips.length ? `小贴士:\n${blocksText(r.tips)}` : '',
  ]
    .filter(Boolean)
    .join('\n\n')
  return text.length > MAX_RECIPE_CHARS ? `${text.slice(0, MAX_RECIPE_CHARS)}\n……(后面省略)` : text
}

/**
 * 组装请求。所有上下文放在第一条 system 消息里:
 * 有些服务商只接受开头的一条 system 消息。
 */
export function buildMessages(opts: {
  history: ChatMsg[]
  userText: string
  candidates: Recipe[]
  focus?: Recipe
}): ChatMsg[] {
  const parts = [SYSTEM_PROMPT]
  if (opts.focus) parts.push(`用户正在看这道菜,回答围绕它展开:\n${describeRecipe(opts.focus)}`)
  parts.push(
    opts.candidates.length
      ? `候选菜谱(来自菜库,共 ${opts.candidates.length} 道):\n${opts.candidates.map(describeCandidate).join('\n')}`
      : '候选菜谱:无',
  )
  const history = opts.history.filter((m) => m.role !== 'system' && m.content.trim()).slice(-HISTORY_LIMIT)
  return [{ role: 'system', content: parts.join('\n\n') }, ...history, { role: 'user', content: opts.userText }]
}
