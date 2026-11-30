import { useState } from 'react'
import { AiError, describeError, listModels, streamChat } from '../lib/ai/client'
import { PRESETS, PRESET_BY_ID } from '../lib/ai/presets'
import { useDb } from '../lib/data'
import { aiStore, toast, type AiSettings } from '../lib/state'
import { useStore } from '../lib/store'

type Status = { kind: 'ok' | 'err' | 'info'; text: string } | null

export function SettingsPage() {
  const db = useDb()
  const saved = useStore(aiStore)
  const [form, setForm] = useState<AiSettings>(saved)
  const [showKey, setShowKey] = useState(false)
  const [models, setModels] = useState<string[]>([])
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const preset = PRESET_BY_ID[form.presetId]
  const dirty = JSON.stringify(form) !== JSON.stringify(saved)
  const clean = (f: AiSettings): AiSettings => ({
    ...f,
    baseUrl: f.baseUrl.trim(),
    apiKey: f.apiKey.trim(),
    model: f.model.trim(),
  })

  // 换服务商时清空 Key,避免把 A 家的 Key 发给 B 家
  const choosePreset = (id: string) => {
    const p = PRESET_BY_ID[id]
    if (!p) return
    setForm((f) => ({ presetId: id, baseUrl: p.baseUrl || (id === 'custom' ? f.baseUrl : ''), model: p.model, apiKey: '' }))
    setModels([])
    setStatus(null)
  }

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
    } catch (e) {
      setStatus({ kind: 'err', text: describeError(e) })
    } finally {
      setBusy(false)
    }
  }

  const test = () =>
    run(async () => {
      setStatus({ kind: 'info', text: '连接中…' })
      const cfg = clean(form)
      // 先查模型列表:有的服务商 Key 错误时对话接口不带跨域头,列表接口能给出明确的 401
      try {
        await listModels(cfg)
      } catch (e) {
        if (e instanceof AiError && (e.status === 401 || e.status === 403)) throw e
      }
      let reply = ''
      for await (const e of streamChat(cfg, [{ role: 'user', content: '只回复一个字:喵' }])) {
        if (e.type === 'content') reply += e.text
      }
      setStatus({ kind: 'ok', text: `连接成功,模型回复:${reply.trim().slice(0, 40) || '(空)'}` })
    })

  const fetchModels = () =>
    run(async () => {
      const list = await listModels(clean(form))
      setModels(list)
      setStatus({ kind: 'ok', text: list.length ? `找到 ${list.length} 个模型,在「模型」里选一个` : '没有返回模型列表' })
    })

  return (
    <>
      <h1 className="page-title">⚙️ AI 设置</h1>
      <form
        className="card form"
        onSubmit={(e) => {
          e.preventDefault()
          aiStore.set(clean(form))
          toast('已保存 🎀')
        }}
      >
        <div className="field">
          <label htmlFor="preset">服务商</label>
          <select id="preset" className="select" value={form.presetId} onChange={(e) => choosePreset(e.target.value)}>
            {PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          {preset?.note && (
            <p className="muted">
              {preset.note}
              {preset.id === 'ollama' && (
                <>
                  {' '}
                  例如:<code>OLLAMA_ORIGINS={window.location.origin}</code>
                </>
              )}
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="base">接口地址</label>
          <input
            id="base"
            className="input input--box"
            value={form.baseUrl}
            onChange={(e) => setForm({ ...form, baseUrl: e.target.value })}
            placeholder="https://…/v1"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
          />
        </div>

        <div className="field">
          <label htmlFor="key">API Key</label>
          <div className="row">
            <input
              id="key"
              className="input input--box"
              type={showKey ? 'text' : 'password'}
              value={form.apiKey}
              onChange={(e) => setForm({ ...form, apiKey: e.target.value })}
              placeholder={form.presetId === 'ollama' ? '本机 Ollama 不需要' : 'sk-…'}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="btn btn--ghost" onClick={() => setShowKey((v) => !v)}>
              {showKey ? '隐藏' : '显示'}
            </button>
          </div>
          {preset?.keyUrl && (
            <p className="muted">
              还没有 Key?
              <a href={preset.keyUrl} target="_blank" rel="noreferrer">
                去 {preset.label} 申请
              </a>
            </p>
          )}
        </div>

        <div className="field">
          <label htmlFor="model">模型</label>
          <div className="row">
            <input
              id="model"
              className="input input--box"
              list="model-list"
              value={form.model}
              onChange={(e) => setForm({ ...form, model: e.target.value })}
              placeholder="模型名"
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="btn btn--ghost" disabled={busy || !form.baseUrl.trim()} onClick={() => void fetchModels()}>
              获取模型列表
            </button>
          </div>
          <datalist id="model-list">
            {models.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </div>

        {status && <p className={`status status--${status.kind}`}>{status.text}</p>}

        <div className="actions">
          <button type="submit" className="btn btn--primary" disabled={!dirty}>
            {dirty ? '保存' : '已保存'}
          </button>
          <button
            type="button"
            className="btn btn--secondary"
            disabled={busy || !form.baseUrl.trim() || !form.model.trim()}
            onClick={() => void test()}
          >
            测试连接
          </button>
          <button
            type="button"
            className="btn btn--ghost"
            disabled={!saved.apiKey && !form.apiKey}
            onClick={() => {
              aiStore.set((s) => ({ ...s, apiKey: '' }))
              setForm((f) => ({ ...f, apiKey: '' }))
              toast('Key 已从本机清除')
            }}
          >
            清除 Key
          </button>
        </div>
      </form>

      <section className="card">
        <h2>隐私说明</h2>
        <ul className="plain">
          <li>API Key 只保存在这台设备的浏览器里(localStorage),只会发给你填写的接口地址。</li>
          <li>本站是纯静态网页,没有自己的服务器,不收集任何数据。</li>
          <li>和小猫厨师的对话只在当前页面里,刷新后就没了。</li>
          <li>在公共电脑上用完记得点「清除 Key」。</li>
        </ul>
      </section>

      <section className="card">
        <h2>关于</h2>
        <ul className="plain">
          <li>版本 v{__APP_VERSION__}</li>
          <li>
            菜谱:
            <a href={`https://github.com/${db.source.repo}`} target="_blank" rel="noreferrer">
              {db.source.repo}
            </a>
            ({db.source.license},{db.source.date} 版,{db.recipes.length} 道)
          </li>
          <li>
            源码:
            <a href="https://github.com/seven-Jack/ai-recipe" target="_blank" rel="noreferrer">
              seven-Jack/ai-recipe
            </a>
            (MIT)
          </li>
          <li>吉祥物「小猫厨师」为原创形象,与任何商标角色无关。</li>
        </ul>
      </section>
    </>
  )
}
