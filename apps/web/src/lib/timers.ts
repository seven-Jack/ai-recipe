import { useEffect } from 'react'
import { ding } from './sound'
import { clockStore, timersStore } from './state'
import { useStore } from './store'

/** 全局只调用一次(App):有计时在跑时每 0.5 秒走表,到点响铃。 */
export function useTimerEngine(): void {
  const running = useStore(timersStore).some((t) => !t.done)
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const now = Date.now()
      clockStore.set(now)
      const due = timersStore.get().filter((t) => !t.done && t.endsAt <= now)
      if (due.length) {
        timersStore.set((list) => list.map((t) => (due.some((d) => d.id === t.id) ? { ...t, done: true } : t)))
        ding()
      }
    }, 500)
    return () => clearInterval(id)
  }, [running])
}
