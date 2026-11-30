import { Fragment, useContext } from 'react'
import { DbContext } from '../lib/data'
import { findRecipe } from '../lib/db'
import { parseMarkdown, tokenizeInline } from '../lib/inline'
import { href } from '../lib/router'
import type { Block } from '../lib/types'

/** 行内文本:加粗、`中间产物`、[[菜名]]。菜库里没有的菜名会被明确标出来。 */
export function Inline({ text }: { text: string }) {
  const db = useContext(DbContext)
  return (
    <>
      {tokenizeInline(text).map((t, i) => {
        switch (t.type) {
          case 'text':
            return <Fragment key={i}>{t.text}</Fragment>
          case 'bold':
            return <strong key={i}>{t.text}</strong>
          case 'code':
            return (
              <span key={i} className="tag">
                {t.text}
              </span>
            )
          case 'recipe': {
            const r = db ? findRecipe(db, t.name) : undefined
            return r ? (
              <a key={i} className="recipe-link" href={href('recipe', r.id)}>
                🍽 {r.name}
              </a>
            ) : (
              <span key={i} className="recipe-missing" title="菜库里没有这道菜,可能是 AI 编的">
                {t.name}(菜库里没有)
              </span>
            )
          }
        }
      })}
    </>
  )
}

/** AI 回复用的 Markdown 子集。 */
export function Markdown({ text }: { text: string }) {
  return (
    <div className="md">
      {parseMarkdown(text).map((b, i) => {
        if (b.type === 'h')
          return (
            <h4 key={i}>
              <Inline text={b.text} />
            </h4>
          )
        if (b.type === 'p')
          return (
            <p key={i}>
              <Inline text={b.text} />
            </p>
          )
        const List = b.type === 'ul' ? 'ul' : 'ol'
        return (
          <List key={i}>
            {b.items.map((item, j) => (
              <li key={j}>
                <Inline text={item} />
              </li>
            ))}
          </List>
        )
      })}
    </div>
  )
}

/** 菜谱里"用量""小贴士"的展示块,连续的列表项合成一个列表。 */
export function Blocks({ blocks }: { blocks: Block[] }) {
  const groups: (Block | Block[])[] = []
  for (const b of blocks) {
    const last = groups.at(-1)
    if (b.type === 'li' && Array.isArray(last)) last.push(b)
    else groups.push(b.type === 'li' ? [b] : b)
  }
  return (
    <div className="blocks">
      {groups.map((g, i) =>
        Array.isArray(g) ? (
          <ul key={i}>
            {g.map((b, j) => (
              <li key={j} className={b.level ? `lvl-${b.level}` : undefined}>
                <Inline text={b.text} />
              </li>
            ))}
          </ul>
        ) : g.type === 'h' ? (
          <h3 key={i}>{g.text}</h3>
        ) : (
          <p key={i}>
            <Inline text={g.text} />
          </p>
        ),
      )}
    </div>
  )
}
