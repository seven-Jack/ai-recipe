import { aliases, ingredientMatches, normalizeTerm } from './ingredients'
import type { Category, Ingredient, Recipe } from './types'

export type DifficultyFilter = 'all' | 'easy' | 'medium' | 'hard'

export interface SearchFilters {
  query: string
  category: Category | 'all'
  difficulty: DifficultyFilter
}

export function matchDifficulty(d: number | null, f: DifficultyFilter): boolean {
  if (f === 'all') return true
  if (d == null) return false
  if (f === 'easy') return d <= 2
  if (f === 'medium') return d === 3
  return d >= 4
}

export function tokenize(query: string): string[] {
  return query
    .split(/[\s,，、;；。.!！?？/]+/)
    .map(normalizeTerm)
    .filter(Boolean)
}

function scoreToken(r: Recipe, token: string): number {
  const name = normalizeTerm(r.name)
  let best = 0
  for (const t of aliases(token)) {
    if (name === t) best = Math.max(best, 30)
    else if (name.includes(t)) best = Math.max(best, 20)
    for (const i of r.ingredients) {
      if (i.kind !== 'tool' && normalizeTerm(i.name).includes(t)) best = Math.max(best, i.kind === 'main' ? 8 : 3)
    }
    if (best < 2 && r.description.includes(t)) best = 2
  }
  return best
}

/** 多个词之间是"且"的关系;按相关度排序,同分时简单的在前。 */
export function searchRecipes(recipes: Recipe[], f: SearchFilters): Recipe[] {
  const pool = recipes.filter(
    (r) => (f.category === 'all' || r.category === f.category) && matchDifficulty(r.difficulty, f.difficulty),
  )
  const tokens = tokenize(f.query)
  if (!tokens.length) return pool
  const scored: { r: Recipe; s: number }[] = []
  for (const r of pool) {
    let s = 0
    for (const t of tokens) {
      const x = scoreToken(r, t)
      if (!x) {
        s = 0
        break
      }
      s += x
    }
    if (s) scored.push({ r, s })
  }
  return scored.sort((a, b) => b.s - a.s || (a.r.difficulty ?? 9) - (b.r.difficulty ?? 9)).map((x) => x.r)
}

export interface FridgeMatch {
  recipe: Recipe
  have: Ingredient[]
  missing: Ingredient[]
}

/** 冰箱模式:只看必需的主料(可选关掉"调料默认都有"),按还差几样排序。 */
export function matchFridge(recipes: Recipe[], have: string[], assumeSeasonings = true): FridgeMatch[] {
  if (!have.length) return []
  const out: FridgeMatch[] = []
  for (const recipe of recipes) {
    const required = recipe.ingredients.filter(
      (i) => !i.optional && (i.kind === 'main' || (!assumeSeasonings && i.kind === 'seasoning')),
    )
    if (!required.length) continue
    const got = required.filter((i) => have.some((h) => ingredientMatches(i.name, h)))
    if (!got.length) continue
    out.push({ recipe, have: got, missing: required.filter((i) => !got.includes(i)) })
  }
  return out.sort(
    (a, b) =>
      a.missing.length - b.missing.length ||
      b.have.length - a.have.length ||
      (a.recipe.difficulty ?? 9) - (b.recipe.difficulty ?? 9),
  )
}
