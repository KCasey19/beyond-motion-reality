import { Motion, type Frame } from 'beyond-reality-online'
import { useState, useEffect, type ComponentType } from 'react'
import {
  AlarmClock,
  AppWindow,
  BookOpen,
  Box,
  Calculator,
  CodeXml,
  FilePenLine,
  Gamepad2,
  Hand,
  Headphones,
  Keyboard,
  LayoutGrid,
  MousePointer2,
  PanelTop,
  Radio,
  ScanLine,
  Settings2,
  SlidersHorizontal,
  Sparkles,
  UserRound,
  WandSparkles,
  Waypoints,
  type LucideIcon,
} from 'lucide-react'
export const apps = {
  profile: ['個人檔案', 'Profile', UserRound],
  music: ['音樂播放器', 'Music', Headphones],
  notes: ['記事簿', 'Notes', FilePenLine],
  clock: ['時鐘', 'Clock', AlarmClock],
  calc: ['計算機', 'Calculator', Calculator],
  keys: ['虛擬鍵盤', 'Keyboard', Keyboard],
  cube: ['立體模型', '3D Viewer', Box],
  game: ['光點挑戰', 'Orbit Tap', Gamepad2],
  custom: ['自訂應用程式', 'My apps', AppWindow],
  studio: ['手勢編輯器', 'Studio', WandSparkles],
  lab: ['追蹤測試', 'Playground', ScanLine],
  guide: ['操作教學', 'Controls', Hand],
  docs: ['快速入門', 'Quick start', BookOpen],
  api: ['開發介面', 'API', CodeXml],
  examples: ['程式範例', 'Examples', Waypoints],
  settings: ['控制設定', 'Controls', SlidersHorizontal],
  view: ['鏡頭顯示', 'Camera view', PanelTop],
  about: ['關於 BRO', 'About', Radio],
} satisfies Record<string, [string, string, LucideIcon]>
export type Key = keyof typeof apps
export const groups: [string, string, LucideIcon, Key[]][] = [
  ['我的空間', 'MY SPACE', UserRound, ['profile', 'custom', 'about']],
  ['應用程式', 'APPLICATIONS', LayoutGrid, ['music', 'notes', 'clock', 'calc', 'keys']],
  ['遊樂場', 'PLAYGROUND', Gamepad2, ['cube', 'game', 'custom']],
  ['手勢工作室', 'GESTURES', Hand, ['guide', 'lab', 'studio']],
  ['開發者文件', 'DEVELOPERS', CodeXml, ['docs', 'api', 'examples']],
  ['系統設定', 'SYSTEM', Settings2, ['settings', 'view', 'about']],
]
export const controls = [
  ['手動', MousePointer2],
  ['手勢', Hand],
  ['自動', Sparkles],
  ['並用', LayoutGrid],
] satisfies [string, LucideIcon][]
export const motion = new Motion()
export let frame: Frame = { hands: [], time: 0, aspect: 1 }
export let fps = 0,
  gesture = '—'
export function clearFrame() {
  frame = { hands: [], time: 0, aspect: 1 }
  fps = 0
  gesture = '—'
}
let currentInput = () => false
export function setInputGate(fn: () => boolean) {
  currentInput = fn
}
export function handInput() {
  return currentInput()
}
motion.on('frame', (f) => {
  const elapsed = f.time - frame.time
  fps = elapsed > 0 ? 0.85 * fps + (0.15 * 1000) / elapsed : 0
  frame = f
  if (!f.hands.length) gesture = '—'
})
for (const g of [
  'pinch',
  'openPalm',
  'point',
  'drag',
  'dwell',
  'twoFingers',
  'swipeDown',
  'swipeLeft',
  'swipeRight',
  'zoom',
  'rotate',
  'fist',
]) {
  motion.on(g, (e) => {
    if (e.primary) gesture = g
  })
}
export type State = {
  category: (index: number) => void
  open: (key: Key) => void
  close: (key: Key) => void
  mode: number
  change: (n: number) => void
  running: boolean
  view: number
  setView: (n: number) => void
  dwell: boolean
  setDwell: (v: boolean) => void
  smooth: number
  setSmooth: (v: number) => void
  name: string
  rename: (s: string) => void
  notes: string
  write: (s: string) => void
  enabled: () => boolean
}
export const customApps = new Map<string, ComponentType>()
export function registerApp(name: string, component: ComponentType) {
  customApps.set(name, component)
}
export function useNow() {
  const [date, set] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => set(new Date()), 1000)
    return () => clearInterval(t)
  }, [])
  return date
}
export function useLocal(key: string, fallback: string): [string, (s: string) => void] {
  const [value, set] = useState(() => {
    try {
      return localStorage.getItem('bro.' + key) ?? fallback
    } catch {
      return fallback
    }
  })
  return [
    value,
    (s) => {
      set(s)
      try {
        localStorage.setItem('bro.' + key, s)
      } catch {}
    },
  ]
}
let ctx: AudioContext | undefined
export function sound(high = false) {
  if (!ctx && navigator.userActivation.isActive) ctx = new AudioContext()
  if (!ctx) return
  if (ctx.state === 'suspended') void ctx.resume()
  const c = ctx
  const osc = c.createOscillator(),
    gain = c.createGain(),
    t = c.currentTime
  osc.frequency.value = high ? 880 : 660
  gain.gain.setValueAtTime(0.042, t)
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
  osc.connect(gain).connect(c.destination)
  osc.start()
  osc.stop(t + 0.24)
}
