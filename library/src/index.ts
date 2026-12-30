import type { TutorialOptions, TutorialResult } from './tutorial.js'
import type { Sample } from './hand.js'
export * from './tutorial.js'
export * from './trajectory.js'
import { Engine, type Config } from './engine.js'
import { bindPointer, type PointerOptions } from './pointer.js'
import type { HandLandmarker } from '@mediapipe/tasks-vision'
export * from './engine.js'
export * from './hand.js'
export * from './pointer.js'

export type MotionOptions = Config & {
  assets?: string
  mirror?: boolean
  fps?: number
  camera?: MediaTrackConstraints
  onError?: (error: unknown) => void
}
export class Motion extends Engine {
  private generation = 0
  private stream?: MediaStream
  private video?: HTMLVideoElement
  private tracker?: HandLandmarker
  private raf = 0
  private unbind?: () => void
  private busy = false
  declare options: MotionOptions
  constructor(options: MotionOptions = {}) {
    super(options)
  }
  private practice?: Engine
  private lessonAbort?: AbortController
  get tutorialActive() {
    return !!this.practice
  }
  get cameraVideo() {
    return this.video
  }
  override feed(samples: Sample[], time = performance.now(), aspect = 1) {
    return this.practice
      ? this.practice.feed(samples, time, aspect)
      : super.feed(samples, time, aspect)
  }
  async startTutorial(options: TutorialOptions = {}): Promise<TutorialResult> {
    if (this.practice || (this.busy && !this.running)) throw Error('Motion is busy')
    if (options.signal?.aborted) return 'skipped'
    const abort = (this.lessonAbort = new AbortController())
    const cancel = () => abort.abort()
    options.signal?.addEventListener('abort', cancel)
    this.reset()
    const engine = (this.practice = new Engine(this.options))
    try {
      const { showTutorial } = await import('./lesson-view.js')
      if (abort.signal.aborted) return 'skipped'
      return await showTutorial(this, engine, { ...options, signal: abort.signal })
    } finally {
      engine.reset()
      this.practice = undefined
      this.lessonAbort = undefined
      options.signal?.removeEventListener('abort', cancel)
    }
  }
  get running() {
    return !!this.tracker && !!this.stream?.active
  }
  enablePointer(options: PointerOptions = {}) {
    this.unbind?.()
    const off = bindPointer(this, options)
    this.unbind = off
    return () => {
      if (this.unbind === off) {
        off()
        this.unbind = undefined
      }
    }
  }
  async start(video = document.createElement('video')) {
    if (this.busy) throw Error('Motion already started')
    if (!navigator.mediaDevices?.getUserMedia) throw Error('Camera requires localhost or HTTPS')
    const token = ++this.generation
    this.busy = true
    const check = () => {
      if (this.generation !== token) throw new DOMException('Stopped', 'AbortError')
    }
    const fail = (error: unknown) => {
      if (this.generation === token) {
        this.stop()
        this.options.onError?.(error)
      }
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: this.options.camera ?? {
          width: { ideal: 960 },
          height: { ideal: 540 },
          facingMode: 'user',
        },
      })
      if (this.generation !== token) stream.getTracks().forEach((t) => t.stop())
      check()
      this.stream = stream
      this.video = video
      stream.getVideoTracks()[0].onended = () => fail(Error('Camera disconnected'))
      video.muted = true
      video.playsInline = true
      video.srcObject = stream
      await video.play()
      check()
      const { FilesetResolver, HandLandmarker } = await import('@mediapipe/tasks-vision')
      const path = (this.options.assets ?? '/bro').replace(/\/$/, '')
      const wasm = await FilesetResolver.forVisionTasks(path)
      check()
      const tracker = await HandLandmarker.createFromOptions(wasm, {
        baseOptions: { modelAssetPath: path + '/hand_landmarker.task' },
        runningMode: 'VIDEO',
        numHands: this.options.maxHands ?? 2,
      })
      if (this.generation !== token) tracker.close()
      check()
      this.tracker = tracker
      let prev = -1,
        last = -Infinity
      const loop = (t: number) => {
        if (token !== this.generation) return
        try {
          if (
            video.readyState >= 2 &&
            prev !== video.currentTime &&
            t - last >= 1000 / (this.options.fps ?? 30) - 1
          ) {
            prev = video.currentTime
            last = t
            const result = tracker.detectForVideo(video, t)
            const mirror = this.options.mirror !== false
            this.feed(
              result.landmarks.map((points, i) => {
                const side = result.handedness[i]?.[0]
                const label = side?.categoryName
                return {
                  landmarks: points.map((p) => ({ x: mirror ? 1 - p.x : p.x, y: p.y, z: p.z })),
                  side: label === 'Left' || label === 'Right' ? label : 'Unknown',
                  score: side?.score ?? 0,
                }
              }),
              t,
              video.videoWidth / video.videoHeight,
            )
          }
          if (this.generation === token) this.raf = requestAnimationFrame(loop)
        } catch (error) {
          fail(error)
        }
      }
      this.raf = requestAnimationFrame(loop)
      return video
    } catch (error) {
      if (token === this.generation) this.stop()
      throw error
    }
  }
  stop() {
    this.generation++
    this.busy = false
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    this.stream?.getTracks().forEach((t) => {
      t.onended = null
      t.stop()
    })
    if (this.video) this.video.srcObject = null
    this.video = undefined
    this.stream = undefined
    this.tracker?.close()
    this.tracker = undefined
    this.reset()
  }
  destroy() {
    this.lessonAbort?.abort()
    this.stop()
    this.unbind?.()
    this.unbind = undefined
  }
}

export * from './spatial-menu.js'
export * from './chimes.js'
