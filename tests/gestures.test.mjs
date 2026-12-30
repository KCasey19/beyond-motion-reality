import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Engine, pose, matchPose, Motion } from '../library/dist/index.js'
function sample(type = 'point', x = 0, y = 0, side = 'Right') {
  const p = Array.from({ length: 21 }, () => ({ x: 0.5, y: 0.7 }))
  p[0] = { x: 0.5, y: 0.76 }
  const straight = { point: 1, two: 2, palm: 4, fist: 0, pinch: 4 }[type]
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const dx = [-0.09, 0, 0.065, 0.125][i]
      p[5 + i * 4 + j] = {
        x: 0.5 + dx,
        y: i < straight ? 0.55 - 0.075 * j : [0.55, 0.48, 0.55, 0.61][j],
      }
    }
  }
  p[3] = { x: 0.37, y: 0.64 }
  p[4] =
    type === 'pinch'
      ? { x: 0.43, y: 0.34 }
      : type === 'fist' || type === 'two'
        ? { x: 0.54, y: 0.6 }
        : { x: 0.26, y: 0.55 }
  return { landmarks: p.map((v) => ({ x: v.x + x, y: v.y + y, z: 0 })), score: 0.98, side }
}
function watch(engine, names) {
  const log = []
  for (const n of names.split(' ')) engine.on(n, (e) => log.push(e))
  return log
}
test('stable pose, dwell once, cancellation and re-arm', () => {
  const sdk = new Engine({ smoothing: 0, dwellMs: 350 })
  const log = watch(sdk, 'point dwell dwell:end lost')
  for (const t of [0, 70, 200, 350, 460]) sdk.feed([sample()], t)
  sdk.feed([], 470)
  sdk.feed([sample()], 500)
  sdk.feed([sample()], 560)
  assert.deepEqual(
    log.map((e) => e.name),
    ['point', 'dwell', 'dwell:end', 'lost', 'point'],
  )
  assert.equal(log[2].cancelled, true)
})
test('pinch hysteresis, drag and release', () => {
  const sdk = new Engine({ smoothing: 0 })
  const log = watch(sdk, 'pinch:start drag:start drag:move pinch:end drag:end')
  const h = sample('pinch')
  sdk.feed([h], 0)
  sdk.feed([h], 65)
  const moved = sample('pinch', 0.06)
  moved.landmarks[4].x += 0.064
  sdk.feed([moved], 100)
  sdk.feed([sample('pinch', 0.11)], 140)
  sdk.feed([sample('point', 0.11)], 180)
  assert.deepEqual(
    log.map((e) => e.name),
    ['pinch:start', 'drag:start', 'drag:move', 'pinch:end', 'drag:end'],
  )
  assert.equal(log[3].cancelled, false)
})
test('loss and stop cancel a pinch, never complete a click', () => {
  const sdk = new Motion()
  const log = watch(sdk, 'pinch:end')
  for (let n = 0; n < 2; n++) {
    for (const t of [0, 80]) sdk.feed([sample('pinch')], n * 300 + t)
    if (n === 0) sdk.feed([], 120)
    else sdk.stop()
  }
  assert.deepEqual(
    log.map((e) => e.cancelled),
    [true, true],
  )
})
test('swipe direction, downward two fingers, cooldown', () => {
  const sdk = new Engine()
  const log = watch(sdk, 'swipeLeft swipeDown swipeRight')
  for (const [i, dx, dy] of [
    [0, -0.2, 0],
    [1, 0, 0.2],
    [2, 0.2, 0],
  ]) {
    for (const dt of [0, 100, 200])
      sdk.feed([sample('two', (dx * dt) / 100, (dy * dt) / 100)], i * 1000 + dt)
  }
  assert.deepEqual(
    log.map((e) => e.name),
    ['swipeLeft', 'swipeDown', 'swipeRight'],
  )
})
test('two hands retain identities with changing detection order and scale', () => {
  const sdk = new Engine(),
    log = watch(sdk, 'zoom zoom:move zoom:end')
  const a = sample('palm', -0.17),
    b = sample('palm', 0.17, 0, 'Left')
  sdk.feed([a, b], 0)
  const f = sdk.feed([b, a], 160)
  assert.equal(f.hands[0].side, 'Right')
  sdk.feed([sample('palm', 0.26, 0, 'Left'), sample('palm', -0.26)], 210)
  sdk.feed([a], 230)
  assert.deepEqual(
    log.map((e) => e.name),
    ['zoom', 'zoom:move', 'zoom:end'],
  )
  assert.ok(log[1].value > 1.4)
})
test('rotation, fist, plugin cleanup, custom sequence and unsubscribe', () => {
  const sdk = new Engine()
  let total = 0
  const off = sdk.use((api) =>
    api.registerGesture('vSign', (h) => h.index.extended && h.middle.extended && !h.ring.extended),
  )
  const end = sdk.sequence(['vSign', 'fist'], () => total++)
  const log = watch(sdk, 'rotate vSign fist')
  sdk.feed([sample('palm')], 0)
  const tilted = sample('palm')
  tilted.landmarks[0].x -= 0.08
  sdk.feed([tilted], 150)
  for (const t of [200, 300]) sdk.feed([sample('two')], t)
  for (const t of [400, 600]) sdk.feed([sample('fist')], t)
  off()
  end()
  for (const t of [700, 800]) sdk.feed([sample('two')], t)
  assert.deepEqual(
    log.map((e) => e.name),
    ['rotate', 'vSign', 'fist'],
  )
  assert.equal(total, 1)
})
test('pose templates normalize position, and invalid samples are ignored', () => {
  const sdk = new Engine({ minScore: 0.7, maxHands: 1 })
  const f = sdk.feed([sample(), sample('two')], 0)
  const rule = matchPose(pose(f.hands[0]), 0.04)
  assert.equal(f.hands.length, 1)
  assert.ok(rule(sdk.feed([sample('point', 0.16)], 110).hands[0], f))
  assert.ok(!rule(sdk.feed([sample('palm')], 140).hands[0], f))
  assert.deepEqual(
    sdk.feed(
      [
        { ...sample(), score: 0.1 },
        { ...sample(), landmarks: [] },
      ],
      180,
    ).hands,
    [],
  )
  assert.throws(() => sdk.feed([], 150))
  assert.throws(() => sdk.registerGesture('frame', rule))
})
test('closing fingers does not displace a pointed click', () => {
  const sdk = new Engine({ smoothing: 0 })
  const log = watch(sdk, 'click drag')
  const target = sdk.feed([sample()], 0).hands[0].cursor
  sdk.feed([sample()], 80)
  for (const t of [130, 200, 250]) {
    const pinched = sample('pinch')
    pinched.landmarks[8].y = 0.47
    pinched.landmarks[4].y = 0.47
    sdk.feed([pinched], t)
  }
  sdk.feed([sample()], 300)
  assert.deepEqual(
    log.map((e) => e.name),
    ['click'],
  )
  assert.ok(Math.abs(log[0].hand.cursor.y - target.y) < 0.0001)
})
test('stopping with primary active emits a primary cancel and clears tracking', () => {
  const sdk = new Engine()
  const log = watch(sdk, 'lost pinch:end click')
  sdk.feed([sample('pinch')], 0)
  sdk.feed([sample('pinch')], 75)
  sdk.reset()
  sdk.reset()
  assert.equal(log.length, 2)
  assert.ok(log.every((e) => e.primary && e.cancelled))
})
test('permission granted after cancellation releases stream without loading model', async () => {
  let permit
  const request = new Promise((resolve) => {
    permit = resolve
  })
  let stopped = false
  const saved = Object.getOwnPropertyDescriptor(navigator, 'mediaDevices')
  Object.defineProperty(navigator, 'mediaDevices', {
    value: { getUserMedia: () => request },
    configurable: true,
  })
  try {
    const m = new Motion()
    const start = m.start({})
    m.stop()
    permit({
      getTracks: () => [
        {
          stop: () => {
            stopped = true
          },
        },
      ],
    })
    await assert.rejects(start, { name: 'AbortError' })
    assert.equal(stopped, true)
    assert.equal(m.running, false)
  } finally {
    if (saved) Object.defineProperty(navigator, 'mediaDevices', saved)
    else delete navigator.mediaDevices
  }
})
test('recorded paths tolerate translation and distinguish opposite direction', async () => {
  const { matchMotion, sampleMotion } = await import('../library/dist/index.js')
  const sdk = new Engine()
  const recording = Array.from({ length: 13 }, (_, i) => {
    const f = sdk.feed([sample('point', i * 0.022)], i * 100)
    return sampleMotion(f.hands[0], f)
  })
  sdk.registerGesture('path', matchMotion(recording))
  const log = watch(sdk, 'path')
  for (let i = 0; i < 18; i++) sdk.feed([sample('point', 0.2 - i * 0.022)], 1600 + i * 100)
  assert.equal(log.length, 0)
  for (let i = 0; i < 18; i++) sdk.feed([sample('point', i * 0.022 - 0.12, 0.05)], 3700 + i * 100)
  assert.equal(log.length, 1)
})

