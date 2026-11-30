import { useEffect, useRef, useState } from 'react'
import { BowIcon, Empty, TimerChips, TimerDock } from '../components/bits'
import { Mascot } from '../components/Mascot'
import { Inline } from '../components/RichText'
import { useDb } from '../lib/data'
import { findRecipe, stepText } from '../lib/db'
import { href, navigate } from '../lib/router'
import { favoritesStore, toast, toggleFavorite } from '../lib/state'
import { useStore } from '../lib/store'

/** 烹饪时保持屏幕常亮;切回页面后重新申请。 */
function useWakeLock(): boolean {
  const [awake, setAwake] = useState(false)
  useEffect(() => {
    let lock: WakeLockSentinel | null = null
    let active = true
    const request = async () => {
      try {
        if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return
        lock = await navigator.wakeLock.request('screen')
        if (!active) void lock.release()
        else setAwake(true)
        lock.addEventListener('release', () => active && setAwake(false))
      } catch {
        setAwake(false)
      }
    }
    void request()
    const onVisible = () => void request()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
      void lock?.release().catch(() => {})
    }
  }, [])
  return awake
}

export function CookPage({ id }: { id: string }) {
  const db = useDb()
  const recipe = findRecipe(db, id)
  const [index, setIndex] = useState(0)
  const favs = useStore(favoritesStore)
  const awake = useWakeLock()
  const touchX = useRef<number | null>(null)
  const total = recipe?.steps.length ?? 0
  const done = index >= total

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(total, i + 1))
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1))
      if (e.key === 'Escape' && recipe) navigate(href('recipe', recipe.id))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [total, recipe])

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
  const step = r.steps[Math.min(index, total - 1)]!
  const shown = Math.min(index + 1, total)
  const fav = favs.includes(r.id)

  return (
    <div
      className="cook"
      onTouchStart={(e) => (touchX.current = e.touches[0]?.clientX ?? null)}
      onTouchEnd={(e) => {
        const start = touchX.current
        const end = e.changedTouches[0]?.clientX
        touchX.current = null
        if (start == null || end == null || Math.abs(end - start) < 60) return
        setIndex((i) => (end < start ? Math.min(total, i + 1) : Math.max(0, i - 1)))
      }}
    >
      <header className="cook__bar">
        <a className="icon-btn" href={href('recipe', r.id)} aria-label="退出烹饪模式">
          ×
        </a>
        <span className="cook__title">{r.name}</span>
        <span className="cook__count" aria-label={`第 ${shown} 步,共 ${total} 步`}>
          {done ? '完成' : `${shown} / ${total}`}
        </span>
      </header>
      <div className="progress" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done ? total : shown}>
        <span style={{ width: `${((done ? total : shown) / total) * 100}%` }} />
      </div>
      <TimerDock />

      {done ? (
        <section className="card cook__step cook__done">
          <Mascot size={120} mood="happy" className="mascot--float" />
          <h2>完成啦!</h2>
          <p>辛苦啦,开饭吧~</p>
          <div className="actions actions--center">
            <a className="btn btn--primary" href={href('recipe', r.id)}>
              回到菜谱
            </a>
            <button
              type="button"
              className="btn btn--ghost"
              aria-pressed={fav}
              onClick={() => toast(toggleFavorite(r.id) ? '收藏啦 🎀' : '已取消收藏')}
            >
              <BowIcon filled={fav} /> {fav ? '已收藏' : '收藏这道菜'}
            </button>
          </div>
        </section>
      ) : (
        <section className="card cook__step" aria-live="polite" key={index}>
          {step.section && <p className="cook__section">{step.section}</p>}
          <p className="cook__text">
            <Inline text={step.text} />
          </p>
          {step.details && (
            <ul className="cook__details">
              {step.details.map((d, j) => (
                <li key={j}>
                  <Inline text={d} />
                </li>
              ))}
            </ul>
          )}
          <TimerChips text={stepText(step)} recipe={r} step={index} />
        </section>
      )}

      <details className="card fold">
        <summary>看原料</summary>
        <ul className="ing-list">
          {r.ingredients
            .filter((i) => i.kind !== 'tool')
            .map((i) => (
              <li key={i.name} className="ing">
                {i.name}
                {i.optional && <span className="opt">可选</span>}
              </li>
            ))}
        </ul>
      </details>

      <nav className="cook__nav" aria-label="翻页">
        <button type="button" className="btn btn--ghost" disabled={index === 0} onClick={() => setIndex((i) => Math.max(0, i - 1))}>
          ← 上一步
        </button>
        <button
          type="button"
          className="btn btn--primary"
          onClick={() => setIndex((i) => (i >= total ? 0 : i + 1))}
        >
          {done ? '再看一遍' : index === total - 1 ? '做完啦 🎀' : '下一步 →'}
        </button>
      </nav>
      <p className="muted center">{awake ? '屏幕会保持常亮 · ' : ''}可以左右滑动或用键盘 ← → 翻页</p>
    </div>
  )
}
