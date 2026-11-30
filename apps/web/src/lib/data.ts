import { createContext, useContext } from 'react'
// ?url:构建时把数据作为带哈希的静态文件输出,运行时再取,不打进 JS 包
import dataUrl from '../../../../data/recipes/recipes.json?url'
import { buildDb } from './db'
import type { RecipeData, RecipeDb } from './types'

let pending: Promise<RecipeDb> | null = null

export function loadDb(): Promise<RecipeDb> {
  pending ??= fetch(dataUrl)
    .then((res) => {
      if (!res.ok) throw new Error(`菜谱数据加载失败(HTTP ${res.status})`)
      return res.json() as Promise<RecipeData>
    })
    .then((data) => {
      if (data.version !== 1) throw new Error('菜谱数据版本不兼容,请刷新页面')
      return buildDb(data)
    })
    .catch((e: unknown) => {
      pending = null
      throw e
    })
  return pending
}

export const DbContext = createContext<RecipeDb | null>(null)

export function useDb(): RecipeDb {
  const db = useContext(DbContext)
  if (!db) throw new Error('useDb 需要在数据加载后使用')
  return db
}
