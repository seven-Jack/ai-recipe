import { commonIngredients, normalizeTerm, SYNONYM_GROUPS } from './ingredients'
import type { Recipe, RecipeData, RecipeDb, Step } from './types'

export function buildDb(data: RecipeData): RecipeDb {
  const byId = new Map(data.recipes.map((r) => [r.id, r]))
  const byName = new Map<string, Recipe>()
  for (const r of data.recipes) {
    byName.set(r.id, r)
    byName.set(r.name, r)
  }

  const termSet = new Set<string>()
  for (const r of data.recipes) {
    for (const i of r.ingredients) {
      if (i.kind === 'tool') continue
      for (const part of i.name.split(/\/|或|\bor\b/)) {
        const t = normalizeTerm(part)
        if (t.length >= 2 && t.length <= 6) termSet.add(t)
      }
    }
  }
  for (const group of SYNONYM_GROUPS) for (const name of group) termSet.add(name)
  const terms = [...termSet].sort((a, b) => b.length - a.length)

  return {
    source: data.source,
    recipes: data.recipes,
    byId,
    byName,
    terms,
    common: commonIngredients(data.recipes, 32),
  }
}

export function findRecipe(db: RecipeDb, nameOrId: string): Recipe | undefined {
  const key = nameOrId.trim()
  return db.byId.get(key) ?? db.byName.get(key) ?? db.byName.get(key.replace(/的做法$/, ''))
}

function encodePath(path: string): string {
  return path.split('/').map(encodeURIComponent).join('/')
}

/** 成品图走 jsDelivr,固定到生成数据时的提交,避免图片与文字不一致。 */
export function imageUrls(db: RecipeDb, r: Recipe): string[] {
  if (!r.image) return []
  const path = `${db.source.repo}@${db.source.commit}/${encodePath(r.image)}`
  return [`https://cdn.jsdelivr.net/gh/${path}`, `https://fastly.jsdelivr.net/gh/${path}`]
}

export function sourceUrl(db: RecipeDb, r: Recipe): string {
  return `https://github.com/${db.source.repo}/blob/${db.source.commit}/${encodePath(r.source)}`
}

/** 步骤正文加细节,用于识别时长 */
export function stepText(s: Step): string {
  return [s.text, ...(s.details ?? [])].join('\n')
}