test('headless tutorial checks aim, drag ownership and all eight steps', async () => {
  const { createTutorial, steps } = await import('../library/dist/index.js')
  const sdk = new Engine({ margin: 0, smoothing: 0 })
  const seen = [],
    result = []
  const tutorial = createTutorial(sdk, {
    hit(zone, p) {
      return Math.abs(p.x - (zone === 'source' ? 0.41 : 0.65)) < 0.055
    },
    onStep(step) {
      seen.push(step)
    },
    onExit(outcome) {
      result.push(outcome)
    },
    feedbackMs: 0,
  })
  const wait = () => new Promise((resolve) => setTimeout(resolve, 10))
  let t = 0
  function frame(type, x = 0, y = 0) {
    sdk.feed(type ? [sample(type, x, y)] : [], (t += 80))
  }
  function hold(type, x = 0) {
    for (let i = 0; i < 4; i++) frame(type, x)
  }
  tutorial.cameraReady()
  await wait()
  hold('palm')
  await wait()
  hold('point', 0.23)
  await wait()
  assert.equal(tutorial.step, 'point')
  hold('point')
  await wait()
  hold('pinch')
  frame(null)
  await wait()
  assert.equal(tutorial.step, 'pinch')
  hold('pinch')
  frame('point')
  await wait()
  assert.equal(tutorial.step, 'drag')
  hold('pinch')
  frame('point')
  await wait()
  assert.equal(tutorial.step, 'drag')
  hold('pinch')
  frame('pinch', 0.24)
  frame('point', 0.24)
  await wait()
  assert.equal(tutorial.step, 'swipe')
  frame('two')
  frame('two', 0, 0.2)
  await wait()
  hold('fist')
  assert.equal(tutorial.step, 'dismiss')
  hold('palm')
  frame('palm', 0.23)
  await wait()
  assert.deepEqual(seen, steps)
  await new Promise((resolve) => setTimeout(resolve, 1350))
  tutorial.skip()
  assert.deepEqual(result, ['completed'])
})
test('skip during feedback cancels pending transitions and detaches the lesson', async () => {
  const { createTutorial } = await import('../library/dist/index.js')
  const sdk = new Engine()
  const events = []
  const tutorial = createTutorial(sdk, {
    hit: () => true,
    onStep: (s) => events.push(s),
    onExit: (r) => events.push(r),
    feedbackMs: 1,
  })
  tutorial.cameraReady()
  tutorial.skip()
  tutorial.skip()
  await new Promise((resolve) => setTimeout(resolve, 10))
  sdk.feed([sample('palm')], 0)
  sdk.feed([sample('palm')], 170)
  assert.deepEqual(events, ['camera', 'skipped'])
})

