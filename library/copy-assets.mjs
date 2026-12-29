#!/usr/bin/env node
import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
const dir = process.argv[2] || 'public/bro'
mkdirSync(dir, { recursive: true })
for (const file of ['hand_landmarker.task', 'Apache-2.0.txt'])
  copyFileSync(new URL('./assets/' + file, import.meta.url), join(dir, file))
for (const prefix of [
  'vision_wasm_internal',
  'vision_wasm_nosimd_internal',
  'vision_wasm_module_internal',
]) {
  for (const ext of ['js', 'wasm']) {
    const file = prefix + '.' + ext
    copyFileSync(
      fileURLToPath(import.meta.resolve('@mediapipe/tasks-vision/' + file)),
      join(dir, file),
    )
  }
}
