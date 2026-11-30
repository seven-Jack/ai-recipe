// 极简 Markdown 子集,只产出数据结构,由 React 渲染,从不使用 innerHTML。

export type InlineToken =
  | { type: 'text'; text: string }
  | { type: 'bold'; text: string }
  | { type: 'code'; text: string }
  | { type: 'recipe'; name: string }

const INLINE = /(\*\*[^*\n]+\*\*|`[^`\n]+`|\[\[[^\]\n]{1,40}\]\])/g

export function tokenizeInline(text: string): InlineToken[] {
  const out: InlineToken[] = []
  let last = 0
  for (const m of text.matchAll(INLINE)) {
    const i = m.index ?? 0
    if (i > last) out.push({ type: 'text', text: text.slice(last, i) })
    const raw = m[0]
    if (raw.startsWith('**')) out.push({ type: 'bold', text: raw.slice(2, -2) })
    else if (raw.startsWith('`')) out.push({ type: 'code', text: raw.slice(1, -1) })
    else out.push({ type: 'recipe', name: raw.slice(2, -2).trim() })
    last = i + raw.length
  }
  if (last < text.length) out.push({ type: 'text', text: text.slice(last) })
  return out
}

export type MdBlock =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }

export function parseMarkdown(src: string): MdBlock[] {
  const blocks: MdBlock[] = []
  let para: string[] = []
  const flush = () => {
    if (para.length) blocks.push({ type: 'p', text: para.join('\n') })
    para = []
  }
  for (const raw of src.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      flush()
      continue
    }
    const h = /^\s{0,3}#{1,6}\s+(.*)$/.exec(line)
    const ul = /^\s*[-*•]\s+(.*)$/.exec(line)
    const ol = /^\s*\d+[.)、]\s+(.*)$/.exec(line)
    if (h) {
      flush()
      blocks.push({ type: 'h', text: h[1]! })
    } else if (ul || ol) {
      flush()
      const type = ul ? 'ul' : 'ol'
      const text = (ul ?? ol)![1]!
      const prev = blocks.at(-1)
      if (prev && prev.type === type) prev.items.push(text)
      else blocks.push({ type, items: [text] })
    } else {
      para.push(line.trim())
    }
  }
  flush()
  return blocks
}
