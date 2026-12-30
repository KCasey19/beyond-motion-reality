import type { Engine } from './engine.js'
import type { Point } from './hand.js'
import { MenuSounds, type MenuCue } from './chimes.js'
import { menuCSS } from './menu-style.js'

export interface MenuItem {
  id: string
  label: string
  description?: string
  /** Return a new element for each occurrence. Strings are plain text. */
  icon?: string | (() => Element)
  children?: MenuItem[]
  preferred?: number
  disabled?: boolean
}
export interface SpatialMenuOptions {
  items: MenuItem[]
  name?: string
  theme?: 'bro' | { accent?: string; ink?: string }
  landscape?: boolean
  sound?: boolean | MenuSounds
  animation?: boolean
  hoverMs?: number
  onSelect?: (item: MenuItem, path: MenuItem[]) => void
  onChange?: (path: MenuItem[]) => void
  onVisibility?: (open: boolean) => void
}
function element(tag: string, cls: string) {
  const el = document.createElement(tag)
  el.className = 'bro-' + cls
  return el
}
function glyph(item: MenuItem) {
  const el = element('span', 'glyph')
  el.setAttribute('aria-hidden', 'true')
  el.append(typeof item.icon === 'function' ? item.icon() : (item.icon ?? item.label.slice(0, 1)))
  return el
}
const clamp = (x: number, max: number) => Math.max(0, Math.min(x, max))
const rowHeight = 38,
  railPitch = 63

