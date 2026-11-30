import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { RecipeCard, RecipeMini } from '../components/bits'
import { Mascot } from '../components/Mascot'
import { Markdown } from '../components/RichText'
import { describeError, streamChat, type ChatMsg } from '../lib/ai/client'
import { buildMessages } from '../lib/ai/prompt'
import { retrieve } from '../lib/ai/retrieve'
import { useDb } from '../lib/data'
import { findRecipe } from '../lib/db'
import { tokenizeInline } from '../lib/inline'
import { href, useRoute } from '../lib/router'
import { aiStore, isAiReady } from '../lib/state'
import { createStore, useStore } from '../lib/store'
import type { Recipe, RecipeDb } from '../lib/types'

interface UiMessage {
  id: string
  role: 'user' | 'assistant'
  content: string
  /** 本轮交给模型的候选菜谱 id */
  candidates?: string[]
  pending?: boolean
  thinking?: boolean
  /** 没配置 AI 时的本地回复 */
  local?: boolean
  error?: string
}

// 对话只放在内存里:刷新即清空,不把聊天内容写进本地存储
const chatStore = createStore<Record<string, UiMessage[]>>({})
const uid = () => Math.random().toString(36).slice(2, 10)

function referencedRecipes(db: RecipeDb, text: string): Recipe[] {
  const seen = new Map<string, Recipe>()
  for (const t of tokenizeInline(text)) {
    if (t.type !== 'recipe') continue
    const r = findRecipe(db, t.name)
    if (r) seen.set(r.id, r)
  }
  return [...seen.values()]
}

function quickPrompts(focus?: Recipe): string[] {
  if (!focus) return ['今天吃什么?', '家里有鸡蛋和番茄,做什么好?', '想吃清淡点,20 分钟内搞定', '新手也能做的下饭菜']
  const swap = focus.ingredients.find((i) => i.kind === 'seasoning' && !/盐|油|水/.test(i.name))?.name ?? '某样调料'
  return [`没有${swap}能换成什么?`, '怎么做得少油一点?', '新手最容易在哪一步失败?', '做好能放多久?']
}

