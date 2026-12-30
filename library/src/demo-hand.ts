import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { TutorialStep } from './tutorial.js'

/** Articulated, local-space finger joints. Palm normal points toward the viewer. */
export function makeHand(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'low-power',
  })
  renderer.setSize(512, 512, false)
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-3.35, 3.35, 3.35, -3.35, 0.1, 50)
  camera.position.z = 12
  scene.add(new T.HemisphereLight(0xe2f6ff, 0x9cb7d4, 1.85))
  for (const [x, y, z, color, strength] of [
    [-3, 5, 4, 0xfff4df, 2.5],
    [3, 1, -2, 0x70dcff, 4],
    [3, -2, 2, 0xffcc96, 0.6],
  ]) {
    const light = new T.DirectionalLight(color, strength)
    light.position.set(x, y, z)
    scene.add(light)
  }
  const root = new T.Group()
  scene.add(root)
  const material = (color: number, metalness: number) =>
    new T.MeshStandardMaterial({ color, roughness: 0.34, metalness })
  const shell = material(0xf6fcff, 0.2),
    pad = material(0xb7ccdf, 0.38),
    joint = material(0x203349, 0.54)
  const glow = new T.MeshBasicMaterial({ color: 0xffa527 })
  function part(
    parent: T.Object3D,
    shape: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
  ) {
    const obj = new T.Mesh(shape, mat)
    obj.position.set(x, y, z)
    parent.add(obj)
    return obj
  }
  const round = (x: number, y: number, z: number, r = 0.12) => new RoundedBoxGeometry(x, y, z, 3, r)
  const ball = new T.SphereGeometry(1, 18, 12)
  part(root, round(1.25, 0.69, 0.87, 0.18), shell, 0, -1.79, 0)
  part(root, round(1.32, 0.17, 0.92, 0.07), joint, 0, -1.58, 0)
  part(root, round(1.3, 0.05, 0.93, 0.02), glow, 0, -1.59, 0)
  part(root, round(1.05, 0.45, 0.65), joint, 0, -1.34, 0)
  part(root, round(1.96, 1.89, 0.68, 0.29), joint, 0, -0.34, 0)
  part(root, round(2.07, 1.4, 0.77, 0.22), shell, 0, -0.12, 0)
  part(root, round(1.72, 1.13, 0.75, 0.28), shell, 0, -0.78, 0)
  part(root, round(0.86, 1.35, 0.47, 0.23), pad, -0.57, -0.69, 0.25).rotation.z = 0.38
  part(root, round(0.64, 1.16, 0.38, 0.18), pad, 0.61, -0.69, 0.25).rotation.z = -0.25
  part(root, new T.CylinderGeometry(0.39, 0.39, 0.14, 48), joint, 0, -0.31, 0.42).rotation.x =
    Math.PI / 2
  part(root, new T.TorusGeometry(0.3, 0.024, 8, 48), glow, 0, -0.31, 0.502)
  part(root, round(0.23, 0.23, 0.04, 0.02), glow, 0, -0.31, 0.508).rotation.z = Math.PI / 4
  function bone(
    parent: T.Group,
    x: number,
    y: number,
    z: number,
    length: number,
    w: number,
    tip = false,
  ) {
    const b = new T.Group()
    parent.add(b)
    b.position.set(x, y, z)
    part(b, ball, joint, 0, 0, 0).scale.setScalar(w * 0.47)
    part(b, round(w, length - 0.048, w * 0.96, w * 0.34), shell, 0, length / 2, 0)
    part(
      b,
      round(0.74 * w, length * 0.62, w * 0.23, w * 0.09),
      tip ? glow : pad,
      0,
      length * 0.54,
      w * 0.41,
    )
    return b
  }
  const fingers = [0.95, 1.05, 0.98, 0.8].map((scale, i) => {
    const w = [0.443, 0.46, 0.43, 0.36][i]
    const a = bone(
      root,
      [-0.762, -0.251, 0.248, 0.712][i],
      [0.55, 0.59, 0.54, 0.43][i],
      0,
      scale * 0.9,
      w,
    )
    const b = bone(a, 0, scale * 0.9, 0, scale * 0.64, w * 0.95)
    const c = bone(b, 0, scale * 0.64, 0, scale * 0.53, w * 0.9, true)
    const end = new T.Object3D()
    end.position.y = scale * 0.53
    c.add(end)
    return { a, b, c, end }
  })
  const base = new T.Vector3(-0.82, -0.87, 0.27)
  const thumb = bone(root, base.x, base.y, base.z, 1.05, 0.54)
  const tip = bone(thumb, 0, 1.05, 0, 0.82, 0.49, true)
  const up = new T.Vector3(0, 1, 0)
  function oppose(target: T.Vector3) {
    const v = target.sub(base),
      d = Math.min(1.868, v.length())
    const unit = v.normalize()
    const a = (d * d + 1.05 ** 2 - 0.82 ** 2) / (2 * d)
    const side = new T.Vector3(-0.92, -0.35, 0.55)
    side.addScaledVector(unit, -unit.dot(side)).normalize()
    const elbow = unit
      .clone()
      .multiplyScalar(a)
      .addScaledVector(side, Math.sqrt(Math.max(0, 1.05 ** 2 - a * a)))
    thumb.quaternion.setFromUnitVectors(up, elbow.clone().normalize())
    tip.quaternion.setFromUnitVectors(
      up,
      unit
        .multiplyScalar(d)
        .sub(elbow)
        .normalize()
        .applyQuaternion(thumb.quaternion.clone().invert()),
    )
  }
  let last = -1,
    prev: TutorialStep | undefined,
    start = 0
  function render(t: number, step: TutorialStep, reduced: boolean) {
    if (prev !== step) {
      start = t
      prev = step
      last = -1
    }
    if (last >= 0 && (reduced || t - last < 50)) return
    last = t
    const u = reduced ? 0.48 : ((t - start) % 3200) / 3200
    const s = (a: number, b: number) => T.MathUtils.smootherstep(u, a, b)
    const grip = s(0.07, 0.36) - s(0.68, 0.9)
    const pinch = step === 'pinch' || step === 'drag'
    const dismiss = step === 'dismiss'
    const swipe = step === 'swipe',
      point = step === 'point'
    const curl = pinch ? grip : 0
    const swing = Math.sin(2 * Math.PI * u)
    root.position.set(
      dismiss
        ? -0.8 + 1.9 * (s(0.24, 0.49) - s(0.73, 1))
        : step === 'drag'
          ? 1.08 * (s(0.36, 0.66) - s(0.85, 1)) - 0.54
          : point
            ? 0.48 * swing
            : 0.23,
      -0.3 + (swipe ? 0.75 - 1.45 * (s(0.31, 0.51) - s(0.7, 1)) : 0),
      0,
    )
    root.rotation.set(
      -0.12,
      pinch ? -0.68 : 0.18 + swing * 0.19,
      point ? -0.15 * swing : swipe ? -0.12 : 0.08 + swing * 0.055,
    )
    fingers.forEach(({ a, b, c }, i) => {
      const folded = (point && i > 0) || (swipe && i > 1) || (pinch && i > 0)
      const bend = folded ? 0.95 : 0
      a.rotation.z =
        swipe && i < 2
          ? i === 0
            ? -0.018
            : 0.018
          : [0.155, 0.04, -0.086, -0.23][i] * (1 - bend) * (1 - curl)
      a.rotation.x = 1.37 * bend + (i === 0 ? 0.78 * curl : 0)
      b.rotation.x = 1.62 * bend + 0.06 + (i === 0 ? 1.19 * curl : 0)
      c.rotation.x = 1.17 * bend + 0.07 + (i === 0 ? 0.98 * curl : 0)
    })
    const target = new T.Vector3(-2.19, 0.29, 0.77)
    if (point || swipe) target.set(-0.12, 0.11, 1.52)
    if (curl)
      target.lerp(
        root
          .worldToLocal(fingers[0].end.getWorldPosition(new T.Vector3()))
          .add(new T.Vector3(-0.13, -0.09, 0)),
        curl,
      )
    oppose(target)
    renderer.render(scene, camera)
  }
  return {
    render,
    dispose() {
      scene.traverse((obj) => {
        if (obj instanceof T.Mesh) obj.geometry.dispose()
      })
      for (const m of [shell, pad, joint, glow]) m.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
