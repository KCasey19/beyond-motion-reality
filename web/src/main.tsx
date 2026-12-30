import { tr, english, beta, site, language, setLanguage, version, read, save } from './locale'
import React, { useState, useRef, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  Home,
  Globe,
  ShieldCheck,
  Camera,
  CircleHelp,
  Compass,
  Expand,
  LayoutGrid,
  Minimize,
  MousePointer2,
  Power,
  Settings,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import {
  apps,
  clearFrame,
  refreshLabels,
  setInputGate,
  controls,
  motion,
  useLocal,
  usePreference,
  useNow,
  type Key,
  type State,
} from './shared'
import { Content } from './panels'
import '@fontsource/barlow-condensed/latin-500.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700-italic.css'
import './style.css'

import { SpatialMenu, MenuSounds } from 'beyond-reality-online'
import { scenes, menuItems, groupPaths } from './launcher'
const chimes = new MenuSounds(read('audio', 'true') !== 'false')
const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n))
function WindowPane({
  id,
  focus,
  order,
  state,
  layer,
}: {
  id: Key
  focus: () => void
  order: number
  state: State
  layer: number
}) {
  const [title, en, Icon] = apps[id]
  const el = useRef<HTMLElement>(null)
  const [xy, set] = useState(() => ({
    x: Math.max(8, (innerWidth - 400) / 2 + (order % 5) * 22),
    y: Math.max(84, (innerHeight - 460) / 2 + (order % 4) * 20),
  }))
  const moving = useRef<{ dx: number; dy: number; id: number; resize: boolean } | null>(null)
  function start(e: React.PointerEvent, resize = false) {
    if ((e.target as Element).closest('button')) return
    const r = el.current!.getBoundingClientRect()
    moving.current = {
      dx: e.clientX - (resize ? r.width : r.left),
      dy: e.clientY - (resize ? r.height : r.top),
      id: e.pointerId,
      resize,
    }
  }
  useEffect(() => {
    function move(e: PointerEvent) {
      const d = moving.current
      if (!d || d.id !== e.pointerId) return
      const elmt = el.current!
      if (d.resize) {
        elmt.style.width = clamp(e.clientX - d.dx, 320, innerWidth - xy.x - 8) + 'px'
        elmt.style.height = clamp(e.clientY - d.dy, 200, innerHeight - xy.y - 8) + 'px'
      } else
        set({
          x: clamp(e.clientX - d.dx, 0, innerWidth - elmt.offsetWidth),
          y: clamp(e.clientY - d.dy, 76, innerHeight - 118),
        })
    }
    const stop = (e: PointerEvent) => {
      if (moving.current?.id === e.pointerId) moving.current = null
    }
    const adjust = () =>
      set((p) => ({
        x: clamp(p.x, 0, innerWidth - el.current!.offsetWidth),
        y: clamp(p.y, 76, innerHeight - 130),
      }))
    addEventListener('pointermove', move)
    addEventListener('pointerup', stop)
    addEventListener('pointercancel', stop)
    addEventListener('resize', adjust)
    return () => {
      removeEventListener('pointermove', move)
      removeEventListener('pointerup', stop)
      removeEventListener('pointercancel', stop)
      removeEventListener('resize', adjust)
    }
  }, [xy])
  return (
    <section
      className="pane"
      ref={el}
      style={{ zIndex: layer + 3, left: xy.x, top: xy.y }}
      onPointerDownCapture={focus}
      aria-label={title}
    >
      <header data-bro="" onPointerDown={(e) => start(e)}>
        <Icon size={21} />
        {title}
        {!english && <small>{en}</small>}
        <button
          title={tr('關閉視窗', 'Close window')}
          aria-label={tr('關閉視窗', 'Close window')}
          onClick={() => state.close(id)}
        >
          <X size={20} />
        </button>
      </header>
      <div className="content">
        <Content id={id} s={state} />
      </div>
      <div
        className="resize"
        title={tr('拖曳調整大小', 'Drag to resize')}
        data-bro=""
        onPointerDown={(e) => start(e, true)}
      />
    </section>
  )
}

