import { useMemo, useState } from 'react'
import { Empty, RecipeCard } from '../components/bits'
import { Mascot } from '../components/Mascot'
import { CATEGORIES } from '../lib/categories'
import { useDb } from '../lib/data'
import { href, navigate } from '../lib/router'
import { searchRecipes, type DifficultyFilter, type SearchFilters } from '../lib/search'
import { homeStore } from '../lib/state'
import { useStore } from '../lib/store'

const PAGE = 48

const DIFFICULTIES: { id: DifficultyFilter; label: string }[] = [
  { id: 'all', label: '全部难度' },
  { id: 'easy', label: '新手友好 ★~★★' },
  { id: 'medium', label: '★★★' },
  { id: 'hard', label: '挑战 ★★★★+' },
]

function greeting(): string {
  const h = new Date().getHours()
  if (h < 5) return '夜深啦'
  if (h < 10) return '早上好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
}

export function HomePage() {
  const db = useDb()
  const f = useStore(homeStore)
  const [limit, setLimit] = useState(PAGE)
  const results = useMemo(() => searchRecipes(db.recipes, f), [db, f])
  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of db.recipes) m.set(r.category, (m.get(r.category) ?? 0) + 1)
    return m
  }, [db])

  const update = (patch: Partial<SearchFilters>) => {
    homeStore.set((prev) => ({ ...prev, ...patch }))
    setLimit(PAGE)
  }
  const pickRandom = () => {
    const pool = results.length ? results : db.recipes
    const r = pool[Math.floor(Math.random() * pool.length)]
    if (r) navigate(href('recipe', r.id))
  }

  return (
    <>
      <section className="card hero">
        <Mascot size={84} className="mascot--float" />
        <div className="bubble">
          <p className="hero__greet">{greeting()}~</p>
          <p>今天想吃点什么呀?菜库里有 {db.recipes.length} 道家常菜哦。</p>
        </div>
      </section>

      <div className="search">
        <input
          className="input"
          type="search"
          value={f.query}
          onChange={(e) => update({ query: e.target.value })}
          placeholder="搜菜名或食材,比如:土豆 牛肉"
          aria-label="搜索菜谱"
        />
        <button type="button" className="btn btn--primary" onClick={pickRandom}>
          🎲 随机
        </button>
      </div>

      <div className="chips" role="group" aria-label="分类">
        <button type="button" className="chip" aria-pressed={f.category === 'all'} onClick={() => update({ category: 'all' })}>
          全部 <small>{db.recipes.length}</small>
        </button>
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            className="chip"
            aria-pressed={f.category === c.id}
            onClick={() => update({ category: c.id })}
          >
            {c.emoji} {c.label} <small>{counts.get(c.id) ?? 0}</small>
          </button>
        ))}
      </div>
      <div className="chips" role="group" aria-label="难度">
        {DIFFICULTIES.map((d) => (
          <button
            key={d.id}
            type="button"
            className="chip"
            aria-pressed={f.difficulty === d.id}
            onClick={() => update({ difficulty: d.id })}
          >
            {d.label}
          </button>
        ))}
      </div>

      <p className="muted" aria-live="polite">
        找到 {results.length} 道菜
      </p>
      {results.length ? (
        <div className="grid">
          {results.slice(0, limit).map((r) => (
            <RecipeCard key={r.id} recipe={r} />
          ))}
        </div>
      ) : (
        <Empty>
          <p>没找到呢~ 换个词试试,或者去冰箱模式挑挑看。</p>
          <a className="btn btn--secondary" href={href('fridge')}>
            🧊 去冰箱模式
          </a>
        </Empty>
      )}
      {results.length > limit && (
        <button type="button" className="btn btn--ghost more" onClick={() => setLimit((l) => l + PAGE)}>
          再看 {Math.min(PAGE, results.length - limit)} 道
        </button>
      )}
    </>
  )
}
