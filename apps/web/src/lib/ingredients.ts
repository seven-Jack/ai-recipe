import type { Recipe } from './types'

// 同一种食材的不同叫法,第一个是标准名
export const SYNONYM_GROUPS: string[][] = [
  ['西红柿', '番茄'],
  ['土豆', '马铃薯', '洋芋'],
  ['香菜', '芫荽'],
  ['红薯', '地瓜', '番薯', '红苕'],
  ['玉米', '苞米', '粟米'],
  ['包菜', '卷心菜', '圆白菜', '甘蓝', '洋白菜', '包心菜'],
  ['西兰花', '西蓝花', '绿花菜', '青花菜'],
  ['花菜', '菜花', '花椰菜'],
  ['肉末', '肉馅', '绞肉', '肉沫'],
  ['猪肉', '瘦肉'],
  ['五花肉', '三层肉'],
  ['香菇', '冬菇', '花菇'],
  ['豆角', '四季豆', '扁豆'],
  ['蒜薹', '蒜苔', '蒜台'],
  ['米饭', '剩饭', '冷饭', '白饭'],
  ['面条', '挂面'],
  ['莴笋', '莴苣'],
  ['芋头', '香芋', '芋艿'],
  ['山药', '淮山'],
  ['油麦菜', '莜麦菜'],
  ['鸡腿', '手枪腿'],
  ['鸡胸肉', '鸡胸', '鸡脯肉'],
]

const GROUP_OF = new Map<string, string[]>()
for (const group of SYNONYM_GROUPS) for (const name of group) GROUP_OF.set(name, group)

export function normalizeTerm(s: string): string {
  return s.replace(/\s+/g, '').toLowerCase()
}

export function canonical(name: string): string {
  const n = normalizeTerm(name)
  return GROUP_OF.get(n)?.[0] ?? n
}

export function aliases(term: string): string[] {
  const n = normalizeTerm(term)
  return GROUP_OF.get(n) ?? [n]
}

/**
 * 用户手里的食材 have 能否满足菜谱里的原料 ingredient。
 * 原料名包含 have(五花肉 ⊇ 肉),或 have 以原料名结尾(猪五花肉 → 五花肉、鸡蛋 → 蛋)。
 */
export function ingredientMatches(ingredient: string, have: string): boolean {
  const ing = normalizeTerm(ingredient)
  if (!ing) return false
  return aliases(have).some((a) => a.length > 0 && (ing.includes(a) || a.endsWith(ing)))
}

/** 出现频率最高的主料,用作冰箱页的快捷选项。 */
export function commonIngredients(recipes: Recipe[], limit: number): string[] {
  const count = new Map<string, number>()
  for (const r of recipes) {
    const seen = new Set<string>()
    for (const i of r.ingredients) {
      if (i.kind !== 'main') continue
      const name = canonical(i.name)
      if (name.length > 4 || /[/或]/.test(name) || seen.has(name)) continue
      seen.add(name)
      count.set(name, (count.get(name) ?? 0) + 1)
    }
  }
  return [...count]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([name]) => name)
}
