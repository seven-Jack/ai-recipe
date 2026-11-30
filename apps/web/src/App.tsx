import { useEffect, useState } from 'react'
import { Empty, TimerDock, Toast } from './components/bits'
import { Mascot } from './components/Mascot'
import { DbContext, loadDb } from './lib/data'
import { href, useRoute, type Route } from './lib/router'
import { useTimerEngine } from './lib/timers'
import type { RecipeDb } from './lib/types'
import { ChefPage } from './pages/ChefPage'
import { CookPage } from './pages/CookPage'
import { FavoritesPage } from './pages/FavoritesPage'
import { FridgePage } from './pages/FridgePage'
import { HomePage } from './pages/HomePage'
import { ListPage } from './pages/ListPage'
import { RecipePage } from './pages/RecipePage'
import { SettingsPage } from './pages/SettingsPage'

const NAV = [
  { path: '', icon: '🏠', label: '菜谱' },
  { path: 'fridge', icon: '🧊', label: '冰箱' },
  { path: 'chef', icon: '🐱', label: '小猫厨师' },
  { path: 'list', icon: '🛒', label: '清单' },
  { path: 'favorites', icon: '🎀', label: '收藏' },
]

function Page({ route }: { route: Route }) {
  const [page = '', arg] = route.segments
  switch (page) {
    case '':
      return <HomePage />
    case 'fridge':
      return <FridgePage />
    case 'recipe':
      return <RecipePage key={arg} id={arg ?? ''} />
    case 'cook':
      return <CookPage key={arg} id={arg ?? ''} />
    case 'chef':
      return <ChefPage key={arg ?? '_'} recipeId={arg} />
    case 'list':
      return <ListPage />
    case 'favorites':
      return <FavoritesPage />
    case 'settings':
      return <SettingsPage />
    default:
      return (
        <Empty>
          <p>这个页面走丢啦~</p>
          <a className="btn btn--secondary" href={href()}>
            回到菜谱
          </a>
        </Empty>
      )
  }
}

export default function App() {
  const route = useRoute()
  const [db, setDb] = useState<RecipeDb | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)
  const page = route.segments[0] ?? ''
  const immersive = page === 'cook'
  const path = route.segments.join('/')
  useTimerEngine()

  useEffect(() => {
    let alive = true
    loadDb().then(
      (d) => alive && setDb(d),
      (e: unknown) => alive && setError(e instanceof Error ? e.message : String(e)),
    )
    return () => {
      alive = false
    }
  }, [attempt])

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [path])

  return (
    <DbContext.Provider value={db}>
      {!immersive && (
        <header className="header">
          <a className="brand" href={href()}>
            <Mascot size={36} />
            <span>
              AI 电子菜谱
              <small>小猫厨师陪你做饭</small>
            </span>
          </a>
          <div className="header__right">
            <TimerDock compact />
            <a className="icon-btn" href={href('settings')} aria-label="AI 设置" aria-current={page === 'settings' ? 'page' : undefined}>
              ⚙️
            </a>
          </div>
        </header>
      )}
      <main className={immersive ? 'main main--immersive' : 'main'}>
        {error ? (
          <Empty>
            <p>{error}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setError(null)
                setAttempt((a) => a + 1)
              }}
            >
              重试
            </button>
          </Empty>
        ) : db ? (
          <Page route={route} />
        ) : (
          <Empty>
            <p className="thinking">正在翻菜谱</p>
          </Empty>
        )}
      </main>
      {!immersive && (
        <nav className="bottom-nav" aria-label="主导航">
          {NAV.map((n) => (
            <a key={n.path} href={href(...(n.path ? [n.path] : []))} aria-current={page === n.path ? 'page' : undefined}>
              <span aria-hidden="true">{n.icon}</span>
              <span>{n.label}</span>
            </a>
          ))}
        </nav>
      )}
      <Toast />
    </DbContext.Provider>
  )
}
