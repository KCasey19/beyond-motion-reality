import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
const root = new URL('./dist/', import.meta.url)
const notices = [
  'three',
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
  .map((f) => f.parentPath.slice(fileURLToPath(root).length - 1) + '/' + f.name)
  .map((s) => s.replace(/^\/*/, '/'))
const hash = createHash('sha256')
for (const path of list) {
  hash.update(path)
  hash.update(readFileSync(new URL(path.slice(1), root)))
}
const hashId = hash.digest('hex').slice(0, 16)
writeFileSync(
  new URL('sw.js', root),
  `
const base = new URL(self.registration.scope)
const prefix = 'bro:' + base.pathname + ':'
const key = prefix + '${hashId}'
const files = ${JSON.stringify(list)}.map(name=>new URL(name.slice(1),base).href)
const entry = new URL('index.html',base).href
self.addEventListener('install',e=>e.waitUntil(caches.open(key).then(c=>c.addAll(files.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil((async()=>{
 for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==key)await caches.delete(k)
 await self.clients.claim()
})()))
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET')return
 const u=new URL(e.request.url)
 u.search='';u.hash=''
 const path=u.href===base.href?entry:u.href
 if(!files.includes(path))return
 e.respondWith((async()=>{
  if(path===entry){
    try{const res=await fetch(e.request,{cache:'no-cache'});if(res.ok)return res}catch{}
  }
  return (await caches.open(key)).match(path).then(v=>v||fetch(e.request))
 })())
})
`,
)
