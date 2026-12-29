import { tr } from './locale'
import { useEffect, useRef, useState } from 'react'
import { Music2, Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { customApps, motion, registerApp, useNow, type State } from './shared'

export function Clock() {
  const d = useNow()
  return (
    <div className="center">
      <div className="dial">
        {[...Array(12)].map((_, i) => (
          <i key={i} style={{ transform: 'rotate(' + i * 30 + 'deg)' }} />
        ))}
        {[d.getHours() * 30 + d.getMinutes() / 2, d.getMinutes() * 6, d.getSeconds() * 6].map(
          (a, i) => (
            <b key={i} style={{ transform: 'rotate(' + a + 'deg)' }} />
          ),
        )}
      </div>
      <h1>{d.toTimeString().slice(0, 8)}</h1>
      {d.toLocaleDateString(tr('zh-HK', 'en-US'), { dateStyle: 'full' })}
    </div>
  )
}
export function Calculator() {
  const [display, set] = useState('0'),
    [base, b] = useState<number | null>(null),
    [op, o] = useState(''),
    [fresh, f] = useState(true)
  function press(key: string) {
    if (key === 'AC') {
      set('0')
      b(null)
      o('')
      f(true)
      return
    }
    const n = Number(display)
    if (!Number.isFinite(n)) return
    if (key === '⌫') {
      set(
        display.length > 1 && display !== '-0' && display.slice(0, -1) !== '-'
          ? display.slice(0, -1)
          : '0',
      )
      return
    }
    if (key === '±' || key === '%') {
      set(String(key === '±' ? -n : n / 100))
      return
    }
    if ('+-×÷='.includes(key)) {
      if (fresh && op && key !== '=') {
        o(key)
        return
      }
      const result =
        base === null
          ? n
          : op === '+'
            ? base + n
            : op === '-'
              ? base - n
              : op === '×'
                ? base * n
                : base / n
      const v = Number(result.toPrecision(12))
      set(Number.isFinite(v) ? String(v) : 'Error')
      b(key === '=' ? null : v)
      o(key === '=' ? '' : key)
      f(true)
      return
    }
    let s = fresh ? '0' : display
    if ((key === '.' && s.includes('.')) || s.length >= 14) return
    set((s === '0' && key !== '.' ? '' : s) + key)
    f(false)
  }
  return (
    <>
      <div className="result">
        {op} {display}
      </div>
      <div className="grid calc">
        {['AC', '±', '%', '÷', ...'789×456-123+0.⌫='].map((k) => (
          <button key={k} onClick={() => press(k)}>
            {k}
          </button>
        ))}
      </div>
    </>
  )
}
export function Keys({ s }: { s: State }) {
  return (
    <>
      <p>{tr('輸入內容會同步到記事簿。', 'Text syncs to Notes.')}</p>
      <textarea rows={3} value={s.notes} onChange={(e) => s.write(e.target.value)} />
      {['1234567890', 'QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM,.'].map((line) => (
        <div className="keys" key={line}>
          {[...line].map((k) => (
            <button key={k} onClick={() => s.write(s.notes + k)}>
              {k}
            </button>
          ))}
        </div>
      ))}
      <div className="keys">
        <button onClick={() => s.write(s.notes + ' ')}>{tr('空格', 'Space')}</button>
        <button onClick={() => s.write(s.notes + '\n')}>{tr('換行', 'Enter')}</button>
        <button onClick={() => s.write([...s.notes].slice(0, -1).join(''))}>
          {tr('刪除', 'Delete')}
        </button>
      </div>
    </>
  )
}
const songs = [
  [tr('雲海漫步', 'Cloud Walk'), [60, 67, 72, 76, 74, 67, 64, 62, 57, 64, 69, 72, 71, 67, 64, 67]],
  [tr('晨光', 'First Light'), [65, 69, 72, 79, 76, 72, 69, 64, 62, 65, 69, 76, 72, 69, 67, 64]],
  [tr('微風', 'Breeze'), [62, 69, 76, 74, 69, 66, 64, 57, 59, 66, 73, 71, 69, 64, 62, 57]],
] as const
export function Music() {
  const [index, next] = useState(0),
    [play, toggle] = useState(false),
    [beat, set] = useState(0),
    [url, local] = useState('')
  const file = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!play) return
    const c = new AudioContext()
    let i = 0
    const note = () => {
      const t = c.currentTime
      const wave = c.createOscillator(),
        g = c.createGain()
      wave.frequency.value = 440 * 2 ** ((songs[index][1][i] - 69) / 12)
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.12, t + 0.035)
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.9)
      wave.connect(g).connect(c.destination)
      wave.start()
      wave.stop(t + 2)
      set(i)
      i = (i + 1) % 16
    }
    note()
    const interval = setInterval(note, 410 + index * 65)
    return () => {
      clearInterval(interval)
      void c.close()
    }
  }, [index, play])
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url)
    },
    [url],
  )
  return (
    <div className="center">
      <div className="cover">
        <Music2 size={52} />
      </div>
      {url ? (
        <>
          <audio controls src={url} />
          <button onClick={() => local('')}>{tr('返回內置曲目', 'Built-in tracks')}</button>
        </>
      ) : (
        <>
          <h2>{songs[index][0]}</h2>
          <small>SKY GARDEN · 0{index + 1} / 03</small>
          <progress value={beat + 1} max={16} />
          <div className="inline">
            <button className="accent" onClick={() => toggle(!play)}>
              {play ? <Pause /> : <Play />}
              {play ? tr('暫停', 'Pause') : tr('播放', 'Play')}
            </button>
            <button
              onClick={() => {
                next((index + 1) % 3)
                set(0)
              }}
            >
              <SkipForward />
              {tr('下一首', 'Next')}
            </button>
          </div>
        </>
      )}
      <button onClick={() => file.current?.click()}>
        {tr('從裝置選取音樂', 'Choose local audio')}
      </button>
      <input
        type="file"
        hidden
        accept="audio/*"
        ref={file}
        onChange={(e) => {
          const f = e.currentTarget.files?.[0]
          if (f) {
            toggle(false)
            local(URL.createObjectURL(f))
          }
          e.currentTarget.value = ''
        }}
      />
    </div>
  )
}
export function Cube({ s }: { s: State }) {
  const [angle, turn] = useState(-30),
    [size, scale] = useState(1)
  const origin = useRef({ a: 0, z: 1 }),
    drag = useRef<number | null>(null)
  useEffect(() => {
    const off = [
      motion.on('zoom', () => (origin.current.z = size)),
      motion.on('zoom:move', (e) => {
        if (s.enabled()) scale(Math.min(1.6, Math.max(0.4, origin.current.z * e.value)))
      }),
      motion.on('openPalm', () => (origin.current.a = angle)),
      motion.on('rotate:move', (e) => {
        if (e.primary && s.enabled()) turn(origin.current.a + (e.value * 180) / Math.PI)
      }),
    ]
    return () => off.forEach((fn) => fn())
  })
  return (
    <>
      <div
        className="scene"
        data-bro=""
        onPointerDown={(e) => {
          drag.current = e.clientX - angle
          if (e.isTrusted) e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          if (drag.current !== null) turn(e.clientX - drag.current)
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <div
          className="cube"
          style={{ transform: 'scale(' + size + ') rotateX(-22deg) rotateY(' + angle + 'deg)' }}
        >
          {['Y0', 'Y90', 'Y180', 'Y270', 'X90', 'X-90'].map((a, i) => (
            <div
              key={a}
              style={{ transform: 'rotate' + a[0] + '(' + a.slice(1) + 'deg) translateZ(50px)' }}
            >
              {i + 1}
            </div>
          ))}
        </div>
      </div>
      <p>
        {tr(
          '拖動或轉動手掌來旋轉。張開兩隻手掌，拉開或靠近來縮放。',
          'Drag or rotate your palm to turn. Spread or bring two open palms together to zoom.',
        )}
      </p>
      <div className="inline">
        <button onClick={() => scale(Math.max(0.4, size - 0.15))}>{tr('縮小', 'Zoom out')}</button>
        <button
          onClick={() => {
            turn(-30)
            scale(1)
          }}
        >
          <RotateCcw size={16} />
          {tr('重設', 'Reset')}
        </button>
        <button onClick={() => scale(Math.min(1.6, size + 0.15))}>{tr('放大', 'Zoom in')}</button>
      </div>
    </>
  )
}
export function Game() {
  const [time, set] = useState(0),
    [score, add] = useState(0),
    [p, pos] = useState([45, 46])
  const timer = useRef(0)
  useEffect(() => () => clearInterval(timer.current), [])
  function start() {
    add(0)
    set(20)
    const end = Date.now() + 20000
    timer.current = window.setInterval(() => {
      const n = Math.ceil((end - Date.now()) / 1000)
      set(Math.max(n, 0))
      if (n <= 0) clearInterval(timer.current)
    }, 200)
  }
  return (
    <>
      <p>
        {tr(
          '用滑鼠或捏合點擊光點，挑戰 20 秒最高分！',
          'Click or pinch the glowing target. Score as many as you can in 20 seconds!',
        )}
      </p>
      <h3>
        {tr('得分', 'Score')} {score}　／　{tr('剩餘', 'Time')} {time} {tr('秒', 'sec')}
      </h3>
      <div className="arena">
        {time ? (
          <button
            aria-label={tr('光點', 'Target')}
            style={{ left: p[0] + '%', top: p[1] + '%' }}
            onClick={() => {
              add(score + 1)
              pos([Math.random() * 75, Math.random() * 70])
            }}
          />
        ) : (
          <button className="accent" onClick={start}>
            {tr('開始挑戰', 'Start')}
          </button>
        )}
      </div>
    </>
  )
}
function Counter() {
  const [n, number] = useState(0)
  return (
    <div className="center">
      <h1>{n}</h1>
      <button onClick={() => number(n + 1)}>{tr('累加', 'Increment')}</button>
      <button onClick={() => number(0)}>{tr('重設', 'Reset')}</button>
    </div>
  )
}
registerApp(tr('計數器', 'Counter'), Counter)
export function Custom() {
  const [pick, set] = useState('')
  const Component = customApps.get(pick)
  return Component ? (
    <>
      <button onClick={() => set('')}>{tr('返回清單', 'Back to apps')}</button>
      <Component />
    </>
  ) : (
    <>
      <p>{tr('已安裝嘅自訂程式', 'Installed apps')}</p>
      {[...customApps.keys()].map((k) => (
        <button className="wide" key={k} onClick={() => set(k)}>
          {k}
        </button>
      ))}
      <p>
        {tr(
          '開發者可以透過 registerApp 加入自己嘅 React 元件。',
          'Developers can add React components with registerApp.',
        )}
      </p>
    </>
  )
}
