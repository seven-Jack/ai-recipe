import { useMemo, type ReactNode } from 'react'
import { CATEGORY_BY_ID } from '../lib/categories'
import { formatClock, parseDurations } from '../lib/durations'
import { href } from '../lib/router'
import { primeAudio } from '../lib/sound'
import {
  clockStore,
  favoritesStore,
  removeTimer,
  startTimer,
  timersStore,
  toast,
  toastStore,
  type Timer,
} from '../lib/state'
import { useStore } from '../lib/store'
import type { Recipe } from '../lib/types'
import { Mascot } from './Mascot'

export function BowIcon({ filled = false, size = 18, className }: { filled?: boolean; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className={className} aria-hidden="true">
      <g stroke="#5a2a3a" strokeWidth="1.8" strokeLinejoin="round" fill={filled ? '#e60012' : '#ffb6c9'}>
        <path d="M12 12 C8 5.5 2.5 6 3 12 C2.5 18 8 18.5 12 12 Z" />
        <path d="M12 12 C16 5.5 21.5 6 21 12 C21.5 18 16 18.5 12 12 Z" />
        <circle cx="12" cy="12" r="2.6" />
      </g>
    </svg>
  )
}

export function Stars({ value }: { value: number | null }) {
  if (value == null) return null
  return (
    <span className="stars" aria-label={`难度 ${value} 星(满分 5 星)`}>
      {'★'.repeat(value)}
      <span className="off">{'★'.repeat(Math.max(0, 5 - value))}</span>
    </span>
  )
}

export function RecipeCard({ recipe, extra }: { recipe: Recipe; extra?: ReactNode }) {
  const fav = useStore(favoritesStore).includes(recipe.id)
  const cat = CATEGORY_BY_ID[recipe.category]
  const mains = recipe.ingredients
    .filter((i) => i.kind === 'main')
    .slice(0, 3)
    .map((i) => i.name)
    .join(' · ')
  return (
    <a className="card recipe-card" href={href('recipe', recipe.id)}>
      <span className="recipe-card__top">
        <span className={`sticker tone-${cat.tone}`} aria-hidden="true">
          {cat.emoji}
        </span>
        {fav && <BowIcon filled size={22} className="recipe-card__bow" />}
      </span>
      <span className="recipe-card__name">{recipe.name}</span>
      <span className="recipe-card__meta">
        <Stars value={recipe.difficulty} />
        {recipe.calories != null && <span>{recipe.calories} 大卡</span>}
      </span>
      {mains && <span className="recipe-card__mains">{mains}</span>}
      {extra}
    </a>
  )
}

/** 聊天气泡里用的单行条目,比卡片省空间 */
export function RecipeMini({ recipe }: { recipe: Recipe }) {
  const cat = CATEGORY_BY_ID[recipe.category]
  return (
    <a className="recipe-mini" href={href('recipe', recipe.id)}>
      <span className={`sticker sticker--sm tone-${cat.tone}`} aria-hidden="true">
        {cat.emoji}
      </span>
      <span className="recipe-mini__name">{recipe.name}</span>
      <Stars value={recipe.difficulty} />
    </a>
  )
}

export function Empty({ children, mood = 'normal' }: { children: ReactNode; mood?: 'normal' | 'happy' }) {
  return (
    <div className="empty">
      <Mascot size={96} mood={mood} className="mascot--float" />
      <div>{children}</div>
    </div>
  )
}

/** 步骤里识别到时长时显示一键计时按钮。 */
export function TimerChips({ text, recipe, step }: { text: string; recipe: Recipe; step: number }) {
  const durations = useMemo(() => parseDurations(text), [text])
  if (!durations.length) return null
  return (
    <div className="timer-chips">
      {durations.slice(0, 3).map((d) => (
        <button
          key={d.seconds}
          type="button"
          className="chip chip--timer"
          onClick={() => {
            primeAudio()
            startTimer({ label: `${recipe.name} · 第 ${step + 1} 步`, recipeId: recipe.id, seconds: d.seconds })
            toast(`开始计时 ${d.label} ⏱`)
          }}
        >
          ⏱ {d.label}
        </button>
      ))}
    </div>
  )
}

/**
 * 计时器显示。compact:放在标题栏里,只显示最急的一个;否则逐个列出(烹饪模式)。
 * 走表和响铃在 useTimerEngine 里。
 */
export function TimerDock({ compact = false }: { compact?: boolean }) {
  const timers = useStore(timersStore)
  const now = useStore(clockStore)
  if (!timers.length) return null
  const left = (t: Timer) => (t.done ? '时间到!' : formatClock((t.endsAt - now) / 1000))

  if (compact) {
    const t = [...timers].sort((a, b) => Number(b.done) - Number(a.done) || a.endsAt - b.endsAt)[0]!
    return (
      <div className={`timer-mini${t.done ? ' is-done' : ''}`} role="status" aria-live="polite">
        <a href={href('cook', t.recipeId)} title={t.label} aria-label={`${t.label},${left(t)}`}>
          {t.done ? <BowIcon filled className="bounce" /> : <span aria-hidden="true">⏱</span>}
          <b>{left(t)}</b>
          {timers.length > 1 && <small>+{timers.length - 1}</small>}
        </a>
        <button type="button" onClick={() => removeTimer(t.id)} aria-label={`关闭计时:${t.label}`}>
          ×
        </button>
      </div>
    )
  }

  return (
    <div className="timer-dock" role="status" aria-live="polite">
      {timers.map((t) => (
        <div key={t.id} className={`timer-pill${t.done ? ' is-done' : ''}`}>
          {t.done ? <BowIcon filled className="bounce" /> : <span aria-hidden="true">⏱</span>}
          <a href={href('cook', t.recipeId)}>{t.label}</a>
          <b>{left(t)}</b>
          <button type="button" onClick={() => removeTimer(t.id)} aria-label={`关闭计时:${t.label}`}>
            ×
          </button>
        </div>
      ))}
    </div>
  )
}

export function Toast() {
  const t = useStore(toastStore)
  if (!t) return null
  return (
    <div className="toast" role="status" key={t.id}>
      {t.text}
    </div>
  )
}
