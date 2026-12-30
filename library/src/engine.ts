import {
  describe,
  dist,
  clamp,
  wrap,
  type Point,
  type Hand,
  type Sample,
  type Frame,
} from './hand.js'
export type GestureEvent = Frame & {
  name: string
  hand: Hand
  primary: boolean
  value: number
  cancelled: boolean
}
export type GestureRule = (hand: Hand, frame: Frame) => boolean
export type Config = {
  smoothing?: number
  margin?: number
  dwellMs?: number
  pinch?: number
  minScore?: number
  maxHands?: 1 | 2
}
type Listener = (e: GestureEvent) => void
type Mark = { p: Point; t: number }
type Anchor = { cursor: Point; palm: Point; time: number }
class Track {
  releasingPrimary?: boolean
  aim?: Anchor
  grip?: Anchor
  active = new Set<string>()
  pending = new Map<string, number>()
  history: Mark[] = []
  swipePose = ''
  hold?: Mark
  origin?: Point
  angle: number
  lastSwipe = -Infinity
  constructor(
    public hand: Hand,
    public time: number,
  ) {
    this.angle = hand.angle
  }
}
export class Engine {
  private tracks: Track[] = []
  private next = 0
  private epoch = 0
  private listeners = new Map<string, Set<Listener>>()
  private rules = new Map<string, GestureRule>()
  private zoomBase = 0
  private pair = ''
  private lastTime = -Infinity
  constructor(public options: Config = {}) {}
  on(name: 'frame', fn: (f: Frame) => void): () => void
  on(name: string, fn: Listener): () => void
  on(name: string, fn: Listener) {
    const set = this.listeners.get(name) ?? new Set<Listener>()
    set.add(fn)
    this.listeners.set(name, set)
    return () => {
      set.delete(fn)
    }
  }
  private send(name: string, data: Frame | GestureEvent) {
    for (const fn of [...(this.listeners.get(name) ?? [])]) fn(data as GestureEvent)
  }
  registerGesture(name: string, rule: GestureRule) {
    if (
      !/^[a-zA-Z][\w-]*$/.test(name) ||
      this.rules.has(name) ||
      [
        'frame',
        'click',
        'point',
        'fist',
        'pinch',
        'drag',
        'openPalm',
        'zoom',
        'rotate',
        'dwell',
        'twoFingers',
        'swipeDown',
        'menuOpen',
        'menuClose',
        'swipeLeft',
        'swipeRight',
        'pointer',
        'lost',
      ].includes(name)
    )
      throw Error('Invalid or reserved gesture name')
    this.rules.set(name, rule)
    return () => {
      this.rules.delete(name)
      for (const tr of this.tracks) {
        tr.active.delete(name)
        tr.pending.delete(name)
      }
    }
  }
  sequence(names: string[], callback: Listener, within = 1200) {
    if (!names.length) throw Error('Empty sequence')
    let i = 0,
      last = -Infinity,
      id = -1
    const off = [...new Set(names)].map((n) =>
      this.on(n, (e) => {
        if (id !== e.hand.id || e.time - last > within || e.time < last) i = 0
        id = e.hand.id
        last = e.time
        i = n === names[i] ? i + 1 : Number(n === names[0])
        if (i === names.length) {
          i = 0
          callback(e)
        }
      }),
    )
    return () => off.forEach((fn) => fn())
  }
  use(plugin: (engine: this) => void | (() => void)) {
    return plugin(this) ?? (() => {})
  }
  private fire(tr: Track, f: Frame, name: string, value = 1, cancelled = false) {
    this.send(name, {
      ...f,
      hand: tr.hand,
      primary: tr.releasingPrimary ?? tr === this.tracks[0],
      name,
      value,
      cancelled,
    })
  }
  private update(
    tr: Track,
    f: Frame,
    name: string,
    on: boolean,
    delay = 0,
    value = 1,
    cancelled = false,
  ) {
    const active = tr.active.has(name)
    if (!on) {
      tr.pending.delete(name)
      if (active) {
        tr.active.delete(name)
        this.fire(tr, f, name + ':end', value, cancelled)
      }
    } else if (active) this.fire(tr, f, name + ':move', value)
    else {
      if (!tr.pending.has(name)) tr.pending.set(name, f.time)
      if (f.time - tr.pending.get(name)! >= delay) {
        tr.active.add(name)
        this.fire(tr, f, name, value)
        this.fire(tr, f, name + ':start', value)
      }
    }
  }
  private release(tr: Track, f: Frame, primary = tr === this.tracks[0]) {
    tr.releasingPrimary = primary
    for (const name of [...tr.active]) this.update(tr, f, name, false, 0, 0, true)
    this.fire(tr, f, 'lost', 0, true)
  }
  reset() {
    this.epoch++
    const tracks = this.tracks
    this.tracks = []
    this.pair = ''
    this.lastTime = -Infinity
    for (const t of tracks) this.release(t, { time: t.time, hands: [], aspect: 1 }, t === tracks[0])
  }
  /** Supply unfiltered screen-oriented landmarks with monotonically increasing timestamps in ms. */
  feed(samples: Sample[], time = performance.now(), aspect = 1): Frame {
    if (!Number.isFinite(time) || time < this.lastTime || !Number.isFinite(aspect) || aspect <= 0)
      throw RangeError('Invalid frame time or aspect')
    const ticket = this.epoch
    this.lastTime = time
    const input = samples
      .filter(
        (s) =>
          s.score >= (this.options.minScore ?? 0) &&
          s.landmarks.length === 21 &&
          s.landmarks.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
      )
      .slice(0, this.options.maxHands ?? 2)
    const used = new Set<Sample>(),
      matched = new Map<Track, Sample>()
    const pairs = this.tracks
      .flatMap((t) =>
        input.map((s) => ({
          t,
          s,
          cost: dist(t.hand.landmarks[0], s.landmarks[0]) + (t.hand.side === s.side ? 0 : 0.12),
        })),
      )
      .sort((a, b) => a.cost - b.cost)
    for (const { t, s, cost } of pairs) {
      if (!used.has(s) && !matched.has(t) && cost < 0.48 && time - t.time < 250) {
        matched.set(t, s)
        used.add(s)
      }
    }
    const margin = Math.min(0.4, Math.max(0, this.options.margin ?? 0.12))
    const build = (s: Sample, id: number) => describe(s, id, aspect, margin)
    const next: Track[] = []
    for (const [t, s] of matched) {
      const h = build(s, t.hand.id)
      // Anchor a pinch to the last pointing location. Follow palm translation
      // while the finger curls so that closing it doesn't move the target.
      const anchor = { cursor: t.hand.cursor, palm: t.hand.landmarks[9], time: t.time }
      if (t.active.has('point') && t.hand.pinchRatio > 0.65) t.aim = anchor
      const closing = h.pinchRatio < (this.options.pinch ?? 0.32) + (t.grip ? 0.19 : 0)
      if (closing) t.grip ??= t.aim && time - t.aim.time < 220 ? t.aim : anchor
      if (t.grip) {
        const palm = h.landmarks[9]
        h.cursor.x = clamp(t.grip.cursor.x + (palm.x - t.grip.palm.x) / (1 - 2 * margin))
        h.cursor.y = clamp(t.grip.cursor.y + (palm.y - t.grip.palm.y) / (1 - 2 * margin))
        if (!closing) t.grip = undefined
      }
      const ease =
        1 -
        Math.min(0.98, clamp(this.options.smoothing ?? 0.55)) ** (Math.max(1, time - t.time) / 33)
      h.cursor.x = t.hand.cursor.x + (h.cursor.x - t.hand.cursor.x) * ease
      h.cursor.y = t.hand.cursor.y + (h.cursor.y - t.hand.cursor.y) * ease
      t.hand = h
      t.time = time
      next.push(t)
    }
    for (const s of input) if (!used.has(s)) next.push(new Track(build(s, ++this.next), time))
    next.sort((a, b) => a.hand.id - b.hand.id)
    const f = { hands: next.map((t) => t.hand), time, aspect }
    for (const t of this.tracks) if (!matched.has(t)) this.release(t, f)
    if (this.epoch !== ticket) return f
    this.tracks = next
    this.send('frame', f)
    for (const tr of next) {
      if (this.epoch !== ticket) return f
      this.process(tr, f)
    }
    if (this.epoch !== ticket) return f
    const [a, b] = next
    const key =
      b && a.active.has('openPalm') && b.active.has('openPalm') ? a.hand.id + '-' + b.hand.id : ''
    const gap = b ? dist(a.hand.landmarks[9], b.hand.landmarks[9], aspect) : 0
    if (key !== this.pair) {
      if (a) this.update(a, f, 'zoom', false)
      this.pair = key
      this.zoomBase = Math.max(0.05, gap)
    }
    if (key) this.update(a, f, 'zoom', true, 0, gap / this.zoomBase)
    return f
  }
  private process(tr: Track, f: Frame) {
    const h = tr.hand,
      p = h.cursor,
      t = f.time
    const [i, m, r, k] = [h.index, h.middle, h.ring, h.pinky].map((a) => a.extended)
    const close = h.pinchRatio < (this.options.pinch ?? 0.32) + (tr.active.has('pinch') ? 0.19 : 0)
    const fist =
      !i &&
      !m &&
      !r &&
      !k &&
      !h.thumb.extended &&
      (!close || dist(h.landmarks[8], h.landmarks[0], f.aspect) < 1.1 * h.span)
    const pinch = close && !fist
    const palm = i && m && r && k && !pinch
    const point = i && !m && !r && !k && !pinch
    const two = i && m && !r && !k && !pinch
    this.fire(tr, f, 'pointer')
    this.update(tr, f, 'point', point, 45)
    this.update(tr, f, 'openPalm', palm, 140)
    this.update(tr, f, 'fist', fist, 170)
    this.update(tr, f, 'twoFingers', two, 60)
    const click = tr.active.has('pinch') && !pinch && !fist && !tr.active.has('drag')
    this.update(tr, f, 'pinch', pinch, 45, 1, fist)
    if (click) this.fire(tr, f, 'click')
    if (tr.active.has('pinch')) {
      tr.origin ??= p
      this.update(tr, f, 'drag', tr.active.has('drag') || dist(tr.origin, p) > 0.025)
    } else {
      this.update(tr, f, 'drag', false, 0, 1, fist)
      tr.origin = undefined
    }
    if (!point || !tr.hold || dist(tr.hold.p, p) > 0.025) tr.hold = { t, p }
    this.update(tr, f, 'dwell', point && t - tr.hold.t >= (this.options.dwellMs ?? 950))
    if (!palm) tr.angle = h.angle
    const angle = wrap(h.angle - tr.angle)
    this.update(
      tr,
      f,
      'rotate',
      palm && (tr.active.has('rotate') || Math.abs(angle) > 0.15),
      0,
      angle,
    )
    // Use palm travel, so curling a finger cannot trigger a swipe.
    // Keep the whole stroke in one pose. A pinch release or a two-hand zoom
    // must not leave a starting point for a subsequent menu gesture.
    const together =
      two && !h.thumb.extended && dist(h.index.tip, h.middle.tip, f.aspect) <= h.span * 0.47
    const pose = (palm ? 'palm' : together ? 'paired' : two ? 'spread' : '') + f.hands.length
    if (pose !== tr.swipePose) tr.history = []
    tr.swipePose = pose
    tr.history = tr.history.filter((mark) => t - mark.t <= 360)
    if (!(two || palm)) tr.history = []
    else {
      const now = h.landmarks[9]
      tr.history.push({ p: now, t })
      const start = tr.history[0]
      const x = now.x - start.p.x,
        y = now.y - start.p.y
      if (t - tr.lastSwipe > 550 && t - start.t >= 65) {
        const swipe =
          two && y > 0.16 && y > Math.abs(x) * 1.3
            ? 'swipeDown'
            : Math.abs(x) > 0.16 && Math.abs(x) > Math.abs(y) * 1.3
              ? x > 0
                ? 'swipeRight'
                : 'swipeLeft'
              : ''
        if (swipe) {
          tr.history = []
          tr.lastSwipe = t
          if (f.hands.length === 1) {
            if (swipe === 'swipeDown' && together) this.fire(tr, f, 'menuOpen')
            if (swipe !== 'swipeDown' && palm) this.fire(tr, f, 'menuClose')
          }
          this.fire(tr, f, swipe)
        }
      }
    }
    for (const [name, rule] of this.rules) this.update(tr, f, name, rule(h, f), 65)
  }
}
