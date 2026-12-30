import { scenes } from './launcher'
import { tr } from './locale'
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
      {s.running
        ? tr('停止鏡頭', 'Stop camera')
        : tr('啟用鏡頭並保留滑鼠', 'Enable camera and mouse')}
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
      set(tr('鏡頭未啟用', 'Camera off'))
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
          ' FPS · ' +
          tr('最近手勢', 'Last gesture') +
          ' ' +
          gesture +
          '\n' +
          (f.hands
            .map(
              (h) =>
                (h.side === 'Left' ? tr('左手', 'Left') : tr('右手', 'Right')) +
                ' ' +
                Math.round(h.score * 100) +
                '%  x ' +
                h.index.tip.x.toFixed(2) +
                '  y ' +
                h.index.tip.y.toFixed(2),
            )
            .join('\n') || tr('請將手移入鏡頭', 'Move a hand into view')),
      )
    })
  }, [s.running])
  return (
    <>
      <canvas ref={canvas} width="640" height="360" />
      <pre>{info}</pre>
      <CameraButton s={s} />
      <p>
        {tr(
          '百分比為左右手分類信心度。影像只喺裝置上處理。',
          'Percentages show handedness confidence. Images stay on this device.',
        )}
      </p>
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
      tr('已綁定至「', 'Linked to “') +
      (category >= 0 ? groups[category][0] : apps[app as Key][0]) +
      tr('」，重新整理後清除。', '” until reload.')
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
          set(
            tr(
              '請保持手掌喺鏡頭內，移動距離大一點，再試一次。',
              'Keep your palm in frame and try a larger movement.',
            ),
          )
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
        set(tr('未偵測到手，請再試。', 'No hand detected. Try again.'))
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
        {tr('觸發時開啟', 'Open')}
        <select value={app} onChange={(e) => choose(e.target.value)}>
          <optgroup label={tr('選單', 'Menu')}>
            {groups.map(([title, id]) => (
              <option key={id} value={id}>
                {title}
                {tr('選單', 'Menu')}
              </option>
            ))}
          </optgroup>
          <optgroup label={tr('應用程式', 'Applications')}>
            {(Object.keys(apps) as Key[]).map((k) => (
              <option key={k} value={k}>
                {apps[k][0]}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <p>
        {tr('選擇要伸直嘅手指，其餘手指屈曲。', 'Choose which fingers to extend. Curl the others.')}
      </p>
      <div className="inline">
        {[
          tr('拇指', 'Thumb'),
          tr('食指', 'Index'),
          tr('中指', 'Middle'),
          tr('無名指', 'Ring'),
          tr('尾指', 'Pinky'),
        ].map((name, i) => (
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
        {tr('套用手指規則', 'Apply finger rule')}
      </button>
      <p>
        {tr(
          '倒數 3 秒後，擷取姿勢或錄製約 1.3 秒手掌移動。只暫存座標，唔會儲存影像。',
          'After a 3-second countdown, capture a pose or 1.3 seconds of motion. Only coordinates are held in memory.',
        )}
      </p>
      {s.running ? (
        seconds === -1 ? (
          <div className="inline">
            <button
              onClick={() => {
                animate(false)
                count(3)
              }}
            >
              {tr('擷取姿勢', 'Capture pose')}
            </button>
            <button
              onClick={() => {
                animate(true)
                count(3)
              }}
            >
              {tr('錄製動作', 'Record motion')}
            </button>
          </div>
        ) : (
          <button className="accent" onClick={() => count(-1)}>
            {seconds === -2 ? tr('錄製中，請移動手掌', 'Recording, move your palm') : seconds + '…'}{' '}
            · {tr('取消', 'Cancel')}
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
            set(tr('已清除綁定', 'Binding removed'))
          }}
        >
          {tr('清除綁定', 'Clear binding')}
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
// Unsubscribe
off()`,
  examples: `import { SpatialMenu } from 'beyond-reality-online'

const menu = new SpatialMenu({
  items: [{ id: 'music', label: 'Music' }],
  onSelect: item => console.log(item.id)
})
menu.bind(motion)
menu.open()`,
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
            aria-label={tr('記事簿', 'Notes')}
            placeholder={tr('喺呢度寫低你嘅想法…', 'Write a note…')}
            value={s.notes}
            onChange={(e) => s.write(e.target.value)}
          />
          <button onClick={() => s.open('keys')}>{tr('虛擬鍵盤', 'Keyboard')}</button>{' '}
          <small>{tr('本機筆記', 'Local notes')}</small>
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
          <div className="avatar">{[...s.name][0] || tr('旅', 'T')}</div>
          <small>BRO · LOCAL</small>
          <label>
            {tr('顯示名稱', 'Name')}
            <input maxLength={20} value={s.name} onChange={(e) => s.rename(e.target.value)} />
          </label>
          <p>
            {tr('歡迎返嚟，', 'Welcome back, ')}
            {s.name || tr('旅人', 'Traveler')}
            {tr('！名稱同筆記只會留喺呢個瀏覽器。', '! Your name and notes stay in this browser.')}
          </p>
        </div>
      )
    case 'settings':
      return (
        <>
          <h3>{tr('輸入方式', 'Input mode')}</h3>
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
                tr('只用滑鼠或觸控板，鏡頭關閉。', 'Use a mouse or trackpad. Camera off.'),
                tr(
                  '用手勢控制。按 F2 或右上角「手動」就可以關閉鏡頭。',
                  'Use gestures. Press F2 or Mouse to stop the camera.',
                ),
                tr(
                  '移動滑鼠時優先使用手動，停低約 1.4 秒後恢復手勢。',
                  'Mouse movement pauses gestures for 1.4 seconds.',
                ),
                tr('同時接受滑鼠同手勢輸入。', 'Use mouse and gestures together.'),
              ][s.mode]
            }
          </p>
          <label>
            {tr('游標平滑度', 'Smoothing')} {Math.round(s.smooth * 100)}%
            <input
              type="range"
              min="0"
              max="90"
              value={Math.round(s.smooth * 100)}
              onChange={(e) => s.setSmooth(+e.target.value / 100)}
            />
          </label>
          <button className="wide" aria-pressed={s.dwell} onClick={() => s.setDwell(!s.dwell)}>
            {tr('停留點擊', 'Dwell click')} · {s.dwell ? tr('開', 'On') : tr('關', 'Off')}
          </button>
          <button className="wide" aria-pressed={s.hud} onClick={() => s.pin(!s.hud)}>
            {tr('固定顯示工具列', 'Pin toolbars')} · {s.hud ? tr('開', 'On') : tr('關', 'Off')}
          </button>
          <button className="wide" aria-pressed={s.audio} onClick={() => s.mute(!s.audio)}>
            {tr('選單音效', 'Menu sounds')} · {s.audio ? tr('開', 'On') : tr('關', 'Off')}
          </button>
          <p>
            {tr(
              '游標移到畫面最頂或最底，或者輕按空白位置，就可以顯示工具列。',
              'To show the toolbars, move to the top or bottom edge, or tap the empty desktop.',
            )}
          </p>
          <h3>{tr('桌面背景', 'Background')}</h3>
          <div className="grid">
            {scenes().map((label, i) => (
              <button key={i} aria-pressed={i === s.scene} onClick={() => s.backdrop(i)}>
                {label}
              </button>
            ))}
          </div>
          <button className="wide" onClick={() => s.open('view')}>
            {tr('鏡頭顯示設定', 'Camera display')}
          </button>
        </>
      )
    case 'view':
      return (
        <>
          <p>
            {tr(
              '所有模式都喺本機進行追蹤。隱藏畫面唔會關閉鏡頭。',
              'Tracking runs locally. Hiding the preview keeps the camera active.',
            )}
          </p>
          {[
            tr('全螢幕實景背景', 'Camera background'),
            tr('隱藏畫面', 'Hidden'),
            tr('右下角預覽', 'Corner preview'),
          ].map((n, i) => (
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
          <p>
            {tr(
              '用滑鼠點擊，或者啟用鏡頭，將整隻手放入畫面。',
              'Click with a mouse or enable the camera and show your whole hand.',
            )}
          </p>
          {[
            [tr('食指指向', 'Point'), tr('移動游標', 'Move cursor')],
            [tr('拇指及食指捏合再放開', 'Pinch and release'), tr('點擊', 'Click')],
            [tr('保持捏合，移動標題列', 'Pinch a title bar'), tr('拖動視窗', 'Drag window')],
            [
              tr('食指中指並攏向下掃', 'Two fingers together, swipe down'),
              tr('開啟選單', 'Open menu'),
            ],
            [tr('停留 0.4 秒', 'Hover 0.4 seconds'), tr('展開選項', 'Expand')],
            [tr('張開單掌左右橫掃', 'Swipe one palm sideways'), tr('收起選單', 'Hide menu')],
            [tr('捏住圓形圖示拖動', 'Drag a round icon'), tr('移動選單', 'Move menu')],
            [tr('雙掌開合 ／ 滾輪', 'Two palms / wheel'), tr('縮放選單', 'Zoom menu')],
            ['Space / F2', tr('切換選單 ／ 關鏡頭', 'Menu / stop camera')],
          ].map(([n, v]) => (
            <div className="line" key={n}>
              {n}
              <b>{v}</b>
            </div>
          ))}
          <button className="wide" onClick={s.replay}>
            {tr('重播教學', 'Replay tutorial')}
          </button>
          <button className="wide" onClick={() => s.open('lab')}>
            {tr('試用追蹤測試', 'Open tracking lab')}
          </button>
        </>
      )
    case 'about':
      return (
        <div className="center">
          <h1>BRO</h1>
          <small>BEYOND REALITY ONLINE　0.2.0</small>
          <p>
            {tr(
              '呢個互動桌面使用 BRO 手勢函式庫。只需一個瀏覽器同攝影機，就可以喺空中操作。',
              'This interactive desktop is built with BRO. Control it with hand gestures using a browser and webcam.',
            )}
          </p>
          <button onClick={() => s.open('guide')}>{tr('操作教學', 'Gesture guide')}</button>
          <button onClick={() => s.open('docs')}>{tr('開發者入門', 'Developer guide')}</button>
          <small>MIT · MediaPipe Hand Landmarker</small>
        </div>
      )
    default:
      return (
        <>
          <p>
            {id === 'docs'
              ? tr(
                  '透過本機套件安裝 BRO，執行 npx bro-assets public/bro 複製模型。使用 localhost 或 HTTPS。',
                  'Install the local BRO package. Run npx bro-assets public/bro to copy the model. Use localhost or HTTPS.',
                )
              : id === 'api'
                ? tr(
                    '座標由左上角 (0, 0) 到右下角 (1, 1)。連續手勢支援 start、move、end 事件。',
                    'Coordinates run from top left (0, 0) to bottom right (1, 1). Continuous gestures emit start, move and end.',
                  )
                : tr(
                    '你可以用規則或組合手勢開啟自己設計嘅選單。',
                    'Use custom rules or gesture sequences to open your own menus.',
                  )}
          </p>
          <pre>{codes[id]}</pre>
          <button onClick={() => s.open('studio')}>
            {tr('試用手勢編輯器', 'Open gesture editor')}
          </button>
        </>
      )
  }
}
