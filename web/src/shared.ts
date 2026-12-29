import { tr, read, save, site } from './locale'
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
function labels() {
  const apps = {
    profile: [tr('個人檔案', 'Profile'), 'Profile', UserRound],
    music: [tr('音樂播放器', 'Music player'), 'Music', Headphones],
    notes: [tr('記事簿', 'Notes'), 'Notes', FilePenLine],
    clock: [tr('時鐘', 'Clock'), 'Clock', AlarmClock],
    calc: [tr('計算機', 'Calculator'), 'Calculator', Calculator],
    keys: [tr('虛擬鍵盤', 'Keyboard'), 'Keyboard', Keyboard],
    cube: [tr('立體模型', '3D viewer'), '3D Viewer', Box],
    game: [tr('光點挑戰', 'Orbit Tap'), 'Orbit Tap', Gamepad2],
    custom: [tr('自訂應用程式', 'Custom apps'), 'My apps', AppWindow],
    studio: [tr('手勢編輯器', 'Gesture editor'), 'Studio', WandSparkles],
    lab: [tr('追蹤測試', 'Tracking lab'), 'Playground', ScanLine],
    guide: [tr('操作教學', 'Gesture guide'), 'Controls', Hand],
    docs: [tr('快速入門', 'Quick start'), 'Quick start', BookOpen],
    api: [tr('開發介面', 'API reference'), 'API', CodeXml],
    examples: [tr('程式範例', 'Examples'), 'Examples', Waypoints],
    settings: [tr('控制設定', 'Input settings'), 'Controls', SlidersHorizontal],
    view: [tr('鏡頭顯示', 'Camera view'), 'Camera view', PanelTop],
    about: [tr('關於 BRO', 'About BRO'), 'About', Radio],
  } satisfies Record<string, [string, string, LucideIcon]>
  type Key = keyof typeof apps
  const groups: [string, string, LucideIcon, Key[]][] = [
    [tr('我的空間', 'My space'), 'MY SPACE', UserRound, ['profile', 'custom', 'about']],
    [
      tr('應用程式', 'Applications'),
      'APPLICATIONS',
      LayoutGrid,
      ['music', 'notes', 'clock', 'calc', 'keys'],
    ],
    [tr('遊樂場', 'Playground'), 'PLAYGROUND', Gamepad2, ['cube', 'game', 'custom']],
    [tr('手勢工作室', 'Gesture Studio'), 'GESTURES', Hand, ['guide', 'lab', 'studio']],
    [tr('開發者文件', 'Developer docs'), 'DEVELOPERS', CodeXml, ['docs', 'api', 'examples']],
    [tr('系統設定', 'Settings'), 'SYSTEM', Settings2, ['settings', 'view', 'about']],
  ]
  const controls = [
    [tr('手動', 'Mouse'), MousePointer2],
    [tr('手勢', 'Camera'), Hand],
    [tr('自動', 'Auto'), Sparkles],
    [tr('並用', 'Hybrid'), LayoutGrid],
  ] satisfies [string, LucideIcon][]
  return { apps, groups, controls }
}
export let { apps, groups, controls } = labels()
export type Key = keyof typeof apps
export function refreshLabels() {
  ;({ apps, groups, controls } = labels())
}
export const motion = new Motion({ assets: new URL('bro', site).href })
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
  const [value, set] = useState(() => read(key, fallback))
  return [
    value,
    (s) => {
      set(s)
      save(key, s)
    },
  ]
}
export function usePreference<T>(key: string, fallback: T): [T, (value: T) => void] {
  const [value, set] = useState<T>(() => {
    try {
      const saved = JSON.parse(read(key, 'null'))
      return typeof saved === typeof fallback ? saved : fallback
    } catch {
      return fallback
    }
  })
  return [
    value,
    (v) => {
      set(v)
      save(key, JSON.stringify(v))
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