async function runTutorial() {
  if (motion.tutorialActive) return
  // The tutorial may be the first user interaction in the tab.
  const unlock = () => chimes.unlock()
  window.addEventListener('pointerdown', unlock, { once: true, capture: true })
  window.addEventListener('keydown', unlock, { once: true, capture: true })
  const result = await motion
    .startTutorial({
      gardenUrl: new URL('garden.png', site).href,
      language: english ? 'en' : 'zh',
      sound: read('lessonAudio', 'true') !== 'false',
      background: read('lessonBackground', 'garden') === 'camera' ? 'camera' : 'garden',
      onPreferences(prefs) {
        save('lessonBackground', prefs.background)
        save('lessonAudio', String(prefs.sound))
        setLanguage(prefs.language)
        refreshLabels()
      },
    })
    .finally(() => {
      window.removeEventListener('pointerdown', unlock, true)
      window.removeEventListener('keydown', unlock, true)
    })
  save('lessonSeen', 'yes')
  return result
}

function Desktop({ initial }: { initial: number }) {
  useEffect(() => {
    if (initial) void change(initial)
  }, [])
  const [menu, show] = useState(false),
    [edge, reveal] = useState(false),
    [hint, prompt] = useState(true),
    [hud, pin] = usePreference('hud', false),
    [scene, setScene] = usePreference('scene', 0),
    [wins, setWins] = useState<Key[]>([])
  const [mode, setMode] = useState(0),
    [live, setLive] = useState(false),
    [busy, setBusy] = useState(false),
    [error, report] = useState('')
  const [view, setView] = usePreference('view', 1),
    [dwell, setDwell] = usePreference('dwell', false),
    [smooth, setSmooth] = usePreference('smooth', 0.55)
  const [audio, mute] = usePreference('audio', true),
    [full, setFull] = useState(false)
  const [name, rename] = useLocal('name', tr('旅人', 'Traveler')),
    [notes, write] = useLocal('notes', '')
  const date = useNow()
  const launcher = useRef<SpatialMenu | null>(null)
  const landscape = (view === 0 && live) || scene !== 0
  const selectedScene = view === 0 && live ? 4 : scene
  const down = useRef<{ x: number; y: number } | null>(null)
  function backdrop(i: number) {
    if (i === 4) {
      setView(0)
      if (!live) open('view')
    } else {
      setScene(i)
      if (view === 0) setView(1)
    }
  }
  function home() {
    reset()
    location.hash = 'home'
    location.reload()
  }
  function toggle() {
    const m = launcher.current
    if (m?.visible) m.close()
    else m?.open()
  }
  function chooseItem(id: string) {
    launcher.current?.close()
    if (id.startsWith('scene')) backdrop(+id.slice(-1))
    else if (id === 'replay') void replay()
    else if (id === 'home') home()
    else if (id in apps) open(id as Key)
  }
  const latest = useRef(chooseItem)
  latest.current = chooseItem
  useEffect(() => {
    const m = new SpatialMenu({
      name: name || tr('旅人', 'Traveler'),
      items: menuItems(),
      sound: chimes,
      landscape,
      onSelect: (item) => latest.current(item.id),
      onVisibility: (visible) => {
        show(visible)
        prompt(false)
      },
    })
    launcher.current = m
    const timer = setTimeout(() => prompt(false), 5000)
    function nearEdge(e: PointerEvent) {
      if (motion.tutorialActive) return
      if (e.clientY < 16 || e.clientY > innerHeight - 16) reveal(true)
      else if (e.clientY > 106 && e.clientY < innerHeight - 106) reveal(false)
    }
    function unlock() {
      chimes.unlock()
    }
    addEventListener('pointermove', nearEdge)
    addEventListener('pointerdown', unlock, true)
    addEventListener('keydown', unlock, true)
    return () => {
      clearTimeout(timer)
      removeEventListener('pointermove', nearEdge)
      removeEventListener('pointerdown', unlock, true)
      removeEventListener('keydown', unlock, true)
      m.destroy()
    }
  }, [english])
  useEffect(() => {
    launcher.current?.setName(name || tr('旅人', 'Traveler'))
  }, [name])
  useEffect(() => {
    launcher.current?.setLandscape(landscape)
  }, [landscape])
  useEffect(() => {
    chimes.enabled = audio
    if (audio && navigator.userActivation?.hasBeenActive) chimes.unlock()
  }, [audio])
  const video = useRef<HTMLVideoElement>(null)
  const lastMouse = useRef(-Infinity),
    requestId = useRef(0)
  const enabled = () => live && (mode !== 2 || performance.now() - lastMouse.current > 1350)
  useEffect(() => {
    setInputGate(() => !launcher.current?.visible && enabled())
  }, [mode, live])
  function front(id: Key) {
    setWins((prev) => (prev.at(-1) === id ? prev : [...prev.filter((w) => w !== id), id]))
  }
  function open(id: Key) {
    front(id)
    launcher.current?.close()
  }
  function close(id: Key) {
    setWins((prev) => prev.filter((w) => w !== id))
  }
  async function replay() {
    if (busy || motion.tutorialActive) return
    try {
      launcher.current?.close()
      const result = await runTutorial()
      if (result === 'completed') {
        if (mode !== 3) await change(3)
        prompt(true)
        setTimeout(() => prompt(false), 5000)
      } else if (!motion.running) reset()
    } catch {
      report(tr('教學未能載入，請再試。', 'Could not load the tutorial. Please retry.'))
    }
  }
  function reset() {
    ++requestId.current
    motion.stop()
    if (video.current) video.current.srcObject = null
    clearFrame()
    setMode(0)
    setLive(false)
    setBusy(false)
  }
  function failure(err: unknown) {
    reset()
    chimes.play('invalid')
    report(
      err instanceof DOMException && err.name === 'NotAllowedError'
        ? tr(
            '未獲攝影機權限，已切回手動。請檢查瀏覽器權限。',
            'Camera access denied. Check browser permissions. Mouse mode restored.',
          )
        : tr(
            '無法啟動追蹤，已切回手動。請檢查鏡頭及本機模型。',
            'Tracking unavailable. Check your camera and model files. Mouse mode restored.',
          ),
    )
  }
  async function change(n: number) {
    save('mode', String(n))
    report('')
    if (!n) {
      reset()
      return
    }
    setMode(n)
    if (live || busy) return
    if (motion.running && video.current) {
      video.current.srcObject = motion.cameraVideo?.srcObject ?? null
      setLive(true)
      return
    }
    const v = ++requestId.current
    setBusy(true)
    try {
      await motion.start(video.current!)
      if (requestId.current === v) {
        setLive(true)
        setBusy(false)
      }
    } catch (e) {
      if (requestId.current === v) failure(e)
    }
  }
  useEffect(() => {
    motion.options.onError = failure
    function exit() {
      reset()
    }
    function fs() {
      setFull(!!document.fullscreenElement)
    }
    function input(e: PointerEvent) {
      if (e.isTrusted) lastMouse.current = performance.now()
    }
    addEventListener('pointermove', input, true)
    addEventListener('pointerdown', input, true)
    addEventListener('pagehide', exit)
    document.addEventListener('fullscreenchange', fs)
    return () => {
      motion.destroy()
      removeEventListener('pagehide', exit)
      document.removeEventListener('fullscreenchange', fs)
      removeEventListener('pointermove', input, true)
      removeEventListener('pointerdown', input, true)
    }
  }, [])
  useEffect(() => {
    motion.options.smoothing = smooth
  }, [smooth])
  useEffect(() => {
    if (live) return motion.enablePointer({ dwell, enabled })
  }, [mode, live, dwell])
  useEffect(() => launcher.current?.bind(motion, enabled), [mode, live, english])
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.defaultPrevented || e.repeat || motion.tutorialActive) return
      if (e.key === 'Tab') reveal(true)
      if (e.key === 'Escape') {
        if (menu) launcher.current?.close()
        else if (wins.length) close(wins[wins.length - 1])
        else launcher.current?.open()
      }
      if (e.key === 'F2') reset()
      if (
        e.key === ' ' &&
        !(
          e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]')
        )
      ) {
        e.preventDefault()
        toggle()
      }
    }
    function block(e: Event) {
      if (
        !motion.tutorialActive &&
        mode === 1 &&
        live &&
        e.isTrusted &&
        e.target instanceof Element &&
        !e.target.closest('.safety')
      ) {
        e.preventDefault()
        e.stopImmediatePropagation()
      }
    }
    function chime(e: Event) {
      if (
        !motion.tutorialActive &&
        audio &&
        e.target instanceof Element &&
        e.target.closest('button') &&
        !e.target.closest('.bro-menu')
      )
        chimes.play(e.target.closest('.pane header') ? 'back' : 'select')
    }
    addEventListener('keydown', key)
    document.addEventListener('click', chime, true)
    const events = ['pointerdown', 'click', 'mousedown']
    events.forEach((n) => document.addEventListener(n, block, true))
    return () => {
      removeEventListener('keydown', key)
      document.removeEventListener('click', chime, true)
      events.forEach((n) => document.removeEventListener(n, block, true))
    }
  }, [mode, live, menu, wins, audio])
  const state: State = {
    category: (index) => {
      launcher.current?.open(undefined, groupPaths[index])
    },
    open,
    close,
    mode,
    change,
    running: live,
    view,
    setView,
    dwell,
    setDwell,
    smooth,
    setSmooth,
    name,
    rename,
    notes,
    write,
    enabled: () => !menu && enabled(),
    hud,
    pin,
    scene: selectedScene,
    backdrop,
    audio,
    mute,
    replay,
  }
  return (
    <main
      className={'desktop ' + (landscape ? 'scenic' : 'paper') + (hud || edge ? ' hud' : '')}
      style={{
        backgroundImage: scene
          ? 'url("' +
            new URL(['', 'garden.png', 'castle.png', 'night.png'][scene], site).href +
            '")'
          : 'none',
      }}
      onPointerDown={(e) => {
        if (e.target !== e.currentTarget || e.button !== 0 || !e.isTrusted) return
        e.currentTarget.setPointerCapture(e.pointerId)
        down.current = { x: e.clientX, y: e.clientY }
      }}
      onPointerCancel={() => (down.current = null)}
      onPointerUp={(e) => {
        const start = down.current
        if (!start || !e.isTrusted) return
        down.current = null
        const dy = e.clientY - start.y,
          dx = Math.abs(e.clientX - start.x)
        if (dy > 54 && dy > dx * 1.2) launcher.current?.open({ x: e.clientX, y: e.clientY })
        else if (Math.abs(dy) < 8 && dx < 8) reveal((v) => !v)
      }}
    >
      <video
        ref={video}
        className={!live || view === 1 ? 'hidden' : view === 0 ? 'backdrop' : 'preview'}
        muted
        playsInline
      />
      {landscape && <div className="sky" />}
      {hint && !edge && !hud && !menu && !wins.length && (
        <div className="summon-hint">
          {mode
            ? tr(
                '食指同中指並攏，向下掃開啟選單',
                'Swipe down with two fingers together to open the menu',
              )
            : tr('向下拖曳，或按空白鍵開啟選單', 'Drag down or press Space to open the menu')}
        </div>
      )}
      <div className="topbar">
        <button
          className="brand"
          aria-label={tr('返回主選單', 'Open main menu')}
          onClick={() => launcher.current?.open()}
        >
          <svg viewBox="0 0 56 56" width="48" height="48" fill="currentColor">
            <path d="m28 1 25 25-6 6L28 13 9 32l-6-6zM12 35l6-6 10 10 10-10 6 6-16 16z" />
            <path fill="#ffab2a" d="m28 19 7 7-7 7-7-7z" />
          </svg>
          <b>BRO</b>
          <span>
            BEYOND REALITY
            <br />
            {beta ? 'ONLINE · BETA' : 'ONLINE'}
          </span>
        </button>
        <div className="actions safety">
          <button
            className="round"
            aria-label={tr('首頁', 'Home')}
            title={tr('首頁', 'Home')}
            onClick={home}
          >
            <Home size={19} />
          </button>
          <button
            className="round lang"
            onClick={() => {
              location.hash = 'desktop'
              language()
            }}
          >
            {tr('EN', '繁')}
          </button>
          <div className="mode">
            <button aria-pressed={!mode} onClick={() => change(0)}>
              <MousePointer2 size={18} />
              {tr('手動', 'Mouse')}
            </button>
            <button
              aria-pressed={!!mode}
              onClick={() => (mode ? open('settings') : change(Number(read('mode', '1')) || 1))}
            >
              <Camera size={19} />
              {mode > 1 ? controls[mode][0] : tr('手勢', 'Camera')}
            </button>
          </div>
          <button
            className="round"
            aria-label={tr('系統設定', 'Settings')}
            title={tr('系統設定', 'Settings')}
            onClick={() => open('settings')}
          >
            <Settings size={21} />
          </button>
        </div>
      </div>
      {(live || busy || error) && (
        <button
          className="notice safety"
          onClick={() => {
            reset()
            report('')
          }}
        >
          {error ? (
            <>
              {error}
              <X size={17} />
            </>
          ) : (
            <>
              <i />
              {busy
                ? tr('正在啟動鏡頭…', 'Starting camera…')
                : tr('鏡頭啟用中', 'Camera active')} ·{' '}
              {busy ? tr('取消', 'Cancel') : tr('停止', 'Stop')} <Power size={15} />
            </>
          )}
        </button>
      )}
      {wins.map((id, i) => (
        <WindowPane key={id} id={id} focus={() => front(id)} order={i} state={state} layer={i} />
      ))}
      {menu && (
        <div
          className={'veil ' + (wins.length ? 'dim' : '')}
          onClick={() => launcher.current?.close()}
        />
      )}
      <footer>
        <button className="place" title={tr('關於 BRO', 'About BRO')} onClick={() => open('about')}>
          <Compass size={36} strokeWidth={1.4} />
          <span>
            {scenes()[selectedScene]}
            <small>{version}</small>
          </span>
        </button>
        <div className="dock">
          <button
            onClick={toggle}
            aria-label={menu ? tr('隱藏主選單', 'Hide menu') : tr('開啟主選單', 'Open menu')}
          >
            <LayoutGrid size={17} />
            {menu ? tr('收起選單', 'Hide menu') : tr('主選單', 'Menu')}
            <kbd>Space</kbd>
          </button>
          <button className="safety" disabled={busy} onClick={replay}>
            <CircleHelp size={18} />
            {tr('重播教學', 'Replay tutorial')}
          </button>
        </div>
        <div className="status">
          <button
            aria-label={audio ? tr('靜音', 'Mute') : tr('開啟音效', 'Unmute')}
            onClick={() => mute(!audio)}
          >
            {audio ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            aria-label={tr('全螢幕', 'Full screen')}
            onClick={() => {
              if (full) void document.exitFullscreen()
              else
                document.documentElement
                  .requestFullscreen?.()
                  .catch(() => report(tr('此瀏覽器未能切換全螢幕', 'Full screen unavailable')))
            }}
          >
            {full ? <Minimize /> : <Expand />}
          </button>
          <button className="time" onClick={() => open('clock')}>
            {date.toTimeString().slice(0, 5)}
          </button>
        </div>
      </footer>
    </main>
  )
}
function Portal() {
  const [desktop, enter] = useState(
    () => location.hash === '#desktop' || (!location.hash && read('start', 'home') === 'desktop'),
  )
  const [input, choose] = useState(() => Number(read('mode', '0')) || 0)
  const [initial, setInitial] = useState(0)
  const [remember, setRemember] = useLocal('start', 'home')
  const [first, loading] = useState(() => read('lessonSeen', '') !== 'yes')
  const [error, setError] = useState(false)
  const [, refresh] = useState(0)
  async function tutorial() {
    if (motion.tutorialActive) return
    setError(false)
    try {
      const result = await runTutorial()
      if (result === 'completed') {
        history.replaceState(null, '', site.href)
        setInitial(3)
        enter(true)
      }
    } catch {
      setError(true)
    } finally {
      loading(false)
      refresh((n) => n + 1)
    }
  }
  useEffect(() => {
    if (first) void tutorial()
  }, [])
  function launch() {
    chimes.unlock()
    chimes.play('boot')
    history.replaceState(null, '', site.href)
    setInitial(input)
    save('mode', String(input))
    enter(true)
  }
  if (first)
    return (
      <main className="waiting">
        <span>BRO</span>
      </main>
    )
  if (desktop) return <Desktop initial={initial} />
  return (
    <main className="portal">
      <header>
        <div className="brand">
          <img src="./mark.svg" width="43" alt="" />
          <b>BRO</b>
          <span>
            BEYOND REALITY
            <br />
            ONLINE
          </span>
        </div>
        <nav>
          <a href={beta ? '../' : './beta/'}>{beta ? tr('正式版', 'Stable') : 'Beta'} ↗</a>
          <button onClick={language}>
            <Globe size={17} />
            {tr('English', '繁體中文')}
          </button>
        </nav>
      </header>
      <section>
        <div className="edition">
          <i />
          {beta ? 'BETA' : 'STABLE'}　 /　{version}
        </div>
        <h1>
          Beyond Reality
          <br />
          <em>Online</em>
        </h1>
        <p>
          {tr(
            '雙指並攏向下掃，或用滑鼠向下拖曳，叫出選單。',
            'Swipe down with two fingers together or drag down with your mouse to open the menu.',
          )}
        </p>
        {error && (
          <p role="alert">
            {tr('教學未能載入，請再試。', 'Could not load the tutorial. Please retry.')}
          </p>
        )}
        <div className="choices">
          {controls.map(([label, Icon], i) => (
            <button key={i} aria-pressed={input === i} onClick={() => choose(i)}>
              <Icon size={18} />
              {label}
            </button>
          ))}
        </div>
        <button className="launch" onClick={launch}>
          {tr('進入桌面', 'Launch BRO')}
          <ArrowRight size={21} />
        </button>
        <button className="replay" onClick={tutorial}>
          <CircleHelp size={18} />
          {tr('重播手勢教學', 'Replay gesture tutorial')}
        </button>
        <label>
          <input
            type="checkbox"
            checked={remember === 'desktop'}
            onChange={(e) => setRemember(e.target.checked ? 'desktop' : 'home')}
          />
          {tr('下次直接進入桌面', 'Skip this screen next time')}
        </label>
      </section>
      <aside>
        <ShieldCheck size={17} />
        {input
          ? tr(
              '進入後啟用鏡頭，影像只喺本機處理。',
              'Camera starts on launch. Video stays on this device.',
            )
          : tr('滑鼠模式毋須啟用鏡頭。', 'Mouse mode keeps the camera off.')}
      </aside>
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<Portal />)
if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker
    .register(new URL('sw.js', site), { scope: site.href, updateViaCache: 'none' })
    .catch(() => console.warn('Offline cache unavailable'))
