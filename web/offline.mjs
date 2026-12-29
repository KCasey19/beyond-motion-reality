import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
const root = new URL('./dist/', import.meta.url)
const notices = [
  'react',
  'react-dom',
  'scheduler',
  'lucide-react',
  '@fontsource/barlow-condensed',
].map(
  (name) =>
    name +
    '\n' +
    readFileSync(new URL('../node_modules/' + name + '/LICENSE', import.meta.url), 'utf8'),
)
writeFileSync(
  new URL('notices.txt', root),
  ['MediaPipe Tasks Vision (Apache License 2.0) – /bro/Apache-2.0.txt', ...notices].join('\n\n'),
)
const list = readdirSync(root, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && f.name !== 'sw.js')
  .map((f) => f.parentPath.slice(root.pathname.length - 1) + '/' + f.name)
  .map((s) => s.replace(/^\/*/, '/'))
const hash = createHash('sha256')
for (const path of list) {
  hash.update(path)
  hash.update(readFileSync(new URL(path.slice(1), root)))
}
const cache = 'bro-desktop-' + hash.digest('hex').slice(0, 16)
writeFileSync(
  new URL('sw.js', root),
  `
const key=${JSON.stringify(cache)},files=${JSON.stringify(list)}
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith('bro-desktop-')&&k!==key)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 const p=u.pathname==='/'?'/index.html':u.pathname
 if(e.request.method==='GET'&&u.origin===location.origin&&files.includes(p))e.respondWith(caches.open(key).then(c=>c.match(p)).then(v=>v||fetch(e.request)))
})
`,
)
