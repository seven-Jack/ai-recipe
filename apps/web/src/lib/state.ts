import { PRESET_BY_ID } from './ai/presets'
import { canonical } from './ingredients'
import type { SearchFilters } from './search'
import { createStore, isStringArray } from './store'
import type { Recipe } from './types'

const NS = 'ai-recipe:'

// ---------- 首页筛选(不持久化,切页面回来时保留) ----------
export const homeStore = createStore<SearchFilters>({ query: '', category: 'all', difficulty: 'all' })

// ---------- 收藏 ----------
export const favoritesStore = createStore<string[]>([], `${NS}favorites`, (x) => (isStringArray(x) ? x : null))

export function toggleFavorite(id: string): boolean {
  const has = favoritesStore.get().includes(id)
  favoritesStore.set((list) => (has ? list.filter((x) => x !== id) : [id, ...list]))
  return !has
}

// ---------- 采购清单 ----------
export interface ShoppingItem {
  id: string
  name: string
  kind: 'main' | 'seasoning' | 'custom'
  from: string[]
  checked: boolean
}

const isShoppingList = (x: unknown): x is ShoppingItem[] =>
  Array.isArray(x) &&
  x.every(
    (i) =>
      i && typeof i.id === 'string' && typeof i.name === 'string' && isStringArray(i.from) && typeof i.checked === 'boolean',
  )

export const shoppingStore = createStore<ShoppingItem[]>([], `${NS}shopping`, (x) => (isShoppingList(x) ? x : null))

const uid = () => Math.random().toString(36).slice(2, 10)

/** 加入一道菜的主料和调料(不含工具)。同名食材合并,返回新增的条数。 */
export function addRecipeToList(r: Recipe): number {
  let added = 0
  shoppingStore.set((list) => {
    const next = list.map((i) => ({ ...i, from: [...i.from] }))
    for (const ing of r.ingredients) {
      if (ing.kind === 'tool') continue
      const key = canonical(ing.name)
      const hit = next.find((i) => canonical(i.name) === key)
      if (hit) {
        if (!hit.from.includes(r.name)) hit.from.push(r.name)
        continue
      }
      next.push({ id: uid(), name: ing.name, kind: ing.kind, from: [r.name], checked: false })
      added++
    }
    return next
  })
  return added
}

export function addCustomItem(name: string): void {
  const n = name.trim()
  if (!n) return
  shoppingStore.set((list) =>
    list.some((i) => canonical(i.name) === canonical(n))
      ? list
      : [...list, { id: uid(), name: n, kind: 'custom', from: [], checked: false }],
  )
}

export function shoppingText(list: ShoppingItem[]): string {
  const lines = list
    .filter((i) => !i.checked)
    .map((i) => `□ ${i.name}${i.from.length ? `(${i.from.join('、')})` : ''}`)
  return ['🛒 采购清单', ...lines].join('\n')
}

// ---------- 冰箱 ----------
export interface FridgeState {
  have: string[]
  assumeSeasonings: boolean
}
export const fridgeStore = createStore<FridgeState>(
  { have: [], assumeSeasonings: true },
  `${NS}fridge`,
  (x) => {
    const v = x as FridgeState
    return v && isStringArray(v.have) && typeof v.assumeSeasonings === 'boolean' ? v : null
  },
)

// ---------- AI 设置(只存在本机) ----------
export interface AiSettings {
  presetId: string
  baseUrl: string
  apiKey: string
  model: string
}
const DEFAULT_AI: AiSettings = {
  presetId: 'deepseek',
  baseUrl: PRESET_BY_ID.deepseek!.baseUrl,
  apiKey: '',
  model: PRESET_BY_ID.deepseek!.model,
}
export const aiStore = createStore<AiSettings>(DEFAULT_AI, `${NS}ai`, (x) => {
  const v = x as AiSettings
  return v && ['presetId', 'baseUrl', 'apiKey', 'model'].every((k) => typeof v[k as keyof AiSettings] === 'string')
    ? v
    : null
})
const isLocalBase = (url: string) => /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(url.trim())
/** 远程接口必须填 Key;本机(Ollama)可以不填。 */
export const isAiReady = (s: AiSettings) =>
  !!s.baseUrl.trim() && !!s.model.trim() && (!!s.apiKey.trim() || isLocalBase(s.baseUrl))

// ---------- 计时器(不持久化) ----------
export interface Timer {
  id: string
  label: string
  recipeId: string
  seconds: number
  endsAt: number
  done: boolean
}
export const timersStore = createStore<Timer[]>([])
/** 计时器共用的时钟,由 useTimerEngine 推进 */
export const clockStore = createStore(Date.now())

export function startTimer(t: Omit<Timer, 'id' | 'endsAt' | 'done'>): void {
  timersStore.set((list) => [...list, { ...t, id: uid(), endsAt: Date.now() + t.seconds * 1000, done: false }])
}
export function removeTimer(id: string): void {
  timersStore.set((list) => list.filter((t) => t.id !== id))
}

// ---------- 提示条 ----------
export const toastStore = createStore<{ id: number; text: string } | null>(null)
let toastTimer: ReturnType<typeof setTimeout> | undefined
export function toast(text: string): void {
  clearTimeout(toastTimer)
  toastStore.set({ id: Date.now(), text })
  toastTimer = setTimeout(() => toastStore.set(null), 2200)
}
