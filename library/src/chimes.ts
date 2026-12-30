// Frequency, step interval, decay and peak gain for each cue.
const score = {
  boot: [[392, 587, 784, 988, 1175], 0.077, 0.52, 0.031],
  open: [[660, 988, 1320], 0.05, 0.34, 0.039],
  icon: [[1568], 0, 0.115, 0.014],
  hover: [[1175], 0, 0.105, 0.018],
  select: [[988, 1480], 0.042, 0.24, 0.032],
  submenu: [[784, 1175], 0.043, 0.25, 0.024],
  back: [[1175, 784], 0.05, 0.21, 0.028],
  close: [[1320, 880, 659], 0.057, 0.3, 0.03],
  invalid: [[330, 311], 0.085, 0.12, 0.026],
  complete: [[659, 988, 1319, 1976], 0.078, 0.44, 0.031],
} as const
export type MenuCue = keyof typeof score

/** Call unlock from a click or key press before using hands-free input. */
export class MenuSounds {
  private ctx?: AudioContext
  constructor(public enabled = true) {}
  unlock() {
    if (!this.enabled || typeof AudioContext === 'undefined') return
    try {
      this.ctx ??= new AudioContext()
      if (this.ctx.state === 'suspended') void this.ctx.resume().catch(() => {})
    } catch {
      /* Silent operation when audio is unavailable. */
    }
  }
  play(cue: MenuCue, step = 0) {
    if (!this.enabled) return
    if (!this.ctx && navigator.userActivation?.isActive) this.unlock()
    const c = this.ctx
    if (!c || c.state === 'closed') return
    const [notes, interval, decay, gain] = score[cue]
    notes.forEach((hz, i) => {
      const t = c.currentTime + i * interval
      for (const partial of [1, 2.006]) {
        const tone = c.createOscillator(),
          env = c.createGain()
        const duration = partial === 1 ? decay : decay * 0.51
        tone.frequency.value = hz * partial * 2 ** ((step % 6) / 12)
        env.gain.setValueAtTime(0, t)
        env.gain.linearRampToValueAtTime(partial === 1 ? gain : gain * 0.21, t + 0.006)
        env.gain.exponentialRampToValueAtTime(0.00001, t + duration)
        tone.connect(env).connect(c.destination)
        tone.start(t)
        tone.stop(t + duration + 0.01)
      }
    })
  }
  destroy() {
    void this.ctx?.close()
    this.ctx = undefined
  }
}
