/** 增量解析 Server-Sent Events,只关心 data 行。网络分片可能在任意位置切断。 */
export function createSseParser(onData: (data: string) => void) {
  let buffer = ''
  const emit = (line: string) => {
    const clean = line.replace(/\r$/, '')
    if (clean.startsWith('data:')) onData(clean.slice(5).trimStart())
  }
  return {
    push(chunk: string) {
      buffer += chunk
      let i: number
      while ((i = buffer.indexOf('\n')) >= 0) {
        emit(buffer.slice(0, i))
        buffer = buffer.slice(i + 1)
      }
    },
    flush() {
      if (buffer) emit(buffer)
      buffer = ''
    },
  }
}

export type StreamEvent = { type: 'content' | 'reasoning'; text: string }

/** 把一条 OpenAI 兼容的流式 data 负载转成事件;[DONE] 返回 null。 */
export function parseChunk(data: string): StreamEvent[] | null {
  if (data === '[DONE]') return null
  let json: unknown
  try {
    json = JSON.parse(data)
  } catch {
    return []
  }
  const obj = json as {
    error?: { message?: string }
    choices?: { delta?: { content?: string | null; reasoning_content?: string | null; reasoning?: string | null } }[]
  }
  if (obj.error) throw new Error(obj.error.message ?? '模型返回了错误')
  const delta = obj.choices?.[0]?.delta
  const events: StreamEvent[] = []
  const reasoning = delta?.reasoning_content ?? delta?.reasoning
  if (reasoning) events.push({ type: 'reasoning', text: reasoning })
  if (delta?.content) events.push({ type: 'content', text: delta.content })
  return events
}
