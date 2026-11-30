// 从步骤文字里找出时长,给烹饪模式的一键计时用。

export interface Duration {
  seconds: number
  label: string
}

const CN: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }

/** 支持阿拉伯数字、1~99 的中文数字和"半"。 */
export function parseNumber(s: string): number | null {
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s)
  if (s === '半') return 0.5
  const m = /^([一二两三四五六七八九])?(十)?([一二三四五六七八九])?$/.exec(s)
  if (!m || (!m[1] && !m[2] && !m[3])) return null
  if (!m[2]) return m[3] ? null : CN[m[1]!]!
  return (m[1] ? CN[m[1]]! : 1) * 10 + (m[3] ? CN[m[3]]! : 0)
}

const NUM = '(\\d+(?:\\.\\d+)?|[一二两三四五六七八九十]{1,3}|半)'
const DURATION = new RegExp(
  `(?<![几数多\\d.])${NUM}(?:\\s*[-~～到至]\\s*${NUM})?\\s*(个)?\\s*(半)?\\s*(小时|分钟|分鐘|秒钟|秒|min(?:ute)?s?|hours?|hrs?|h|sec(?:ond)?s?|s)(?![a-zA-Z])`,
  'gi',
)

function unitSeconds(unit: string): number {
  const u = unit.toLowerCase()
  if (u === '小时' || u.startsWith('h')) return 3600
  if (u.startsWith('分') || u.startsWith('min')) return 60
  return 1
}

/** 返回出现的时长(去重,按出现顺序)。范围取下限,标签保留原文。 */
export function parseDurations(text: string): Duration[] {
  const out: Duration[] = []
  for (const m of text.matchAll(DURATION)) {
    const base = parseNumber(m[1]!)
    if (base == null) continue
    const value = base + (m[4] ? 0.5 : 0)
    const seconds = Math.round(value * unitSeconds(m[5]!))
    if (seconds < 5 || seconds > 24 * 3600) continue
    if (out.some((d) => d.seconds === seconds)) continue
    out.push({ seconds, label: m[0].replace(/\s+/g, ' ').trim() })
  }
  return out
}

export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.round(totalSeconds))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h ? `${h}:${pad(m)}:${pad(sec)}` : `${m}:${pad(sec)}`
}