/** An optional three-tier DOM launcher. Coordinates are CSS pixels in the viewport. */
export class SpatialMenu {
  readonly element = element('section', 'menu')
  private card = element('div', 'card')
  private tiers = ['rail', 'list bro-branch', 'list bro-leaves'].map((cls) =>
    element('div', 'tier bro-' + cls),
  )
  private abort = new AbortController()
  private cleanups = new Set<() => void>()
  private audio: MenuSounds
  private timers = new Set<number>()
  private hovered?: HTMLButtonElement
  private hoverTimer = 0
  private drag?: { x: number; y: number; origin: Point; id: number; moved: boolean }
  private suppressClick = false
  private choices: number[] = []
  private center?: Point
  private scale = 1
  private anchorX = 0
  private anchorY = 0
  private factor = 1
  private height: number
  private width: number
  private rootX: number
  private rootY: number
  private previous?: HTMLElement
  private animated: boolean
  private get path() {
    const result: MenuItem[] = []
    let list = this.options.items
    for (const i of this.choices) {
      if (!list[i]) break
      result.push(list[i])
      list = list[i].children ?? []
    }
    return result
  }
  get visible() {
    return !this.element.hidden
  }
  get zoom() {
    return this.factor
  }
  constructor(private options: SpatialMenuOptions) {
    const { items, name, sound, theme } = options
    if (!items.length) throw new Error('SpatialMenu needs at least one item')
    const second = items.flatMap((i) => i.children ?? [])
    if (second.some((i) => i.children?.some((j) => j.children?.length)))
      throw new Error('SpatialMenu supports three tiers')
    this.audio = sound instanceof MenuSounds ? sound : new MenuSounds(sound !== false)
    this.animated =
      options.animation !== false && !matchMedia('(prefers-reduced-motion: reduce)').matches
    this.rootX = name === undefined ? 26 : 249
    this.rootY =
      name === undefined
        ? Math.max(26, Math.max(...[...items, ...second].map((i) => i.children?.length ?? 0)) * 19)
        : 173
    this.height = Math.max(
      this.rootY + railPitch * (items.length - 1) + 26,
      name === undefined ? 0 : 344,
      ...[...items, ...second].map((i) => (i.children?.length ?? 0) * rowHeight),
    )
    this.width =
      this.rootX + (second.length ? (second.some((i) => i.children?.length) ? 343 : 193) : 26)
    this.element.hidden = true
    this.element.setAttribute('aria-label', 'Spatial menu')
    if (theme && theme !== 'bro') {
      if (theme.accent) this.element.style.setProperty('--gold', theme.accent)
      if (theme.ink) this.element.style.setProperty('--ink', theme.ink)
    }
    this.setLandscape(!!options.landscape)
    const style = document.createElement('style')
    style.textContent = menuCSS
    this.element.append(style, ...this.tiers)
    if (name !== undefined) {
      const title = element('div', 'name'),
        figure = element('div', 'figure')
      title.textContent = name
      figure.setAttribute('aria-hidden', 'true')
      figure.innerHTML =
        '<svg viewBox="0 0 52 124"><path d="M20 5 23 1 29 1 32 5 31 15 29 16 30 20 42 23 50 70 45 70 37 39 36 54 46 116 52 119 52 122 37 122 26 67 15 122 0 122 0 119 6 116 16 54 15 39 7 70 2 70 10 23 22 20 23 16 21 15Z"/></svg>'
      for (let i = 0; i < 12; i++) {
        const slot = element('i', 'slot'),
          angle = (i * Math.PI) / 6
        slot.style.left = 98 + Math.sin(angle) * 79 + 'px'
        slot.style.top = 98 - Math.cos(angle) * 79 + 'px'
        figure.append(slot)
      }
      this.card.append(title, figure, element('div', 'detail'))
      this.element.append(this.card)
    }
    document.body.append(this.element)
    const event = { signal: this.abort.signal }
    window.addEventListener('resize', this.layout, event)
    window.addEventListener('keydown', this.key, event)
    window.addEventListener('pointermove', this.move, event)
    window.addEventListener('pointerup', this.release, event)
    window.addEventListener('pointercancel', this.release, event)
    window.addEventListener('blur', this.clearHover, event)
    this.element.addEventListener('pointerleave', this.clearHover, event)
    this.element.addEventListener(
      'wheel',
      (e) => {
        if (e.ctrlKey) return
        e.preventDefault()
        this.resize(this.factor * Math.exp(-e.deltaY * 0.0015))
      },
      { ...event, passive: false },
    )
  }
  /** Pointer activation is independent. Call motion.enablePointer() for pinch control. */
  bind(motion: Engine, enabled: () => boolean = () => true) {
    let start: number | undefined
    const off = [
      motion.on('menuOpen', (e) => {
        if (enabled() && !this.visible)
          this.open({ x: e.hand.cursor.x * innerWidth, y: e.hand.cursor.y * innerHeight })
      }),
      motion.on('menuClose', () => {
        if (enabled()) this.close()
      }),
      motion.on('zoom', () => {
        if (enabled() && this.visible) start = this.factor
      }),
      motion.on('zoom:move', (e) => {
        if (enabled() && this.visible && start !== undefined) this.resize(start * e.value)
      }),
      motion.on('zoom:end', () => {
        start = undefined
      }),
      motion.on('lost', (e) => {
        if (e.primary) this.clearHover()
      }),
    ]
    const cleanup = () => {
      off.forEach((fn) => fn())
      this.cleanups.delete(cleanup)
    }
    this.cleanups.add(cleanup)
    return cleanup
  }
  setLandscape(value: boolean) {
    this.element.classList.toggle('bro-landscape', value)
  }
  setName(value: string) {
    const title = this.card.querySelector('.bro-name')
    if (title) title.textContent = value
  }
  resize(factor: number) {
    if (!Number.isFinite(factor)) return
    this.factor = Math.max(0.65, Math.min(1.8, factor))
    this.layout()
  }
  private layout = () => {
    if (!this.visible) return
    const portrait =
      this.options.name !== undefined && innerWidth < 600 && innerHeight > innerWidth * 1.25
    this.element.classList.toggle('bro-portrait', portrait)
    const width = portrait ? Math.max(198, this.width - 223) : this.width
    const height = this.height + (portrait ? 354 : 0)
    this.element.style.width = width + 'px'
    this.element.style.height = height + 'px'
    this.anchorX = portrait ? 26 : this.rootX
    this.anchorY = this.rootY + (portrait ? 354 : 0)
    const fit = Math.min((innerWidth - 10) / width, (innerHeight - 2) / height)
    const base = portrait
      ? Math.min((innerWidth - 20) / width, (innerHeight - 24) / height)
      : Math.min(1.55, innerWidth / 736, innerHeight / 471)
    this.factor = Math.min(this.factor, fit / Math.max(0.01, base))
    const s = (this.scale = Math.max(0.01, Math.min(fit, base * this.factor)))
    const offset = portrait || this.options.name === undefined ? 0 : s
    const x = this.center
      ? this.center.x - this.anchorX * s
      : (innerWidth - width * s) / 2 - 19 * offset
    const y = this.center
      ? this.center.y - this.anchorY * s
      : (innerHeight - height * s) / 2 + 10 * offset
    this.element.style.left = 5 + clamp(x - 5, innerWidth - width * s - 10) + 'px'
    this.element.style.top = 1 + clamp(y - 1, innerHeight - height * s - 2) + 'px'
    this.element.style.transform = 'scale(' + s + ')'
  }
  private later(cue: MenuCue, delay: number, step = 0) {
    const task = window.setTimeout(() => {
      this.timers.delete(task)
      this.audio.play(cue, step)
    }, delay)
    this.timers.add(task)
  }
  private clearHover = () => {
    clearTimeout(this.hoverTimer)
    this.hovered = undefined
  }
  private cancel() {
    this.clearHover()
    this.drag = undefined
    this.timers.forEach((t) => clearTimeout(t))
    this.timers.clear()
  }
  private move = (e: PointerEvent) => {
    if (!this.visible) return
    const d = this.drag
    if (d) {
      if (e.pointerId !== d.id) return
      const dx = e.clientX - d.x,
        dy = e.clientY - d.y
      if (!d.moved && Math.hypot(dx, dy) < 6) return
      d.moved = true
      this.center = { x: d.origin.x + dx, y: d.origin.y + dy }
      this.layout()
      return
    }
    const button = e.target instanceof Element ? e.target.closest('button') : null
    if (button === this.hovered) return
    this.clearHover()
    if (!button || !this.element.contains(button) || e.buttons || e.pointerType === 'touch') return
    this.hovered = button
    if (button.getAttribute('aria-pressed') === 'true') return
    this.audio.play('hover')
    this.hoverTimer = window.setTimeout(() => {
      if (e.pointerType === 'hand' && !button.hasAttribute('data-bro-hover')) return
      if (this.hovered === button && button.isConnected)
        this.choose(+button.dataset.depth!, +button.dataset.index!, false)
    }, this.options.hoverMs ?? 400)
  }
  private release = (e: PointerEvent) => {
    if (this.drag?.id !== e.pointerId) return
    this.suppressClick = this.drag.moved
    this.drag = undefined
  }
  private key = (e: KeyboardEvent) => {
    if (!this.visible || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
    if (e.target instanceof Element && e.target.closest('input,textarea,select,[contenteditable]'))
      return
    if (e.key === 'Escape') {
      this.close()
      e.preventDefault()
      return
    }
    if (['+', '=', '-'].includes(e.key)) {
      this.resize(this.factor + (e.key === '-' ? -0.1 : 0.1))
      e.preventDefault()
      return
    }
    if (!e.key.startsWith('Arrow') && e.key !== 'Enter') return
    const target = document.activeElement as HTMLElement | null
    const focused = target && this.element.contains(target) && target.dataset.depth !== undefined
    let depth = focused ? +target.dataset.depth! : 0
    if (e.key === 'Enter' && focused) return
    e.preventDefault()
    if (e.key === 'ArrowRight') depth = Math.min(depth + 1, this.path.length - 1)
    if (e.key === 'ArrowLeft') {
      depth = Math.max(depth - 1, 0)
      this.audio.play('back')
    }
    const tier = this.tiers[depth]
    const n = tier.childElementCount
    const delta = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0
    const i = (this.choices[depth] + delta + n) % n
    if (delta) this.choose(depth, i, false)
    const button = tier.children[i] as HTMLButtonElement
    button.focus({ preventScroll: true })
    if (e.key === 'Enter') button.click()
  }
  open(position?: Point, path: number[] = []) {
    this.cancel()
    if (!this.visible)
      this.previous =
        document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    this.element.hidden = false
    this.center = position
    this.choices = path.slice(0, 3).map((n) => (Number.isInteger(n) ? n : 0))
    this.layout()
    this.audio.play('open')
    this.render(0)
    if (this.previous?.matches('input,textarea,select,[contenteditable]')) this.previous.blur()
    this.options.onVisibility?.(true)
  }
  close() {
    if (!this.visible) return
    this.cancel()
    if (this.element.contains(document.activeElement)) this.previous?.focus({ preventScroll: true })
    this.element.hidden = true
    this.audio.play('close')
    this.options.onVisibility?.(false)
  }
  destroy() {
    this.cancel()
    this.abort.abort()
    this.cleanups.forEach((fn) => fn())
    if (!(this.options.sound instanceof MenuSounds)) this.audio.destroy()
    this.element.hidden = true
    this.element.remove()
  }
  private choose(depth: number, index: number, activate: boolean) {
    const item = depth === 0 ? this.options.items[index] : this.path[depth - 1].children![index]
    if (item.disabled) {
      if (activate) this.audio.play('invalid')
      return
    }
    if (this.choices[depth] !== index) {
      this.choices = this.choices.slice(0, depth)
      this.choices.push(index)
      this.render(depth + 1)
      if (item.children?.length) this.audio.play('submenu')
    }
    if (activate && !item.children?.length) {
      this.audio.play('select')
      this.options.onSelect?.(item, this.path)
    }
  }
  private render(from: number) {
    let items = this.options.items,
      y = this.rootY,
      delay = 0
    this.tiers.forEach((tier, depth) => {
      if (depth >= from) tier.replaceChildren()
      tier.hidden = !items.length
      tier.style.display = items.length ? 'flex' : 'none'
      if (!items.length) {
        this.choices.length = Math.min(this.choices.length, depth)
        return
      }
      const parent = this.path[depth - 1]
      const preferred = clamp(Math.floor(parent?.preferred ?? 0), items.length - 1)
      const active = (this.choices[depth] = clamp(
        this.choices[depth] ?? preferred,
        items.length - 1,
      ))
      const top = depth
        ? clamp(y - preferred * rowHeight - 18, this.height - rowHeight * items.length)
        : y - 26
      tier.style.top = top + 'px'
      tier.style.left = this.rootX + [-26, 52, 202][depth] + 'px'
      const pitch = depth ? rowHeight : railPitch
      // Leave hit targets stationary while exploring the list. Only show
      // a connector if it actually joins the selected parent and child.
      const parentY = y
      y = top + pitch * active + (depth ? 18 : 26)
      tier.classList.toggle('bro-aligned', Math.abs(parentY - y) < 19)
      if (!depth) {
        this.card.style.top = clamp(y - 173, this.height - 344) + 'px'
        this.card.style.setProperty(
          '--arrow',
          Math.min(331, y - parseFloat(this.card.style.top)) + 'px',
        )
      }
      items.forEach((item, i) => {
        if (depth >= from) {
          const btn = document.createElement('button')
          btn.type = 'button'
          btn.dataset.index = String(i)
          btn.dataset.depth = String(depth)
          btn.dataset.id = item.id
          btn.setAttribute('aria-label', item.label)
          btn.setAttribute('aria-disabled', String(!!item.disabled))
          btn.append(glyph(item))
          if (depth) {
            const label = element('span', 'label')
            label.textContent = item.label
            btn.append(label)
          } else {
            btn.title = item.label
            btn.onpointerdown = (e) => {
              if (e.button !== 0) return
              this.clearHover()
              this.suppressClick = false
              const r = this.element.getBoundingClientRect()
              this.drag = {
                id: e.pointerId,
                x: e.clientX,
                y: e.clientY,
                moved: false,
                origin: {
                  x: r.left + this.anchorX * this.scale,
                  y: r.top + this.anchorY * this.scale,
                },
              }
              if (e.isTrusted) btn.setPointerCapture(e.pointerId)
            }
          }
          btn.onclick = (e) => {
            this.clearHover()
            if (!depth && this.suppressClick && e.detail) {
              this.suppressClick = false
              return
            }
            this.choose(depth, i, true)
          }
          tier.append(btn)
          if (this.animated) {
            const wait = delay + i * (depth ? 33 : 56)
            btn.animate(
              depth
                ? [
                    { transform: 'scaleX(0)', transformOrigin: 'left' },
                    { transform: 'scaleX(1)', transformOrigin: 'left' },
                  ]
                : [
                    { transform: 'translateY(-27px) scale(0)' },
                    { transform: 'translateY(2px) scale(1.06)', offset: 0.74 },
                    { transform: 'none' },
                  ],
              { duration: 175, delay: wait, fill: 'backwards', easing: 'ease-out' },
            )
            if (!depth) this.later('icon', wait, i)
          }
        }
        tier.children[i].setAttribute('aria-pressed', String(active === i))
      })
      if (depth >= from) delay += items.length * (depth ? 33 : 56)
      items = items[active].children ?? []
    })
    const path = this.path,
      leaf = path.at(-1)!
    if (this.options.name !== undefined) {
      const selected = (4 + this.choices.reduce((a, b) => a + b, 0)) % 12
      this.card
        .querySelectorAll('.bro-slot')
        .forEach((slot, i) => slot.classList.toggle('marked', i === selected))
      const title = element('div', 'title'),
        desc = element('div', 'description')
      title.append(glyph(leaf), leaf.label)
      desc.textContent = leaf.description ?? path.map((p) => p.label).join(' / ')
      this.card.querySelector('.bro-detail')!.replaceChildren(title, desc)
      if (!from && this.animated)
        this.card.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
          duration: 190,
          delay: 130,
          easing: 'ease-out',
          fill: 'backwards',
        })
    }
    this.options.onChange?.(path)
  }
}
