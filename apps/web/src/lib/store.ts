import { useSyncExternalStore } from 'react'

export interface Store<T> {
  get(): T
  set(next: T | ((prev: T) => T)): void
  subscribe(listener: () => void): () => void
}

function safeStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/**
 * 小型状态容器。传 key 时持久化到 localStorage 并在多个标签页间同步;
 * validate 用来丢弃旧版本或被篡改的数据。
 */
export function createStore<T>(initial: T, key?: string, validate?: (raw: unknown) => T | null): Store<T> {
  const storage = key ? safeStorage() : null
  const load = (): T => {
    if (!storage || !key) return initial
    try {
      const raw = storage.getItem(key)
      if (raw == null) return initial
      const parsed: unknown = JSON.parse(raw)
      return validate ? (validate(parsed) ?? initial) : (parsed as T)
    } catch {
      return initial
    }
  }
  let value = load()
  const listeners = new Set<() => void>()
  const emit = () => listeners.forEach((l) => l())

  if (storage && key && typeof window !== 'undefined') {
    window.addEventListener('storage', (e) => {
      if (e.key === key) {
        value = load()
        emit()
      }
    })
  }

  return {
    get: () => value,
    set(next) {
      value = typeof next === 'function' ? (next as (prev: T) => T)(value) : next
      if (storage && key) {
        try {
          storage.setItem(key, JSON.stringify(value))
        } catch {
          // 存储满了或被禁用:只保留在内存里
        }
      }
      emit()
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export function useStore<T>(store: Store<T>): T {
  return useSyncExternalStore(store.subscribe, store.get, store.get)
}

export const isStringArray = (x: unknown): x is string[] =>
  Array.isArray(x) && x.every((s) => typeof s === 'string')
