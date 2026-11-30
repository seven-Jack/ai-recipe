import { useState } from 'react'
import { BowIcon, Empty, Stars, TimerChips } from '../components/bits'
import { Blocks, Inline } from '../components/RichText'
import { CATEGORY_BY_ID } from '../lib/categories'
import { useDb } from '../lib/data'
import { findRecipe, imageUrls, sourceUrl, stepText } from '../lib/db'
import { href, navigate } from '../lib/router'
import { addRecipeToList, favoritesStore, homeStore, toast, toggleFavorite } from '../lib/state'
import { useStore } from '../lib/store'
import type { IngredientKind, Recipe } from '../lib/types'

const GROUPS: [IngredientKind, string][] = [
  ['main', '主料'],
  ['seasoning', '调料'],
  ['tool', '工具'],
]

function Hero({ recipe, urls }: { recipe: Recipe; urls: string[] }) {
  const [attempt, setAttempt] = useState(0)
  const cat = CATEGORY_BY_ID[recipe.category]
  const url = urls[attempt]
  return (
    <figure className="recipe-hero">
      {url ? (
        <img
          src={url}
          alt={`${recipe.name}成品图`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setAttempt((a) => a + 1)}
        />
      ) : (
        <span className={`sticker sticker--xl tone-${cat.tone}`} aria-hidden="true">
          {cat.emoji}
        </span>
      )}
    </figure>
  )
}

export function RecipePage({ id }: { id: string }) {
  const db = useDb()
  const recipe = findRecipe(db, id)
  const favs = useStore(favoritesStore)
  if (!recipe) {
    return (
      <Empty>
        <p>菜库里没有这道菜哦~</p>
        <a className="btn btn--secondary" href={href()}>
          回到菜谱
        </a>
      </Empty>
    )
  }
  const r = recipe
  const fav = favs.includes(r.id)
  const cat = CATEGORY_BY_ID[r.category]

  return (
    <article className="recipe">
      <Hero recipe={r} urls={imageUrls(db, r)} />

      <header className="card">
        <p className="crumbs">
          <a href={href()}>菜谱</a> /{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => {
              homeStore.set((f) => ({ ...f, category: r.category }))
              navigate(href())
            }}
          >
            {cat.emoji} {cat.label}
          </button>
        </p>
        <h1 className="recipe__title">{r.name}</h1>
        <p className="recipe__meta">
          <Stars value={r.difficulty} />
          {r.calories != null && <span>约 {r.calories} 大卡/份</span>}
          <span>{r.steps.length} 步</span>
        </p>
        {r.description && <p className="recipe__desc">{r.description}</p>}
        <div className="actions">
          <a className="btn btn--primary" href={href('cook', r.id)}>
            👩‍🍳 开始烹饪
          </a>
          <a className="btn btn--secondary" href={href('chef', r.id)}>
            🐱 问小猫厨师
          </a>
          <button
            type="button"
            className="btn btn--ghost"
            aria-pressed={fav}
            onClick={() => toast(toggleFavorite(r.id) ? '收藏啦 🎀' : '已取消收藏')}
          >
            <BowIcon filled={fav} /> {fav ? '已收藏' : '收藏'}
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              const n = addRecipeToList(r)
              toast(n ? `加入了 ${n} 样到清单 🛒` : '清单里已经都有啦')
            }}
          >
            🛒 加入清单
          </button>
        </div>
      </header>

      <section className="card">
        <h2>原料</h2>
        {GROUPS.map(([kind, label]) => {
          const items = r.ingredients.filter((i) => i.kind === kind)
          if (!items.length) return null
          return (
            <div key={kind} className="ing-group">
              <h3>{label}</h3>
              <ul className={`ing-list ing-list--${kind}`}>
                {items.map((i) => (
                  <li key={i.name} className="ing">
                    {i.name}
                    {i.optional && <span className="opt">可选</span>}
                    {i.note && <small>{i.note}</small>}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </section>

      {r.quantities.length > 0 && (
        <section className="card">
          <h2>用量</h2>
          <Blocks blocks={r.quantities} />
        </section>
      )}

      <section className="card">
        <h2>步骤</h2>
        <ol className="steps">
          {r.steps.map((s, i) => {
            const showSection = s.section && s.section !== r.steps[i - 1]?.section
            return (
              <li key={i}>
                {showSection && <p className="step-section">{s.section}</p>}
                <Inline text={s.text} />
                {s.details && (
                  <ul>
                    {s.details.map((d, j) => (
                      <li key={j}>
                        <Inline text={d} />
                      </li>
                    ))}
                  </ul>
                )}
                <TimerChips text={stepText(s)} recipe={r} step={i} />
              </li>
            )
          })}
        </ol>
      </section>

      {r.tips.length > 0 && (
        <section className="card">
          <h2>小贴士</h2>
          <Blocks blocks={r.tips} />
        </section>
      )}

      <p className="source muted">
        内容来自开源菜谱{' '}
        <a href={sourceUrl(db, r)} target="_blank" rel="noreferrer">
          HowToCook
        </a>
        (Unlicense),由社区贡献。发现问题可以去原仓库提 Issue。
      </p>
    </article>
  )
}
