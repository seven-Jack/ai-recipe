import { readFileSync } from 'node:fs'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { describeError, streamChat } from './ai/client'
import { buildMessages, describeRecipe } from './ai/prompt'
import { retrieve } from './ai/retrieve'
import { createSseParser, parseChunk } from './ai/sse'
import { buildDb, findRecipe, imageUrls } from './db'
import { formatClock, parseDurations, parseNumber } from './durations'
import { canonical, ingredientMatches } from './ingredients'
import { parseMarkdown, tokenizeInline } from './inline'
import { parseHash } from './router'
import { matchFridge, searchRecipes } from './search'
import type { RecipeData } from './types'

const data = JSON.parse(
  readFileSync(new URL('../../../../data/recipes/recipes.json', import.meta.url), 'utf8'),
) as RecipeData
const db = buildDb(data)
const names = (rs: { name: string }[]) => rs.map((r) => r.name)
const seeded = () => {
  let s = 42
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

describe('durations', () => {
  it('解析中文与阿拉伯数字', () => {
    expect(parseNumber('3')).toBe(3)
    expect(parseNumber('十五')).toBe(15)
    expect(parseNumber('二十')).toBe(20)
    expect(parseNumber('两')).toBe(2)
    expect(parseNumber('半')).toBe(0.5)
    expect(parseNumber('十十')).toBeNull()
  })
  it('识别步骤里的时长,范围取下限', () => {
    expect(parseDurations('翻炒 20 秒,再焖 8-10 分钟')).toEqual([
      { seconds: 20, label: '20 秒' },
      { seconds: 480, label: '8-10 分钟' },
    ])
    expect(parseDurations('小火炖半小时')[0]?.seconds).toBe(1800)
    expect(parseDurations('炖一个半小时')[0]?.seconds).toBe(5400)
    expect(parseDurations('腌制 15min')[0]?.seconds).toBe(900)
    expect(parseDurations('煎 30s 后翻面')[0]?.seconds).toBe(30)
  })
  it('不把温度、成熟度和长度当成时长', () => {
    expect(parseDurations('烤箱 200°C,七分熟,切 5cm 的段')).toEqual([])
    expect(parseDurations('炒几分钟')).toEqual([])
  })
  it('格式化倒计时', () => {
    expect(formatClock(65)).toBe('1:05')
    expect(formatClock(3725)).toBe('1:02:05')
  })
})

describe('ingredients', () => {
  it('同义词归一', () => {
    expect(canonical('番茄')).toBe('西红柿')
    expect(ingredientMatches('西红柿', '番茄')).toBe(true)
    expect(ingredientMatches('猪五花肉', '五花肉')).toBe(true)
    expect(ingredientMatches('蛋', '鸡蛋')).toBe(true)
    expect(ingredientMatches('土豆', '鸡蛋')).toBe(false)
  })
})

describe('search (真实菜库)', () => {
  it('菜名完全匹配排第一', () => {
    const r = searchRecipes(db.recipes, { query: '西红柿炒鸡蛋', category: 'all', difficulty: 'all' })
    expect(r[0]?.name).toBe('西红柿炒鸡蛋')
  })
  it('按食材搜索并支持同义词', () => {
    const r = searchRecipes(db.recipes, { query: '番茄', category: 'all', difficulty: 'all' })
    expect(names(r)).toContain('西红柿炒鸡蛋')
  })
  it('多个词取交集,分类与难度可筛选', () => {
    const r = searchRecipes(db.recipes, { query: '土豆 牛肉', category: 'all', difficulty: 'all' })
    expect(r.length).toBeGreaterThan(0)
    for (const x of r) expect(JSON.stringify(x.ingredients) + x.name).toMatch(/土豆|马铃薯/)
    const easy = searchRecipes(db.recipes, { query: '', category: 'soup', difficulty: 'easy' })
    expect(easy.every((x) => x.category === 'soup' && (x.difficulty ?? 9) <= 2)).toBe(true)
  })
})

describe('fridge (真实菜库)', () => {
  it('食材齐全的菜排在前面', () => {
    const m = matchFridge(db.recipes, ['西红柿', '鸡蛋'])
    const tomato = m.find((x) => x.recipe.name === '西红柿炒鸡蛋')
    expect(tomato?.missing).toEqual([])
    expect(m[0]?.missing.length).toBe(0)
    const missing = m.map((x) => x.missing.length)
    expect([...missing].sort((a, b) => a - b)).toEqual(missing)
  })
  it('关掉"调料默认都有"后会要求调料', () => {
    const m = matchFridge(db.recipes, ['西红柿', '鸡蛋'], false)
    const tomato = m.find((x) => x.recipe.name === '西红柿炒鸡蛋')
    expect(names(tomato?.missing ?? [])).toContain('盐')
  })
  it('没有食材时不返回结果', () => {
    expect(matchFridge(db.recipes, [])).toEqual([])
  })
})

describe('db', () => {
  it('按菜名或 id 找菜,图片走固定提交的 CDN', () => {
    const r = findRecipe(db, '西红柿炒鸡蛋的做法')
    expect(r?.id).toBe('西红柿炒鸡蛋')
    const withImage = db.recipes.find((x) => x.image)!
    expect(imageUrls(db, withImage)[0]).toContain(`@${data.source.commit}/`)
  })
  it('常见食材里有鸡蛋', () => {
    expect(db.common).toContain('鸡蛋')
  })
})

describe('retrieve (真实菜库)', () => {
  it('从一句话里识别食材并召回相关菜', () => {
    const r = retrieve(db, '家里有番茄和鸡蛋,做点什么?', 12, seeded())
    expect(r.random).toBe(false)
    expect(names(r.recipes)).toContain('西红柿炒鸡蛋')
    expect(r.terms).toEqual(expect.arrayContaining(['番茄', '鸡蛋']))
  })
  it('提到菜名时该菜排第一', () => {
    expect(retrieve(db, '可乐鸡翅怎么做', 12, seeded()).recipes[0]?.name).toBe('可乐鸡翅')
  })
  it('分类线索:想喝汤', () => {
    const r = retrieve(db, '想喝点汤', 12, seeded())
    expect(r.recipes.length).toBeGreaterThan(0)
    expect(r.recipes.every((x) => x.category === 'soup')).toBe(true)
  })
  it('没有线索时随机挑家常菜', () => {
    const r = retrieve(db, '今天吃什么', 12, seeded())
    expect(r.random).toBe(true)
    expect(r.recipes).toHaveLength(12)
    expect(r.recipes.every((x) => !['drink', 'condiment', 'dessert'].includes(x.category))).toBe(true)
  })
})

describe('prompt', () => {
  const tomato = findRecipe(db, '西红柿炒鸡蛋')!
  it('上下文都在第一条 system 消息里,历史有上限', () => {
    const history = Array.from({ length: 20 }, (_, i) => ({
      role: i % 2 ? ('assistant' as const) : ('user' as const),
      content: `m${i}`,
    }))
    const msgs = buildMessages({ history, userText: '没有葱可以吗', candidates: [tomato], focus: tomato })
    expect(msgs.filter((m) => m.role === 'system')).toHaveLength(1)
    expect(msgs[0]!.content).toContain('[[西红柿炒鸡蛋]]')
    expect(msgs[0]!.content).toContain('用户正在看这道菜')
    expect(msgs.at(-1)).toEqual({ role: 'user', content: '没有葱可以吗' })
    expect(msgs.length).toBe(1 + 8 + 1)
  })
  it('菜谱上下文包含原料与步骤', () => {
    const text = describeRecipe(tomato)
    expect(text).toContain('原料')
    expect(text).toContain('1. ')
  })
})

describe('inline / markdown', () => {
  it('识别加粗、代码和菜谱引用', () => {
    expect(tokenizeInline('试试 [[西红柿炒鸡蛋]],**很简单**,用 `鸡蛋液`')).toEqual([
      { type: 'text', text: '试试 ' },
      { type: 'recipe', name: '西红柿炒鸡蛋' },
      { type: 'text', text: ',' },
      { type: 'bold', text: '很简单' },
      { type: 'text', text: ',用 ' },
      { type: 'code', text: '鸡蛋液' },
    ])
  })
  it('HTML 原样当文本,不会被解析', () => {
    expect(tokenizeInline('<img src=x onerror=alert(1)>')).toEqual([
      { type: 'text', text: '<img src=x onerror=alert(1)>' },
    ])
  })
  it('解析段落和列表', () => {
    expect(parseMarkdown('推荐:\n\n- A\n- B\n\n1. 一\n2. 二')).toEqual([
      { type: 'p', text: '推荐:' },
      { type: 'ul', items: ['A', 'B'] },
      { type: 'ol', items: ['一', '二'] },
    ])
  })
})

describe('router', () => {
  it('解析中文路径与查询参数', () => {
    const r = parseHash('#/recipe/%E8%A5%BF%E7%BA%A2%E6%9F%BF%E7%82%92%E9%B8%A1%E8%9B%8B?step=2')
    expect(r.segments).toEqual(['recipe', '西红柿炒鸡蛋'])
    expect(r.query.get('step')).toBe('2')
    expect(parseHash('').segments).toEqual([])
  })
})

describe('sse', () => {
  it('处理跨分片的行和 [DONE]', () => {
    const got: string[] = []
    const p = createSseParser((d) => got.push(d))
    p.push('data: {"a":1}\n\nda')
    p.push('ta: [DONE]\r\n')
    expect(got).toEqual(['{"a":1}', '[DONE]'])
    expect(parseChunk('[DONE]')).toBeNull()
  })
  it('区分正文与思考过程,透出错误', () => {
    expect(parseChunk('{"choices":[{"delta":{"reasoning_content":"想","content":null}}]}')).toEqual([
      { type: 'reasoning', text: '想' },
    ])
    expect(() => parseChunk('{"error":{"message":"bad key"}}')).toThrow('bad key')
  })
})

describe('streamChat', () => {
  afterEach(() => vi.unstubAllGlobals())
  const sse = (chunks: string[]) =>
    new ReadableStream<Uint8Array>({
      start(c) {
        const enc = new TextEncoder()
        for (const ch of chunks) c.enqueue(enc.encode(ch))
        c.close()
      },
    })

  it('逐段产出正文,请求带上 Key 与模型', async () => {
    const fetchMock = vi.fn(
      async () =>
        new Response(
          sse([
            'data: {"choices":[{"delta":{"content":"你"}}]}\n',
            'data: {"choices":[{"delta":{"content":"好"}}]}\n\ndata: [DONE]\n',
          ]),
          { headers: { 'content-type': 'text/event-stream' } },
        ),
    )
    vi.stubGlobal('fetch', fetchMock)
    const out: string[] = []
    for await (const e of streamChat({ baseUrl: 'https://api.example.com/v1/', apiKey: 'sk-x', model: 'm' }, []))
      out.push(e.text)
    expect(out.join('')).toBe('你好')
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('https://api.example.com/v1/chat/completions')
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-x')
    expect(JSON.parse(init.body as string)).toMatchObject({ model: 'm', stream: true })
  })

  it('HTTP 错误转成可读的提示', async () => {
    vi.stubGlobal('fetch', async () => new Response('{"error":{"message":"invalid key"}}', { status: 401 }))
    const run = async () => {
      for await (const _ of streamChat({ baseUrl: 'https://api.example.com', apiKey: 'x', model: 'm' }, [])) void _
    }
    const err = await run().catch((e: unknown) => e)
    expect(describeError(err)).toContain('API Key 无效')
    expect(describeError(err)).toContain('invalid key')
  })

  it('网络错误提示同时提到 Key 和跨域', () => {
    const msg = describeError(new TypeError('Failed to fetch'))
    expect(msg).toContain('Key')
    expect(msg).toContain('浏览器')
  })

  it('拒绝非 https 的远程地址', async () => {
    const run = async () => {
      for await (const _ of streamChat({ baseUrl: 'http://evil.example.com', apiKey: 'x', model: 'm' }, [])) void _
    }
    await expect(run()).rejects.toThrow('https://')
  })
})

describe('isAiReady', () => {
  it('远程接口必须有 Key,本机 Ollama 可以没有', async () => {
    const { isAiReady } = await import('./state')
    const base = { presetId: 'deepseek', baseUrl: 'https://api.deepseek.com', model: 'deepseek-flash', apiKey: '' }
    expect(isAiReady(base)).toBe(false)
    expect(isAiReady({ ...base, apiKey: 'sk-1' })).toBe(true)
    expect(isAiReady({ ...base, baseUrl: 'http://localhost:11434/v1' })).toBe(true)
    expect(isAiReady({ ...base, apiKey: 'sk-1', model: ' ' })).toBe(false)
  })
})
