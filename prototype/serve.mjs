// Serves the clickable prototype locally: node prototype/serve.mjs  →  http://localhost:8765
//
// sewing-stash.html is written for Claude Artifacts, which wrap the file in a
// <!doctype html><html><head>…</head><body> skeleton when it is published. Opening
// the raw file directly would render it in quirks mode, so this server adds the
// same kind of skeleton on every request. It reads the file fresh each time, so
// edits show up on a plain reload. No dependencies needed.
import http from 'node:http';
import { readFile } from 'node:fs/promises';

const PORT = Number(process.env.PORT) || 8765;
const PAGE = new URL('./sewing-stash.html', import.meta.url);

const head = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>
:root{color-scheme:light;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}
body{margin:0;font:14px system-ui,sans-serif}
img{max-width:100%}
[hidden]{display:none!important}
</style>
</head><body>
`;

http.createServer(async (req, res) => {
  const path = decodeURIComponent((req.url || '/').split('?')[0]);
  // Images published next to the page (prototype/images/*.jpg|png|webp).
  const img = path.match(/^\/images\/([\w.-]+\.(jpe?g|png|webp))$/i);
  if (img) {
    try {
      const data = await readFile(new URL('./images/' + img[1], import.meta.url));
      const type = /png/i.test(img[2]) ? 'image/png' : /webp/i.test(img[2]) ? 'image/webp' : 'image/jpeg';
      res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
      res.end(data);
    } catch {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('Image not found');
    }
    return;
  }
  if (path !== '/' && path !== '/index.html') {
    res.writeHead(404, { 'content-type': 'text/plain' });
    res.end('Not found. Open http://localhost:' + PORT + '/');
    return;
  }
  try {
    const body = await readFile(PAGE, 'utf8');
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(head + body + '\n</body></html>\n');
  } catch (err) {
    res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('Could not read sewing-stash.html: ' + err.message);
  }
}).listen(PORT, '127.0.0.1', () => {
  console.log(`Quilt My Stash prototype running at http://localhost:${PORT}`);
});
