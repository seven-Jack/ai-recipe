import { ingredientMatches, normalizeTerm } from '../ingredients'
import type { Category, Recipe, RecipeDb } from '../types'

const CATEGORY_HINTS: [RegExp, Category][] = [
  [/汤|粥/, 'soup'],
  [/甜品|甜点|蛋糕|甜食|点心/, 'dessert'],
  [/饮料|饮品|喝点|奶茶|果汁|鸡尾酒|调酒/, 'drink'],
  [/早餐|早饭|早点/, 'breakfast'],
  [/主食|面条|米饭|炒饭|饺子|馒头|饼|面食/, 'staple'],
  [/素菜|素食|吃素|蔬菜/, 'vegetable_dish'],
  [/海鲜|水产/, 'aquatic'],
  [/荤菜|硬菜|大菜/, 'meat_dish'],
  [/酱料|蘸料|调味汁/, 'condiment'],
]

const DISH_CATEGORIES = new Set<Category>(['vegetable_dish', 'meat_dish', 'aquatic', 'soup', 'staple', 'breakfast'])

export interface Retrieval {
  recipes: Recipe[]
  /** 用户话里识别出的食材词 */
  terms: string[]
  /** true 表示没识别出具体线索,候选是随机挑的 */
  random: boolean
}

function shuffle<T>(arr: T[], random: () => number): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j]!, a[i]!]
  }
  return a
}

/** 从菜库里找出和这句话相关的菜,作为模型的候选(RAG 的检索步骤)。 */
export function retrieve(db: RecipeDb, text: string, limit = 12, random: () => number = Math.random): Retrieval {
  const q = normalizeTerm(text)

  const terms: string[] = []
  let rest = q
  for (const t of db.terms) {
    if (rest.includes(t)) {
      terms.push(t)
      rest = rest.split(t).join('|')
    }
  }
  const category = CATEGORY_HINTS.find(([re]) => re.test(q))?.[1]
  const wantsEasy = /简单|快手|新手|懒人|省事|省时|分钟内|快一点|好做/.test(q)
  const wantsLight = /清淡|减脂|低卡|减肥|健身|少油|轻食/.test(q)
  const wantsSpicy = /辣|下饭/.test(q)

  const scored: { r: Recipe; s: number; strong: boolean }[] = []
  for (const r of db.recipes) {
    let s = 0
    let strong = false
    const name = normalizeTerm(r.name)
    if (name.length >= 2 && q.includes(name)) {
      s += 20
      strong = true
    }
    for (const t of terms) {
      const ing = r.ingredients.find((i) => i.kind !== 'tool' && ingredientMatches(i.name, t))
      if (ing?.kind === 'main') {
        s += 6
        strong = true
      } else if (name.includes(t)) {
        s += 4
        strong = true
      } else if (ing) s += 1
    }
    if (category && r.category === category) s += 4
    if (wantsEasy && r.difficulty != null && r.difficulty <= 2) s += 2
    if (wantsLight && r.calories != null) s += r.calories < 300 ? 2 : r.calories < 500 ? 1 : 0
    if (wantsSpicy && r.ingredients.some((i) => /辣|花椒|豆瓣/.test(i.name))) s += 1
    if (s > 0) scored.push({ r, s, strong })
  }

  // 有食材或菜名命中时只保留这些;否则只靠口味、分类线索,打乱后再排,避免每次都推同几道
  const anyStrong = scored.some((x) => x.strong)
  const relevant = anyStrong
    ? scored
        .filter((x) => x.strong)
        .sort((a, b) => b.s - a.s || (a.r.difficulty ?? 9) - (b.r.difficulty ?? 9))
        .map((x) => x.r)
    : shuffle(
        scored.filter((x) => category || x.s >= 2),
        random,
      )
        .sort((a, b) => b.s - a.s)
        .map((x) => x.r)

  if (relevant.length) return { recipes: relevant.slice(0, limit), terms, random: false }

  // 没有线索("今天吃什么"):从家常菜里随机挑,偏向简单的
  const pool = db.recipes.filter((r) => DISH_CATEGORIES.has(r.category) && (r.difficulty ?? 3) <= 3)
  return { recipes: shuffle(pool, random).slice(0, limit), terms, random: true }
}
