import { useState } from 'react'
import { Empty } from '../components/bits'
import { href } from '../lib/router'
import { addCustomItem, shoppingStore, shoppingText, toast, type ShoppingItem } from '../lib/state'
import { useStore } from '../lib/store'

const ORDER: Record<ShoppingItem['kind'], number> = { main: 0, custom: 1, seasoning: 2 }

function Item({ item }: { item: ShoppingItem }) {
  const toggle = () =>
    shoppingStore.set((l) => l.map((i) => (i.id === item.id ? { ...i, checked: !i.checked } : i)))
  const remove = () => shoppingStore.set((l) => l.filter((i) => i.id !== item.id))
  return (
    <li className={item.checked ? 'is-checked' : undefined}>
      <label>
        <input type="checkbox" checked={item.checked} onChange={toggle} />
        <span>
          {item.name}
          {item.kind === 'seasoning' && <span className="badge badge--sky">调料</span>}
          {item.from.length > 0 && <small>{item.from.join('、')}</small>}
        </span>
      </label>
      <button type="button" className="icon-btn icon-btn--sm" onClick={remove} aria-label={`删除 ${item.name}`}>
        ×
      </button>
    </li>
  )
}

export function ListPage() {
  const list = useStore(shoppingStore)
  const [input, setInput] = useState('')
  const todo = list.filter((i) => !i.checked).sort((a, b) => ORDER[a.kind] - ORDER[b.kind])
  const done = list.filter((i) => i.checked)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shoppingText(list))
      toast('已复制,可以发给家人啦')
    } catch {
      toast('复制失败了,请手动选择文字')
    }
  }

  return (
    <>
      <h1 className="page-title">🛒 采购清单</h1>
      <form
        className="search"
        onSubmit={(e) => {
          e.preventDefault()
          addCustomItem(input)
          setInput('')
        }}
      >
        <input
          className="input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="手动添加,比如:牛奶"
          aria-label="添加采购项"
        />
        <button type="submit" className="btn btn--primary" disabled={!input.trim()}>
          添加
        </button>
      </form>

      {!list.length ? (
        <Empty>
          <p>清单空空的~ 在菜谱页点「加入清单」,食材就会出现在这里。</p>
          <a className="btn btn--secondary" href={href()}>
            去挑菜
          </a>
        </Empty>
      ) : (
        <>
          <p className="muted">还要买 {todo.length} 样</p>
          <ul className="checklist">
            {todo.map((i) => (
              <Item key={i.id} item={i} />
            ))}
          </ul>
          {done.length > 0 && (
            <>
              <h2 className="sub-title">已买 {done.length} 样</h2>
              <ul className="checklist">
                {done.map((i) => (
                  <Item key={i.id} item={i} />
                ))}
              </ul>
            </>
          )}
          <div className="actions">
            <button type="button" className="btn btn--secondary" onClick={() => void copy()} disabled={!todo.length}>
              📋 复制清单
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              disabled={!done.length}
              onClick={() => shoppingStore.set((l) => l.filter((i) => !i.checked))}
            >
              清除已买
            </button>
            <button
              type="button"
              className="btn btn--ghost"
              onClick={() => {
                if (window.confirm('清空整个清单?')) shoppingStore.set([])
              }}
            >
              全部清空
            </button>
          </div>
        </>
      )}
    </>
  )
}
