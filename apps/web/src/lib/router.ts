import { useSyncExternalStore } from 'react'

// GitHub Pages 没有服务端路由回退,用 hash 路由:#/recipe/西红柿炒鸡蛋?x=1

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb)
  return () => window.removeEventListener('hashchange', cb)
}

const getHash = () => window.location.hash

export interface Route {
  segments: string[]
  query: URLSearchParams
}

export function parseHash(hash: string): Route {
  const raw = hash.replace(/^#\/?/, '')
  const [path = '', search = ''] = raw.split('?')
  const segments = path
    .split('/')
    .filter(Boolean)
    .map((s) => {
      try {
        return decodeURIComponent(s)
      } catch {
        return s
      }
    })
  return { segments, query: new URLSearchParams(search) }
}

export function useRoute(): Route {
  return parseHash(useSyncExternalStore(subscribe, getHash, () => ''))
}

/** 生成链接:href('recipe', '西红柿炒鸡蛋') → #/recipe/%E8%A5%BF... */
export function href(...segments: string[]): string {
  return `#/${segments.map(encodeURIComponent).join('/')}`
}

export function navigate(to: string): void {
  window.location.hash = to.startsWith('#') ? to : `#${to}`
}
