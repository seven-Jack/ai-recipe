import { Empty, RecipeCard } from '../components/bits'
import { useDb } from '../lib/data'
import { href } from '../lib/router'
import { favoritesStore } from '../lib/state'
import { useStore } from '../lib/store'
import type { Recipe } from '../lib/types'

export function FavoritesPage() {
  const db = useDb()
  const ids = useStore(favoritesStore)
  const recipes = ids.map((id) => db.byId.get(id)).filter((r): r is Recipe => !!r)
  return (
    <>
      <h1 className="page-title">🎀 我的收藏</h1>
      {recipes.length ? (
        <div className="grid">
          {recipes.map((r) => (
            <RecipeCard key={r.id} recipe={r} />
          ))}
        </div>
      ) : (
        <Empty>
          <p>还没有收藏哦~ 在菜谱页点蝴蝶结就能收藏。</p>
          <a className="btn btn--secondary" href={href()}>
            去逛逛
          </a>
        </Empty>
      )}
    </>
  )
}