test('menu gestures require a complete single-hand stroke in the right pose', () => {
  const sdk = new Engine()
  const log = watch(sdk, 'menuOpen menuClose')
  let t = 0
  function stroke(type, x, y, spread = false, pair = false) {
    for (const dt of [0, 0.5, 1]) {
      const hand = sample(type, x * dt, y * dt)
      if (spread) hand.landmarks[12].x += 0.07
      sdk.feed(pair ? [hand, sample('palm', -0.2, 0, 'Left')] : [hand], (t += 80))
    }
    t += 800
  }
  for (const dy of [0, 0.12, 0.24]) {
    const openThumb = sample('two', 0, dy)
    openThumb.landmarks[4].x = 0.26
    sdk.feed([openThumb], (t += 80))
  }
  t += 800
  stroke('two', 0, 0.22, true)
  stroke('two', 0.23, 0)
  stroke('palm', 0, 0.22)
  stroke('palm', 0.24, 0, false, true)
  stroke('fist', 0, 0.24)
  assert.equal(log.length, 0)
  stroke('two', 0, 0.22)
  stroke('palm', 0.22, 0)
  stroke('palm', -0.22, 0)
  assert.deepEqual(
    log.map((e) => e.name),
    ['menuOpen', 'menuClose', 'menuClose'],
  )
})