export function ChefPage({ recipeId }: { recipeId?: string }) {
  const db = useDb()
  const route = useRoute()
  const ai = useStore(aiStore)
  const ready = isAiReady(ai)
  const focus = recipeId ? findRecipe(db, recipeId) : undefined
  const key = focus?.id ?? '_'
  const messages = useStore(chatStore)[key] ?? []
  const [input, setInput] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const endRef = useRef<HTMLDivElement>(null)
  const consumedQuery = useRef(false)
  const busy = messages.some((m) => m.pending)

  const patch = (id: string, fn: (m: UiMessage) => Partial<UiMessage>) =>
    chatStore.set((all) => ({ ...all, [key]: (all[key] ?? []).map((m) => (m.id === id ? { ...m, ...fn(m) } : m)) }))

  async function send(text: string) {
    const q = text.trim()
    if (!q || chatStore.get()[key]?.some((m) => m.pending)) return
    setInput('')
    const found = retrieve(db, focus ? `${focus.name} ${q}` : q)
    const candidates = focus ? [focus, ...found.recipes.filter((r) => r.id !== focus.id)].slice(0, 12) : found.recipes
    const history: ChatMsg[] = (chatStore.get()[key] ?? [])
      .filter((m) => !m.error && !m.local && m.content)
      .map((m) => ({ role: m.role, content: m.content }))
    const botId = uid()
    chatStore.set((all) => ({
      ...all,
      [key]: [
        ...(all[key] ?? []),
        { id: uid(), role: 'user', content: q },
        { id: botId, role: 'assistant', content: '', candidates: candidates.map((r) => r.id), pending: ready, local: !ready },
      ],
    }))
    if (!ready) return

    const ctrl = new AbortController()
    abortRef.current = ctrl
    let content = ''
    try {
      for await (const ev of streamChat(ai, buildMessages({ history, userText: q, candidates, focus }), ctrl.signal)) {
        if (ev.type === 'content') {
          content += ev.text
          patch(botId, () => ({ content, thinking: false }))
        } else if (!content) patch(botId, () => ({ thinking: true }))
      }
      patch(botId, () => ({ pending: false, thinking: false, error: content ? undefined : '模型没有返回内容,换个模型试试?' }))
    } catch (e) {
      patch(botId, () => ({ pending: false, thinking: false, error: describeError(e) }))
    } finally {
      abortRef.current = null
    }
  }

  // 从冰箱页带过来的问题(?q=...)只自动发送一次,并从地址栏去掉,刷新不会重复发送
  const q = route.query.get('q')
  const autoAsk = useEffectEvent((text: string) => {
    window.history.replaceState(null, '', focus ? href('chef', focus.id) : href('chef'))
    void send(text)
  })
  useEffect(() => {
    if (!q || consumedQuery.current) return
    consumedQuery.current = true
    autoAsk(q)
  }, [q])

  // 回复结束时还会多出推荐条目,所以 pending 变化时也要再滚一次
  const lastContent = messages.at(-1)?.content
  const lastPending = messages.at(-1)?.pending
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end', behavior: 'smooth' })
  }, [messages.length, lastContent, lastPending])

  return (
    <div className="chat-page">
      <h1 className="page-title">🐱 小猫厨师</h1>
      {focus ? (
        <div className="focus-card">
          <span className="muted">正在聊这道菜</span>
          <RecipeCard recipe={focus} />
          <a className="link-btn" href={href('chef')}>
            换成随便聊聊
          </a>
        </div>
      ) : (
        <p className="muted">告诉我家里有什么、想吃什么口味,我从菜库里帮你挑。</p>
      )}
      {!ready && (
        <div className="status status--info">
          还没连接 AI,现在只能帮你从菜库里找相关的菜。
          <a href={href('settings')}>去设置 AI →</a>
        </div>
      )}

      <div className="chat" aria-live="polite">
        {!messages.length && (
          <div className="msg msg--bot">
            <Mascot size={40} />
            <div className="msg__bubble">
              <p>喵~ 我是小猫厨师。想吃点什么?点下面的问题试试吧。</p>
            </div>
          </div>
        )}
        {messages.map((m) =>
          m.role === 'user' ? (
            <div key={m.id} className="msg msg--user">
              <div className="msg__bubble">{m.content}</div>
            </div>
          ) : (
            <BotMessage key={m.id} m={m} db={db} focus={focus} />
          ),
        )}
        <div ref={endRef} className="chat-end" />
      </div>

      <div className="composer-wrap">
        <div className="chips quick" aria-label="快捷问题">
          {quickPrompts(focus).map((p) => (
            <button key={p} type="button" className="chip" disabled={busy} onClick={() => void send(p)}>
              {p}
            </button>
          ))}
        </div>

        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault()
            void send(input)
          }}
        >
          <input
            className="input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={focus ? `问问「${focus.name}」…` : '比如:家里有土豆和牛肉'}
            aria-label="输入问题"
            maxLength={500}
          />
          {busy ? (
            <button type="button" className="btn btn--ghost" onClick={() => abortRef.current?.abort()}>
              停止
            </button>
          ) : (
            <button type="submit" className="btn btn--primary" disabled={!input.trim()}>
              发送
            </button>
          )}
        </form>
      </div>
    </div>
  )
}

function BotMessage({ m, db, focus }: { m: UiMessage; db: RecipeDb; focus?: Recipe }) {
  const candidates = (m.candidates ?? []).map((id) => db.byId.get(id)).filter((r): r is Recipe => !!r)
  const refs = m.content ? referencedRecipes(db, m.content).filter((r) => r.id !== focus?.id) : []
  return (
    <div className="msg msg--bot">
      <Mascot size={40} />
      <div className="msg__bubble">
        {m.local ? (
          focus ? (
            <p>
              连接 AI 之后,我就能回答关于「{focus.name}」的问题啦。<a href={href('settings')}>去设置</a>
            </p>
          ) : (
            <p>还没连接 AI 哦~ 先看看菜库里和你说的相关的菜:</p>
          )
        ) : m.content ? (
          <Markdown text={m.content} />
        ) : m.pending ? (
          <p className="thinking">{m.thinking ? '小猫厨师在思考' : '小猫厨师在翻菜谱'}</p>
        ) : null}
        {m.error && (
          <p className="status status--err">
            {m.error} <a href={href('settings')}>检查设置</a>
          </p>
        )}
        {refs.length > 0 && !m.pending && (
          <div className="mini-list">
            {refs.map((r) => (
              <RecipeMini key={r.id} recipe={r} />
            ))}
          </div>
        )}
        {m.local && !focus && (
          <div className="mini-list">
            {candidates.slice(0, 6).map((r) => (
              <RecipeMini key={r.id} recipe={r} />
            ))}
          </div>
        )}
        {!m.local && candidates.length > 0 && !m.pending && (
          <details className="refs">
            <summary>参考了菜库里的 {candidates.length} 道菜</summary>
            <p>
              {candidates.map((r) => (
                <a key={r.id} className="recipe-link" href={href('recipe', r.id)}>
                  {r.name}
                </a>
              ))}
            </p>
          </details>
        )}
      </div>
    </div>
  )
}
