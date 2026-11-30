import { createSseParser, parseChunk, type StreamEvent } from './sse'

export interface AiConfig {
  baseUrl: string
  apiKey: string
  model: string
}

export interface ChatMsg {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export class AiError extends Error {
  status?: number
  constructor(message: string, status?: number) {
    super(message)
    this.name = 'AiError'
    this.status = status
  }
}

const ALLOWED_BASE = /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$))/

function endpoint(cfg: AiConfig, path: string): string {
  const base = cfg.baseUrl.trim().replace(/\/+$/, '')
  if (!ALLOWED_BASE.test(base)) throw new AiError('接口地址需要以 https:// 开头(本机 Ollama 除外)。')
  return base + path
}

function headers(cfg: AiConfig): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' }
  if (cfg.apiKey) h.Authorization = `Bearer ${cfg.apiKey}`
  return h
}

async function toAiError(res: Response): Promise<AiError> {
  let message = ''
  try {
    const text = await res.text()
    try {
      const j = JSON.parse(text) as { error?: { message?: string } | string; message?: string }
      message = (typeof j.error === 'string' ? j.error : j.error?.message) ?? j.message ?? ''
    } catch {
      message = text.slice(0, 200)
    }
  } catch {
    // 忽略
  }
  return new AiError(message || res.statusText, res.status)
}

/** 流式对话。不传 temperature / max_tokens:部分新模型会拒绝这些参数。 */
export async function* streamChat(
  cfg: AiConfig,
  messages: ChatMsg[],
  signal?: AbortSignal,
): AsyncGenerator<StreamEvent> {
  const res = await fetch(endpoint(cfg, '/chat/completions'), {
    method: 'POST',
    headers: headers(cfg),
    body: JSON.stringify({ model: cfg.model, messages, stream: true }),
    signal,
  })
  if (!res.ok) throw await toAiError(res)

  const type = res.headers.get('content-type') ?? ''
  if (!res.body || type.includes('application/json')) {
    const json = (await res.json()) as { choices?: { message?: { content?: string } }[] }
    const text = json.choices?.[0]?.message?.content
    if (text) yield { type: 'content', text }
    return
  }

  const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
  const queue: StreamEvent[] = []
  let finished = false
  const parser = createSseParser((data) => {
    const events = parseChunk(data)
    if (events === null) finished = true
    else queue.push(...events)
  })
  try {
    while (!finished) {
      const { value, done } = await reader.read()
      if (done) parser.flush()
      else parser.push(value)
      while (queue.length) yield queue.shift()!
      if (done) break
    }
  } finally {
    reader.cancel().catch(() => {})
  }
}

export async function listModels(cfg: AiConfig): Promise<string[]> {
  const res = await fetch(endpoint(cfg, '/models'), { headers: headers(cfg) })
  if (!res.ok) throw await toAiError(res)
  const json = (await res.json()) as { data?: { id?: string }[]; models?: { name?: string }[] }
  const ids = (json.data ?? []).map((m) => m.id).concat((json.models ?? []).map((m) => m.name))
  return [...new Set(ids.filter((x): x is string => !!x))].sort()
}

export function describeError(e: unknown): string {
  if (e instanceof DOMException && e.name === 'AbortError') return '已停止。'
  if (e instanceof AiError) {
    const detail = e.message ? `(${e.message})` : ''
    switch (true) {
      case e.status === 401 || e.status === 403:
        return `API Key 无效、已过期,或没有这个模型的权限。${detail}`
      case e.status === 404:
        return `接口地址或模型名不对。${detail}`
      case e.status === 429:
        return `请求太频繁,或者额度用完了。${detail}`
      case e.status != null && e.status >= 500:
        return `服务暂时不可用,稍后再试。${detail}`
      case e.status != null:
        return `请求被拒绝${detail}`
      default:
        return e.message
    }
  }
  if (e instanceof TypeError) {
    return '连不上接口。请检查网络、接口地址和 Key:有的服务商(如 OpenAI)Key 错误时浏览器只会显示连接失败;也可能是这家服务不允许浏览器直接访问。'
  }
  return e instanceof Error ? e.message : String(e)
}
