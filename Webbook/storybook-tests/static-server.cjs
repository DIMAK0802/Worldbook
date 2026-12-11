// Serve only the generated Storybook site on loopback. Playwright owns and stops this process.
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.resolve(__dirname, '../storybook-static');
const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.mjs': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff': 'font/woff', '.woff2': 'font/woff2', '.wasm': 'application/wasm' };

http.createServer((req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    const file = path.resolve(root, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!file.startsWith(root + path.sep)) throw Error('Outside Storybook static directory');
    const body = fs.readFileSync(file);
    res.setHeader('content-type', mime[path.extname(file)] || 'application/octet-stream');
    res.end(body);
  } catch {
    res.writeHead(404); res.end();
  }
}).listen(6006, '127.0.0.1');
