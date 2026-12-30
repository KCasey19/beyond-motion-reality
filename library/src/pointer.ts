import type { Engine, GestureEvent } from './engine.js'
export type PointerOptions = {
  root?: HTMLElement
  dwell?: boolean
  cursor?: boolean
  enabled?: () => boolean
}
/** Opt-in DOM bridge. Synthetic events are untrusted. No global OS input. */
export function bindPointer(engine: Engine, options: PointerOptions = {}) {
  const root = options.root ?? document.body
  const cursor = document.createElement('div')
  cursor.style.cssText =
    'pointer-events:none;position:fixed;display:none;z-index:2147483647;box-sizing:border-box;width:18px;height:18px;margin:-9px;border:2px solid #eda900;border-radius:50%;box-shadow:0 0 0 1px white,0 1px 5px #0003;'
  if (options.cursor !== false) root.append(cursor)
  let down: Element | null = null,
    hover: Element | null = null,
    drag = false,
    owner = -1
  let x = 0,
    y = 0
  function dispatch(target: Element, type: string) {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        clientX: x,
        clientY: y,
        pointerId: 10001,
        pointerType: 'hand',
        buttons: type === 'pointerdown' || (type === 'pointermove' && down) ? 1 : 0,
        cancelable: true,
      }),
    )
  }
  function hit() {
    const el = document.elementFromPoint(x, y)
    if (!el || !root.contains(el)) return null
    return el.closest('button,a,input,textarea,select,label,[role=button],[data-bro]') ?? el
  }
  function clear() {
    const el = down
    down = null
    drag = false
    owner = -1
    hover?.removeAttribute('data-bro-hover')
    hover = null
    cursor.style.display = 'none'
    if (el) dispatch(el, 'pointercancel')
  }
  function click(el: Element | null) {
    if (el instanceof HTMLElement && root.contains(el)) {
      if (el.matches('input,textarea,select')) el.focus()
      el.click()
    }
  }
  const allowed = () => options.enabled?.() ?? true
  const off = [
    engine.on('pointer', (e) => {
      if (!e.primary) return
      if (!allowed()) {
        clear()
        return
      }
      const p = e.hand.cursor
      x = p.x * (innerWidth - 1)
      y = p.y * (innerHeight - 1)
      cursor.style.display = 'block'
      cursor.style.left = x + 'px'
      cursor.style.top = y + 'px'
      cursor.style.background = down ? '#eda900' : 'transparent'
      const el = hit()
      if (hover !== el) {
        hover?.removeAttribute('data-bro-hover')
        hover = el
        hover?.setAttribute('data-bro-hover', '')
      }
      const target = down ?? el
      if (target) dispatch(target, 'pointermove')
    }),
    engine.on('pinch:start', (e) => {
      if (!e.primary || !allowed()) return
      owner = e.hand.id
      drag = false
      down = hit()
      if (down) dispatch(down, 'pointerdown')
    }),
    engine.on('drag', (e) => {
      if (owner === e.hand.id) drag = true
    }),
    engine.on('pinch:end', (e: GestureEvent) => {
      if (owner !== e.hand.id) return
      if (e.cancelled || !allowed()) {
        clear()
        return
      }
      const el = down,
        activate = el && el === hit() && !drag
      down = null
      owner = -1
      if (el) dispatch(el, 'pointerup')
      if (activate) click(el)
    }),
    engine.on('dwell', (e) => {
      if (options.dwell && e.primary && allowed() && !down) click(hit())
    }),
    engine.on('lost', (e) => {
      if (e.primary) clear()
    }),
  ]
  return () => {
    off.forEach((fn) => fn())
    clear()
    cursor.remove()
  }
}
