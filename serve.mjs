import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { extname } from 'node:path'
const base = new URL('./web/dist/', import.meta.url)
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.txt': 'text/plain',
}
const port = Number(process.env.PORT || 4173)
const host = process.env.HOST || '127.0.0.1'
const server = createServer((req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname
    const file = new URL(path === '/' ? 'index.html' : '.' + path, base)
    if (!file.href.startsWith(base.href) || !statSync(file).isFile()) throw Error()
    res.writeHead(200, {
      'Content-Type': types[extname(file.pathname)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'Permissions-Policy': 'camera=(self), microphone=()',
      'X-Content-Type-Options': 'nosniff',
    })
    createReadStream(file)
      .on('error', () => res.destroy())
      .pipe(res)
  } catch {
    res.writeHead(404)
    res.end('Not found')
  }
})
server.listen(port, host, () => console.log('BRO → http://' + host + ':' + port))
