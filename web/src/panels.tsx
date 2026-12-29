import { useEffect, useState, useRef } from 'react'
import { Check, Video } from 'lucide-react'
import {
  matchMotion,
  sampleMotion,
  matchPose,
  pose,
  type MotionSample,
  type GestureRule,
} from 'beyond-reality-online'
import {
  apps,
  groups,
  handInput,
  controls,
  motion,
  frame,
  fps,
  gesture,
  type State,
  type Key,
} from './shared'
import { Clock, Calculator, Music, Cube, Game, Keys, Custom } from './tools'

function CameraButton({ s }: { s: State }) {
  return (
    <button className="accent" onClick={() => s.change(s.running ? 0 : 3)}>
      <Video size={17} />
      {s.running ? '停止鏡頭' : '啟用鏡頭並保留滑鼠'}
    </button>
  )
}
function Lab({ s }: { s: State }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [info, set] = useState('')
  useEffect(() => {
    const c = canvas.current!.getContext('2d')!
    c.clearRect(0, 0, 640, 360)
    if (!s.running) {
      set('鏡頭未啟用')
      return
    }
    return motion.on('frame', (f) => {
      c.clearRect(0, 0, 640, 360)
      for (const h of f.hands) {
        const p = h.landmarks
        c.strokeStyle = h.side === 'Left' ? '#67dcfb' : '#ffac39'
        c.lineWidth = 4
        for (const line of [
          [0, 1, 2, 3, 4],
          [0, 5, 6, 7, 8],
          [5, 9, 10, 11, 12],
          [9, 13, 14, 15, 16],
          [13, 17, 18, 19, 20],
          [17, 0],
        ]) {
          c.beginPath()
          for (const i of line) c.lineTo(p[i].x * 640, p[i].y * 360)
          c.stroke()
        }
        for (const a of p) {
          c.fillStyle = '#fff'
          c.beginPath()
          c.arc(a.x * 640, a.y * 360, 5, 0, 7)
          c.fill()
        }
      }
      set(
        Math.round(fps) +
          ' FPS · 最近手勢 ' +
          gesture +
          '\n' +
          (f.hands
            .map(
              (h) =>
                (h.side === 'Left' ? '左手' : '右手') +
                ' ' +
                Math.round(h.score * 100) +
                '%  x ' +
                h.index.tip.x.toFixed(2) +
                '  y ' +
                h.index.tip.y.toFixed(2),
            )
            .join('\n') || '請將手移入鏡頭'),
      )
    })
  }, [s.running])
  return (
    <>
      <canvas ref={canvas} width="640" height="360" />
      <pre>{info}</pre>
      <CameraButton s={s} />
      <p>百分比為左右手分類信心度。影像只喺裝置上處理。</p>
    </>
  )
}
let removeRule: (() => void) | undefined
let bound = ''
const fingers = ['thumb', 'index', 'middle', 'ring', 'pinky'] as const
function Studio({ s }: { s: State }) {
  const [bits, edit] = useState([false, true, false, false, true])
  const [app, choose] = useState('music'),
    [status, set] = useState(bound),
    [seconds, count] = useState(-1)
  const latest = useRef(s)
  latest.current = s
  const [pathMode, animate] = useState(false)
  function bind(rule: GestureRule) {
    removeRule?.()
    const off = motion.registerGesture('myPose', rule)
    const category = groups.findIndex((g) => g[1] === app)
    const on = motion.on('myPose', (e) => {
      if (!handInput() || !e.primary) return
      if (category >= 0) s.category(category)
      else s.open(app as Key)
    })
    removeRule = () => {
      off()
      on()
    }
    bound =
      '已綁定至「' +
      (category >= 0 ? groups[category][0] : apps[app as Key][0]) +
      '」，重新整理後清除。'
    set(bound)
  }
  useEffect(() => {
    if (seconds === -2) {
      const samples: MotionSample[] = []
      let id = -1
      const off = motion.on('frame', (f) => {
        const h = f.hands[0]
        if (!h || h.id !== id) samples.length = 0
        if (h) {
          id = h.id
          samples.push(sampleMotion(h, f))
        }
      })
      const timer = setTimeout(() => {
        try {
          if (
            !latest.current.running ||
            !samples.length ||
            performance.now() - samples.at(-1)!.time > 400 ||
            samples.at(-1)!.time - samples[0].time < 800
          )
            throw Error()
          bind(matchMotion(samples))
        } catch {
          set('請保持手掌喺鏡頭內，移動距離大一點，再試一次。')
        }
        count(-1)
      }, 1350)
      return () => {
        off()
        clearTimeout(timer)
      }
    }
    if (seconds < 0) return
    if (seconds === 0) {
      if (pathMode) {
        count(-2)
        return
      }
      const h = frame.hands[0]
      if (!latest.current.running || !h || performance.now() - frame.time > 500)
        set('未偵測到手，請再試。')
      else bind(matchPose(pose(h, frame.aspect)))
      count(-1)
      return
    }
    const t = setTimeout(() => count(seconds - 1), 1000)
    return () => clearTimeout(t)
  }, [seconds])
  return (
    <>
      <label>
        觸發時開啟
        <select value={app} onChange={(e) => choose(e.target.value)}>
          <optgroup label="選單">
            {groups.map(([title, id]) => (
              <option key={id} value={id}>
                {title}選單
              </option>
            ))}
          </optgroup>
          <optgroup label="應用程式">
            {(Object.keys(apps) as Key[]).map((k) => (
              <option key={k} value={k}>
                {apps[k][0]}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <p>選擇要伸直嘅手指，其餘手指屈曲。</p>
      <div className="inline">
        {['拇指', '食指', '中指', '無名指', '尾指'].map((name, i) => (
          <button
            className="finger"
            aria-pressed={bits[i]}
            key={i}
            onClick={() => edit(bits.map((b, k) => (i === k ? !b : b)))}
          >
            {name}
          </button>
        ))}
      </div>
      <button
        className="wide accent"
        onClick={() => bind((h) => fingers.every((f, i) => bits[i] === h[f].extended))}
      >
        套用手指規則
      </button>
      <p>倒數 3 秒後，擷取姿勢或錄製約 1.3 秒手掌移動。只暫存座標，唔會儲存影像。</p>
      {s.running ? (
        seconds === -1 ? (
          <div className="inline">
            <button
              onClick={() => {
                animate(false)
                count(3)
              }}
            >
              擷取姿勢
            </button>
            <button
              onClick={() => {
                animate(true)
                count(3)
              }}
            >
              錄製動作
            </button>
          </div>
        ) : (
          <button className="accent" onClick={() => count(-1)}>
            {seconds === -2 ? '錄製中，請移動手掌' : seconds + '…'} · 取消
          </button>
        )
      ) : (
        <CameraButton s={s} />
      )}
      {removeRule && (
        <button
          onClick={() => {
            removeRule?.()
            removeRule = undefined
            bound = ''
            set('已清除綁定')
          }}
        >
          清除綁定
        </button>
      )}
      <p role="status">{status}</p>
    </>
  )
}
const codes = {
  docs: `import { Motion } from 'beyond-reality-online'

const motion = new Motion()
motion.enablePointer()
startButton.onclick = () => motion.start()
stopButton.onclick = () => motion.stop()`,
  api: `motion.on('frame', ({ hands }) => {
  console.log(hands[0]?.cursor)
})

const off = motion.on('pinch:start', select)
motion.on('drag:move', move)
motion.on('pinch:end', release)
// 取消訂閱
off()`,
  examples: `motion.registerGesture('sign', hand =>
  hand.index.extended &&
  hand.pinky.extended &&
  !hand.middle.extended &&
  !hand.ring.extended
)
motion.on('sign', openMusic)
motion.sequence(
  ['openPalm', 'swipeDown'], openMenu
)`,
}
export function Content({ id, s }: { id: Key; s: State }) {
  switch (id) {
    case 'music':
      return <Music />
    case 'notes':
      return (
        <>
          <textarea
            className="note"
            aria-label="記事簿"
            placeholder="喺呢度寫低你嘅想法…"
            value={s.notes}
            onChange={(e) => s.write(e.target.value)}
          />
          <button onClick={() => s.open('keys')}>虛擬鍵盤</button> <small>本機筆記</small>
        </>
      )
    case 'keys':
      return <Keys s={s} />
    case 'clock':
      return <Clock />
    case 'calc':
      return <Calculator />
    case 'cube':
      return <Cube s={s} />
    case 'game':
      return <Game />
    case 'custom':
      return <Custom />
    case 'lab':
      return <Lab s={s} />
    case 'studio':
      return <Studio s={s} />
    case 'profile':
      return (
        <div className="center">
          <div className="avatar">{[...s.name][0] || '旅'}</div>
          <small>SKY GARDEN · LOCAL</small>
          <label>
            顯示名稱
            <input maxLength={20} value={s.name} onChange={(e) => s.rename(e.target.value)} />
          </label>
          <p>歡迎返嚟，{s.name || '旅人'}！名稱同筆記只會留喺呢個瀏覽器。</p>
        </div>
      )
    case 'settings':
      return (
        <>
          <h3>輸入方式</h3>
          <div className="grid">
            {controls.map(([title, Icon], i) => (
              <button key={i} aria-pressed={s.mode === i} onClick={() => s.change(i)}>
                <Icon size={17} />
                {title}
              </button>
            ))}
          </div>
          <p>
            {
              [
                '只用滑鼠或觸控板，鏡頭關閉。',
                '用手勢控制。按 F2 或右上角「手動」就可以關閉鏡頭。',
                '移動滑鼠時優先使用手動，停低約 1.4 秒後恢復手勢。',
                '同時接受滑鼠同手勢輸入。',
              ][s.mode]
            }
          </p>
          <label>
            游標平滑度 {Math.round(s.smooth * 100)}%
            <input
              type="range"
              min="0"
              max="90"
              value={Math.round(s.smooth * 100)}
              onChange={(e) => s.setSmooth(+e.target.value / 100)}
            />
          </label>
          <button className="wide" aria-pressed={s.dwell} onClick={() => s.setDwell(!s.dwell)}>
            停留點擊 · {s.dwell ? '開' : '關'}
          </button>
          <button className="wide" onClick={() => s.open('view')}>
            鏡頭顯示設定
          </button>
        </>
      )
    case 'view':
      return (
        <>
          <p>所有模式都喺本機進行追蹤。隱藏畫面唔會關閉鏡頭。</p>
          {['全螢幕實景背景', '隱藏畫面', '右下角預覽'].map((n, i) => (
            <button
              key={i}
              className="wide"
              aria-pressed={i === s.view}
              onClick={() => s.setView(i)}
            >
              {s.view === i && <Check size={16} />}
              {n}
            </button>
          ))}
          <CameraButton s={s} />
        </>
      )
    case 'guide':
      return (
        <>
          <p>用滑鼠點擊，或者啟用鏡頭，將整隻手放入畫面。</p>
          {[
            ['食指指向', '移動游標'],
            ['拇指及食指捏合再放開', '點擊'],
            ['保持捏合，移動標題列', '拖動視窗'],
            ['張開手掌或雙指向下掃', '開啟選單'],
            ['握拳', '收起選單'],
            ['張開手掌左右掃', '切換分類'],
            ['Space ／ F2', '切換選單 ／ 關鏡頭'],
          ].map(([n, v]) => (
            <div className="line" key={n}>
              {n}
              <b>{v}</b>
            </div>
          ))}
          <button className="wide" onClick={() => s.open('lab')}>
            試用追蹤測試
          </button>
        </>
      )
    case 'about':
      return (
        <div className="center">
          <h1>BRO</h1>
          <small>BEYOND REALITY ONLINE　0.1.0</small>
          <p>
            浮空庭園係一個使用 BRO 手勢函式庫嘅互動桌面。只需一個瀏覽器同攝影機，就可以喺空中操作。
          </p>
          <button onClick={() => s.open('guide')}>操作教學</button>
          <button onClick={() => s.open('docs')}>開發者入門</button>
          <small>MIT · MediaPipe Hand Landmarker</small>
        </div>
      )
    default:
      return (
        <>
          <p>
            {id === 'docs'
              ? '透過本機套件安裝 BRO，執行 npx bro-assets public/bro 複製模型。使用 localhost 或 HTTPS。'
              : id === 'api'
                ? '座標由左上角 (0, 0) 到右下角 (1, 1)。連續手勢支援 start、move、end 事件。'
                : '你可以用規則或組合手勢開啟自己設計嘅選單。'}
          </p>
          <pre>{codes[id]}</pre>
          <button onClick={() => s.open('studio')}>試用手勢編輯器</button>
        </>
      )
  }
}
