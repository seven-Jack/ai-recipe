// 与 data/schema/recipe.schema.json 对应
export type Category =
  | 'vegetable_dish'
  | 'meat_dish'
  | 'aquatic'
  | 'breakfast'
  | 'staple'
  | 'soup'
  | 'dessert'
  | 'drink'
  | 'condiment'
  | 'semi-finished'

export type IngredientKind = 'main' | 'seasoning' | 'tool'

export interface Ingredient {
  name: string
  kind: IngredientKind
  optional: boolean
  note?: string
}

export interface Step {
  text: string
  details?: string[]
  section?: string
}

export interface Block {
  type: 'h' | 'p' | 'li'
  text: string
  level?: number
}

export interface Recipe {
  id: string
  name: string
  category: Category
  difficulty: number | null
  calories: number | null
  description: string
  image: string | null
  ingredients: Ingredient[]
  quantities: Block[]
  steps: Step[]
  tips: Block[]
  source: string
}

export interface RecipeSource {
  repo: string
  commit: string
  date: string
  license: string
}

export interface RecipeData {
  version: 1
  source: RecipeSource
  recipes: Recipe[]
}

export interface RecipeDb {
  source: RecipeSource
  recipes: Recipe[]
  byId: Map<string, Recipe>
  byName: Map<string, Recipe>
  /** 检索用的食材词,长词在前 */
  terms: string[]
  /** 冰箱页的常见食材 */
  common: string[]
}
