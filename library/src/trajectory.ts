import { dist, pose, type Frame, type Hand, type Point } from './hand.js'
import type { GestureRule } from './engine.js'

/** Compact, temporary recording. No video frames. Keep one track per recording. */
export type MotionSample = Point & { time: number; shape: number[] }
export function sampleMotion(hand: Hand, frame: Frame): MotionSample {
  const palm = hand.landmarks[9]
  return { x: palm.x * frame.aspect, y: palm.y, time: frame.time, shape: pose(hand, frame.aspect) }
}
function resample(path: MotionSample[]) {
  let index = 0
  const first = path[0],
    duration = path.at(-1)!.time - first.time
  return Array.from({ length: 12 }, (_, n) => {
    const t = first.time + (duration * n) / 11
    while (index < path.length - 2 && path[index + 1].time < t) index++
    const a = path[index],
      b = path[index + 1],
      k = (t - a.time) / Math.max(1, b.time - a.time)
    return {
      x: a.x + (b.x - a.x) * k - first.x,
      y: a.y + (b.y - a.y) * k - first.y,
      shape: a.shape.map((v, j) => v + (b.shape[j] - v) * k),
    }
  })
}

/** Match relative palm travel and finger shape over a bounded sliding window. */
export function matchMotion(recording: MotionSample[], tolerance = 0.1): GestureRule {
  const duration = recording.length ? recording.at(-1)!.time - recording[0].time : 0
  if (
    recording.length < 5 ||
    duration < 350 ||
    duration > 4000 ||
    recording.some((v, i) => !Number.isFinite(v.time) || (i && v.time <= recording[i - 1].time))
  )
    throw RangeError('Record 350–4000 ms of continuous motion')
  const reference = resample(recording)
  const extent = Math.max(...reference.map((v) => Math.hypot(v.x, v.y)))
  if (extent < 0.14) throw RangeError('Move palm farther')
  const tracks = new Map<number, { path: MotionSample[]; matched: number }>()
  return (hand, frame) => {
    for (const id of tracks.keys()) if (!frame.hands.some((h) => h.id === id)) tracks.delete(id)
    let state = tracks.get(hand.id)
    if (!state || frame.time <= (state.path.at(-1)?.time ?? -Infinity)) {
      state = { path: [], matched: -Infinity }
      tracks.set(hand.id, state)
    }
    const { path, matched } = state
    path.push(sampleMotion(hand, frame))
    while (path.length > 2 && frame.time - path[1].time > duration * 1.25) path.shift()
    if (frame.time - matched < 230) return true
    if (frame.time - matched < duration * 0.8) return false
    for (const ratio of [1, 0.8, 1.2]) {
      const window = duration * ratio
      if (frame.time - path[0].time < window * 0.94) continue
      let start = 0
      while (start < path.length - 2 && frame.time - path[start + 1].time >= window) start++
      const actual = resample(path.slice(start))
      let error = 0,
        travel = 0
      for (const [i, step] of actual.entries()) {
        const ref = reference[i]
        travel = Math.max(travel, Math.hypot(step.x, step.y))
        const shapeError =
          step.shape.reduce((sum, v, j) => sum + (v - ref.shape[j]) ** 2, 0) / step.shape.length
        error += dist(step, ref) ** 2 + 0.08 * shapeError
      }
      if (travel >= extent * 0.6 && Math.sqrt(error / reference.length) < tolerance) {
        state.matched = frame.time
        return true
      }
    }
    return false
  }
}
