import { useMemo, useState } from 'react'
import { Empty, RecipeCard } from '../components/bits'
import { useDb } from '../lib/data'
import { href } from '../lib/router'
import { matchFridge } from '../lib/search'
import { fridgeStore } from '../lib/state'
import { useStore } from '../lib/store'

const LIMIT = 60

export function FridgePage() {
  const db = useDb()
  const fridge = useStore(fridgeStore)
  const [input, setInput] = useState('')
  const matches = useMemo(
    () => matchFridge(db.recipes, fridge.have, fridge.assumeSeasonings),
    [db, fridge.have, fridge.assumeSeasonings],
  )
  const suggestions = useMemo(() => db.terms.filter((t) => t.length <= 5).slice(0, 400), [db])

  const add = (name: string) => {
    const n = name.trim()
    if (n) fridgeStore.set((s) => (s.have.includes(n) ? s : { ...s, have: [...s.have, n] }))
    setInput('')
  }
  const remove = (name: string) => fridgeStore.set((s) => ({ ...s, have: s.have.filter((x) => x !== name) }))
  const ask = `#/chef?q=${encodeURIComponent(`我家里有${fridge.have.join('、')},做什么好?`)}`
  const complete = matches.filter((m) => !m.missing.length).length

  return (
    <>
      <h1 className="page-title">🧊 冰箱里有什么?</h1>
      <p className="muted">选出家里有的食材,我来找能做的菜。</p>

      <form
        className="search"
        onSubmit={(e) => {
          e.preventDefault()
          add(input)
        }}
      >
        <input
          className="input"
          list="ingredient-terms"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="输入食材,回车添加"
          aria-label="添加食材"
        />
        <datalist id="ingredient-terms">
          {suggestions.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <button type="submit" className="btn btn--primary">
          添加
        </button>
      </form>

      {fridge.have.length > 0 && (
        <div className="chips chips--wrap" aria-label="已选食材">
          {fridge.have.map((h) => (
            <button key={h} type="button" className="chip" aria-pressed="true" onClick={() => remove(h)} aria-label={`移除 ${h}`}>
              {h} ×
            </button>
          ))}
          <button type="button" className="link-btn" onClick={() => fridgeStore.set((s) => ({ ...s, have: [] }))}>
            清空
          </button>
        </div>
      )}

      <details className="card fold" open={!fridge.have.length}>
        <summary>常见食材</summary>
        <div className="chips chips--wrap">
          {db.common.map((c) => {
            const on = fridge.have.includes(c)
            return (
              <button key={c} type="button" className="chip" aria-pressed={on} onClick={() => (on ? remove(c) : add(c))}>
                {c}
              </button>
            )
          })}
        </div>
      </details>

      <label className="switch">
        <input
          type="checkbox"
          checked={fridge.assumeSeasonings}
          onChange={(e) => fridgeStore.set((s) => ({ ...s, assumeSeasonings: e.target.checked }))}
        />
        盐、油、酱油、葱姜蒜这些调料默认家里都有
      </label>

      {!fridge.have.length ? (
        <Empty>
          <p>先选几样食材吧~</p>
        </Empty>
      ) : !matches.length ? (
        <Empty>
          <p>菜库里没找到用得上这些食材的菜,问问小猫厨师?</p>
          <a className="btn btn--secondary" href={ask}>
            🐱 问小猫厨师
          </a>
        </Empty>
      ) : (
        <>
          <div className="row-between">
            <p className="muted" aria-live="polite">
              {complete ? `${complete} 道菜食材齐全,` : ''}共 {matches.length} 道用得上
            </p>
            <a className="btn btn--secondary btn--sm" href={ask}>
              🐱 让小猫厨师挑
            </a>
          </div>
          <div className="grid">
            {matches.slice(0, LIMIT).map((m) => (
              <RecipeCard
                key={m.recipe.id}
                recipe={m.recipe}
                extra={
                  m.missing.length ? (
                    <span className="badge">
                      还差 {m.missing.length} 样:{m.missing.slice(0, 3).map((i) => i.name).join('、')}
                      {m.missing.length > 3 ? '…' : ''}
                    </span>
                  ) : (
                    <span className="badge badge--mint">食材齐啦 🎀</span>
                  )
                }
              />
            ))}
          </div>
          {matches.length > LIMIT && <p className="muted center">只显示最接近的 {LIMIT} 道</p>}
        </>
      )}
      <p className="muted center">
        <a href={href()}>← 回到全部菜谱</a>
      </p>
    </>
  )
}
