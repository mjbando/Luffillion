// Static local-only preview. Build bundle.js and copy index.html to the preview directory first.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const root = process.env.VOYAGE_PREVIEW_DIR || '/tmp/pg/voyage-preview';
const port = Number(process.env.PORT || 8099);
http.createServer((req, res) => {
  const pathname = new URL(req.url, 'http://preview.invalid').pathname;
  const name = pathname === '/bundle.js' ? 'bundle.js' : 'index.html';
  res.writeHead(200, { 'Content-Type': name.endsWith('.js') ? 'text/javascript; charset=utf-8' : 'text/html; charset=utf-8', 'Cache-Control': 'no-store' });
  const stream = fs.createReadStream(path.join(root, name));
  stream.on('error', () => res.destroy());
  stream.pipe(res);
}).listen(port, '0.0.0.0', () => console.log(`Daily Voyage preview ready on ${port}`));
