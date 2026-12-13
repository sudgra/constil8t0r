const http = require('node:http');
const {readFile} = require('node:fs/promises');
const port = Number(process.env.CONSTIL_PORT || 5517);
const file = process.env.CONSTIL_HTML || require('node:path').join(__dirname, '../index.html');
http.createServer(async (req, res) => {
  const pathname = req.url.split('?', 1)[0];
  if (pathname === '/favicon.ico') return res.writeHead(204).end();
  if (!['/', '/index.html'].includes(pathname)) return res.writeHead(404).end();
  try {
    const body = await readFile(file);
    res.writeHead(200, {'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}).end(body);
  } catch { res.writeHead(500).end('Build unavailable'); }
}).listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:'+port+'/'));
