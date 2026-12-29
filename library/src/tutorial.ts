import type { Engine, GestureEvent } from './engine.js'
import type { Point } from './hand.js'

export const steps = [
  'camera',
  'palm',
  'point',
  'pinch',
  'drag',
  'swipe',
  'fist',
  'finish',
] as const
export type TutorialStep = (typeof steps)[number]
export type TutorialResult = 'completed' | 'skipped'
export interface LessonOptions {
  /** Hit test the normalized screen cursor against the pickup and drop zones. */
  hit: (zone: 'source' | 'destination', cursor: Point) => boolean
  onStep: (step: TutorialStep, index: number) => void
  onSuccess?: (step: TutorialStep) => void
  onGrab?: (held: boolean) => void
  onExit: (result: TutorialResult) => void
  feedbackMs?: number
}
export type TutorialOptions = {
  language?: 'en' | 'zh'
  background?: 'garden' | 'camera'
  gardenUrl?: string
  sound?: boolean
  signal?: AbortSignal
  onPreferences?: (preferences: {
    language: 'zh' | 'en'
    background: 'garden' | 'camera'
    sound: boolean
  }) => void
}
/** UI-independent lesson. The caller owns camera permissions and rendering. */
export function createTutorial(engine: Engine, options: LessonOptions) {
  let index = 0,
    closed = false,
    locked = false,
    owner = -1,
    dragged = false
  let timer: ReturnType<typeof setTimeout> | undefined
  const off: Array<() => void> = []
  function release() {
    if (owner !== -1) options.onGrab?.(false)
    owner = -1
    dragged = false
  }
  function exit(result: TutorialResult) {
    if (closed) return
    closed = true
    clearTimeout(timer)
    off.forEach((cancel) => cancel())
    release()
    options.onExit(result)
  }
  function pass() {
    if (closed || locked) return
    locked = true
    release()
    options.onSuccess?.(steps[index])
    timer = setTimeout(() => {
      if (closed) return
      index++
      locked = false
      options.onStep(steps[index], index)
      if (steps[index] === 'finish') {
        locked = true
        options.onSuccess?.('finish')
        timer = setTimeout(() => exit('completed'), 1300)
      }
    }, options.feedbackMs ?? 650)
  }
  function event(name: string, fn: (e: GestureEvent) => void) {
    off.push(
      engine.on(name, (e) => {
        if (!locked && !closed && e.primary) fn(e)
      }),
    )
  }
  for (const key of ['openPalm', 'openPalm:move'])
    event(key, () => {
      if (steps[index] === 'palm') pass()
    })
  for (const key of ['point', 'point:move'])
    event(key, (e) => {
      if (steps[index] === 'point' && options.hit('source', e.hand.cursor)) pass()
    })
  event('pinch:start', (e) => {
    if (
      (steps[index] === 'pinch' || steps[index] === 'drag') &&
      options.hit('source', e.hand.cursor)
    ) {
      owner = e.hand.id
      options.onGrab?.(true)
    }
  })
  event('drag:start', (e) => {
    if (owner === e.hand.id) dragged = true
  })
  event('pinch:end', (e) => {
    if (e.hand.id !== owner) return
    const pickup = steps[index] === 'pinch'
    const valid =
      !e.cancelled &&
      (pickup || dragged) &&
      options.hit(pickup ? 'source' : 'destination', e.hand.cursor)
    release()
    if (valid) pass()
  })
  event('lost', release)
  event('swipeDown', () => {
    if (steps[index] === 'swipe') pass()
  })
  for (const key of ['fist', 'fist:move'])
    event(key, () => {
      if (steps[index] === 'fist') pass()
    })
  options.onStep(steps[index], index)
  return {
    get step() {
      return steps[index]
    },
    cameraReady() {
      if (index === 0) pass()
    },
    skip() {
      exit('skipped')
    },
  }
}
