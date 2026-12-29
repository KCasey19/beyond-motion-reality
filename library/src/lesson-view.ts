import type { Motion } from './index.js'
import type { Engine } from './engine.js'
import type { Point, Frame } from './hand.js'
import {
  createTutorial,
  type TutorialOptions,
  type TutorialResult,
  type TutorialStep,
} from './tutorial.js'
import { makeHand } from './demo-hand.js'
import { style } from './lesson-style.js'

const copy = [
  [
    '啟用鏡頭',
    'Camera',
    '用手勢操作 BRO',
    'Control BRO with gestures',
    '先允許瀏覽器使用鏡頭。跟住 3D 示範逐步練習，完成後就會自動進入桌面。',
    'Allow camera access, then follow the 3D hand. Finish the exercises to enter the desktop automatically.',
  ],
  [
    '舉手',
    'Raise hand',
    '張開手掌',
    'Raise your hand',
    '手掌向住鏡頭，五指分開。確保手腕到指尖都喺畫面內。',
    'Face your palm toward the camera. Spread your fingers and keep your wrist and fingertips in view.',
  ],
  [
    '指向',
    'Point',
    '指向橙色目標',
    'Point at the target',
    '伸直食指，屈曲其餘手指。慢慢移動白色游標，直到進入橙色圓圈。',
    'Extend your index finger and curl the others. Move the white cursor into the orange circle.',
  ],
  [
    '捏合',
    'Select',
    '捏合，再放開',
    'Pinch and release',
    '保持游標喺橙色圓圈內。用拇指碰一碰食指，再分開兩指。',
    'Keep the cursor in the circle. Touch your thumb to your index finger, then separate them.',
  ],
  [
    '拖放',
    'Drag',
    '移動菱形',
    'Drag and drop',
    '喺橙色圓圈內捏住菱形，保持捏合，向右移到虛線圈先放開。',
    'Pinch the diamond and hold. Move right to the dashed circle, then release.',
  ],
  [
    '開選單',
    'Open menu',
    '雙指向下掃',
    'Swipe down',
    '伸出食指同中指做 V 字。由畫面上半部開始，成隻手快速向下移。',
    'Make a V with your index and middle fingers. From the top half of the screen, sweep your whole hand down quickly.',
  ],
  [
    '關選單',
    'Close menu',
    '握拳收起選單',
    'Make a fist',
    '將手指收埋，拇指輕輕包住其他手指，保持握拳一瞬間。',
    'Curl your fingers in and wrap your thumb around them. Hold briefly to close the menu.',
  ],
  [
    '進入',
    'Link start',
    '連接成功',
    'Link start',
    '完成教學！即將進入桌面，手勢同滑鼠可以一齊用。',
    'All done! Entering your desktop with both gestures and mouse enabled.',
  ],
]
const icons = {
  camera: 'M3 5h12v14H3z M15 10l6-4v12l-6-4z',
  garden: 'M2 20l7-12 4 7 3-4 6 9z M15 5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  audio: 'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6 M19 6q6 6 0 12',
  silent: 'M3 9h4l5-4v14l-5-4H3z M16 9l6 6 M22 9l-6 6',
  arrow: 'M3 12h18 M15 6l6 6-6 6',
  tick: 'M5 12l5 5L20 7',
  skip: 'M5 5l10 7-10 7z M19 5v14',
  shield: 'M12 2l9 4v5c0 5-5 9-9 11-4-2-9-6-9-11V6z M8 12l3 3 5-6',
}
const icon = (name: keyof typeof icons) =>
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[name] + '"/></svg>'
function draw(canvas: HTMLCanvasElement, f: Frame, grabbing: boolean) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w
    canvas.height = h
  }
  const c = canvas.getContext('2d')!
  c.clearRect(0, 0, w, h)
  const width = Math.max(w, h * f.aspect),
    height = width / f.aspect
  const X = (p: Point) => (p.x - 0.5) * width + w / 2,
    Y = (p: Point) => (p.y - 0.5) * height + h / 2
  c.shadowColor = '#03233f'
  c.shadowBlur = 5
  c.lineWidth = 3
  f.hands.forEach((hand, i) => {
    const p = hand.landmarks
    c.strokeStyle = i ? '#ffd677' : '#7fffe9'
    c.beginPath()
    for (const line of [
      [0, 1, 2, 3, 4],
      [0, 5, 6, 7, 8],
      [5, 9, 10, 11, 12],
      [9, 13, 14, 15, 16],
      [13, 17, 18, 19, 20],
      [17, 0],
    ]) {
      line.forEach((v, i) => (i ? c.lineTo(X(p[v]), Y(p[v])) : c.moveTo(X(p[v]), Y(p[v]))))
    }
    c.stroke()
    c.fillStyle = '#fff'
    for (const pt of p) {
      c.beginPath()
      c.arc(X(pt), Y(pt), 4, 0, Math.PI * 2)
      c.fill()
    }
  })
  if (!f.hands.length) return
  const p = f.hands[0].cursor
  c.beginPath()
  c.arc(p.x * w, p.y * h, grabbing ? 11 : 16, 0, Math.PI * 2)
  c.fillStyle = grabbing ? '#ffab29' : '#173350af'
  c.fill()
  c.strokeStyle = '#fff'
  c.stroke()
  c.fillStyle = '#fff'
  c.beginPath()
  c.arc(p.x * w, p.y * h, 4, 0, Math.PI * 2)
  c.fill()
}
export function showTutorial(motion: Motion, practice: Engine, options: TutorialOptions) {
  return new Promise<TutorialResult>((resolve, reject) => {
    const host = document.createElement('div'),
      shadow = host.attachShadow({ mode: 'open' })
    shadow.innerHTML =
      '<style>' +
      style +
      '</style>' +
      `
  <dialog aria-labelledby="title">
   <div class="wall"></div><video autoplay muted playsinline></video><div class="wash"></div>
   <header><div class="badge"><i></i><b>BRO</b><span></span></div>
   <nav><div class="group"><button class="garden"></button><button class="cam"></button></div>
   <button class="mute"></button><button class="lang"></button><button class="skip"></button></nav></header>
   <div class="holo"><div class="ring"></div><canvas class="hand"></canvas><label></label></div>
   <div class="lesson"><div class="headline"></div><h1 id="title"></h1><p></p>
    <div class="action"><button class="start"></button></div><div class="indicator"></div><div role="alert" class="error"></div></div>
   <div class="target" hidden><i></i></div><div class="destination" hidden></div>
   <div class="menu" hidden></div>
   <canvas class="live"></canvas><div class="success" hidden></div>
   <ol class="rail"></ol>
  </dialog>`
    const get = <T extends HTMLElement = HTMLElement>(s: string) => shadow.querySelector<T>(s)!
    const dialog = get<HTMLDialogElement>('dialog'),
      video = get<HTMLVideoElement>('video')
    const live = get<HTMLCanvasElement>('.live'),
      start = get<HTMLButtonElement>('.start'),
      target = get('.target'),
      drop = get('.destination'),
      message = get('.success')
    document.body.append(host)
    let language = options.language ?? 'en',
      bg = options.background ?? 'garden',
      audio = options.sound !== false
    let step: TutorialStep = 'camera',
      index = 0,
      held = false,
      active = false,
      pending = false,
      closed = false,
      tracked = false
    let raf = 0,
      ctx: AudioContext | undefined,
      hand: ReturnType<typeof makeHand> | undefined
    const tr = (zh: string, en: string) => (language === 'zh' ? zh : en)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (options.gardenUrl)
      get('.wall').style.backgroundImage = 'url(' + JSON.stringify(options.gardenUrl) + ')'
    function preference() {
      options.onPreferences?.({ language, background: bg, sound: audio })
      render()
    }
    function status() {
      get('.indicator').classList.toggle('ok', active && tracked)
      get('.indicator').innerHTML = active
        ? '<i></i>' +
          (tracked
            ? tr('已偵測到手', 'Hand detected')
            : tr('請將手移入鏡頭', 'Move your hand into view'))
        : icon('shield') +
          tr('影像只喺本機處理，唔會錄影。', 'Processed locally. No video is recorded.')
    }
    function render() {
      const en = language === 'zh' ? 0 : 1,
        row = copy[index]
      live.hidden = index === 0 || index === 7
      dialog.lang = language === 'zh' ? 'zh-HK' : 'en'
      dialog.classList.toggle('running', active && index > 0 && index !== 7)
      dialog.classList.toggle('camera', bg === 'camera')
      get('.badge span').textContent = tr('手勢教學', 'Gesture tutorial')
      get('.garden').innerHTML = icon('garden') + tr('浮空庭園', 'Garden')
      get('.cam').innerHTML = icon('camera') + tr('實景', 'Camera')
      get('.garden').setAttribute('aria-pressed', String(bg === 'garden'))
      get('.cam').setAttribute('aria-pressed', String(bg === 'camera'))
      get('.mute').innerHTML = icon(audio ? 'audio' : 'silent')
      get('.mute').setAttribute('aria-label', audio ? tr('靜音', 'Mute') : tr('開啟音效', 'Unmute'))
      get('.lang').textContent = tr('EN', '繁')
      get('.skip').innerHTML = tr('跳過教學', 'Skip tutorial') + icon('skip')
      get('.headline').innerHTML = '<i></i>0' + (index + 1) + ' / 08　' + row[en]
      get('h1').textContent = row[2 + en]
      get('p').textContent = row[4 + en]
      get('h1').setAttribute('aria-live', 'polite')
      get('.holo label').textContent = tr('手勢示範', 'HAND DEMO')
      start.hidden = index !== 0
      start.disabled = pending
      start.innerHTML =
        icon('camera') +
        (pending
          ? tr('正在啟動…', 'Starting…')
          : motion.running
            ? tr('開始練習', 'Start practice')
            : tr('啟用鏡頭', 'Enable camera')) +
        icon('arrow')
      target.hidden = ![2, 3, 4].includes(index)
      drop.hidden = index !== 4
      drop.textContent = tr('放開', 'Drop')
      get('.menu').hidden = index !== 6
      get('.menu').innerHTML = tr(
        '<b>♫　音樂播放器</b><b>◷　時鐘</b><b>✎　記事簿</b>',
        '<b>♫　Music</b><b>◷　Clock</b><b>✎　Notes</b>',
      )
      get('.rail').innerHTML = copy
        .map(
          (r, i) =>
            '<li class="' +
            (i === index ? 'current' : i < index ? 'done' : '') +
            '"><i>' +
            (i < index ? icon('tick') : '0' + (i + 1)) +
            '</i><span>' +
            r[en] +
            '</span></li>',
        )
        .join('')
      status()
      if (bg === 'camera' && !active)
        get('.indicator').innerHTML =
          icon('shield') +
          tr(
            '啟用鏡頭後顯示實景，影像只喺本機處理。',
            'Live view starts with the camera. Video stays on this device.',
          )
    }
    function unlock() {
      if (!audio || !window.AudioContext) return
      ctx ??= new AudioContext()
      void ctx.resume().catch(() => {})
    }
    function celebrate() {
      if (audio && ctx) {
        const c = ctx
        for (const [i, hz] of (index === 7 ? [523, 659, 784, 1047] : [659, 988]).entries()) {
          const osc = c.createOscillator(),
            gain = c.createGain(),
            t = c.currentTime + 0.09 * i
          osc.frequency.value = hz
          gain.gain.setValueAtTime(0.066, t)
          gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.35)
          osc.connect(gain).connect(c.destination)
          osc.start(t)
          osc.stop(t + 0.38)
        }
      }
      message.hidden = index === 7
      message.textContent = '✓  ' + tr('成功', 'Nice work')
      if (reduced) return
      get('.lesson').animate(
        [0, 4, -4, 2, -2, 0].map((x) => ({ translate: x + 'px' })),
        { duration: 210 },
      )
      message.animate(
        [
          { opacity: 0, scale: '.8' },
          { opacity: 1, scale: '1', boxShadow: '0 0 55px #ffbe41' },
          { opacity: 1 },
        ],
        { duration: 540 },
      )
      for (let i = 0; i < 26; i++) {
        const spark = document.createElement('i')
        spark.style.cssText =
          'position:absolute;top:52%;left:66%;pointer-events:none;width:7px;height:7px;background:' +
          (i % 2 ? 'white' : '#ffb030') +
          ';box-shadow:0 0 10px #ffca56'
        dialog.append(spark)
        const r = 95 + Math.random() * 104
        spark.animate(
          [
            { transform: 'scale(1)' },
            {
              transform:
                'translate(' +
                Math.sin(i * 2.4) * r +
                'px,' +
                Math.cos(i * 2.4) * r +
                'px) rotate(120deg)',
              opacity: 0,
            },
          ],
          { duration: 640, easing: 'ease-out' },
        ).onfinish = () => spark.remove()
      }
    }
    function hit(zone: 'source' | 'destination', p: Point) {
      // Test pickup against its fixed ring, even while its diamond follows the pointer.
      const r = (zone === 'source' ? target : drop).getBoundingClientRect()
      return (
        Math.hypot(p.x * innerWidth - r.x - r.width / 2, p.y * innerHeight - r.y - r.height / 2) <=
        r.width * 0.56
      )
    }
    const diamond = get('.target i')
    const off = practice.on('frame', (f) => {
      if (!active || index === 7) return
      if (tracked !== !!f.hands.length) {
        tracked = !!f.hands.length
        status()
      }
      draw(live, f, held)
      if (index === 4 && held && tracked) {
        const r = target.getBoundingClientRect(),
          p = f.hands[0].cursor
        diamond.style.translate =
          p.x * innerWidth -
          r.x -
          r.width / 2 +
          'px ' +
          (p.y * innerHeight - r.y - r.height / 2) +
          'px'
      }
    })
    const wasRunning = motion.running
    function exit(result: TutorialResult) {
      if (closed) return
      closed = true
      off()
      cancelAnimationFrame(raf)
      options.signal?.removeEventListener('abort', skip)
      window.removeEventListener('pagehide', skip)
      window.removeEventListener('keydown', keys, true)
      if (result === 'skipped' && !wasRunning) motion.stop()
      video.srcObject = null
      hand?.dispose()
      void ctx?.close()
      dialog.close()
      host.remove()
      resolve(result)
    }
    const lesson = createTutorial(practice, {
      hit,
      onStep(s, i) {
        step = s
        index = i
        message.hidden = true
        render()
      },
      onGrab(value) {
        held = value
        target.classList.toggle('grabbed', held)
        diamond.style.translate = ''
      },
      onSuccess: celebrate,
      onExit: exit,
    })
    function skip() {
      lesson.skip()
    }
    function keys(e: KeyboardEvent) {
      if (e.key === 'Escape' || e.key === 'F2') {
        e.preventDefault()
        e.stopImmediatePropagation()
        if (e.key === 'F2') motion.stop()
        skip()
      } else e.stopPropagation()
    }
    async function begin() {
      if (pending || closed) return
      unlock()
      pending = true
      get('.error').textContent = ''
      render()
      try {
        if (!motion.running) await motion.start()
        if (closed) return
        video.srcObject = motion.cameraVideo?.srcObject ?? null
        video.style.transform = motion.options.mirror === false ? 'none' : 'scaleX(-1)'
        active = true
        render()
        lesson.cameraReady()
      } catch (err) {
        if (closed) return
        pending = false
        render()
        get('.error').textContent =
          err instanceof DOMException && err.name === 'NotAllowedError'
            ? tr(
                '請喺瀏覽器網址列允許鏡頭，再試一次。亦可以跳過教學。',
                'Allow camera access in the address bar and retry, or skip the tutorial.',
              )
            : tr(
                '鏡頭或模型未能啟動。請檢查鏡頭，再試一次或跳過。',
                'Camera or model unavailable. Check the camera and retry or skip.',
              )
      }
    }
    get('.garden').onclick = () => {
      bg = 'garden'
      preference()
    }
    get('.cam').onclick = () => {
      bg = 'camera'
      preference()
    }
    get('.mute').onclick = () => {
      audio = !audio
      unlock()
      preference()
    }
    get('.lang').onclick = () => {
      language = language === 'zh' ? 'en' : 'zh'
      preference()
    }
    get('.skip').onclick = skip
    start.onclick = begin
    dialog.oncancel = (e) => {
      e.preventDefault()
      skip()
    }
    options.signal?.addEventListener('abort', skip, { once: true })
    window.addEventListener('pagehide', skip)
    window.addEventListener('keydown', keys, true)
    try {
      dialog.showModal()
      start.focus({ preventScroll: true })
    } catch (error) {
      reject(error)
      skip()
      return
    }
    try {
      hand = makeHand(get<HTMLCanvasElement>('.hand'))
    } catch {
      get('.holo').hidden = true
      get('.error').textContent = tr(
        '此裝置未能顯示 3D 示範，可跟文字指示練習。',
        '3D preview unavailable. Follow the text prompts.',
      )
    }
    function loop(t: number) {
      if (closed) return
      if (active && !motion.running) {
        skip()
        return
      }
      hand?.render(t, step, reduced)
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    if (wasRunning) void begin()
  })
}
