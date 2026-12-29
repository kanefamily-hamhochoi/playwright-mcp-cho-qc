// Chạy trang web demo: node web-demo/server.mjs
import http from 'node:http';
import { readFileSync } from 'node:fs';
const html = readFileSync(new URL('./index.html', import.meta.url));
http.createServer((q, r) => { r.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); r.end(html); })
  .on('error', e => { console.error(e.code === 'EADDRINUSE' ? 'Cổng 3000 đang được dùng. Có thể web demo đã chạy sẵn: mở http://localhost:3000 để xem.' : e.message); process.exit(1); })
  .listen(3000, '127.0.0.1', () => console.log('Web demo đang chạy: http://localhost:3000  (nhấn Ctrl + C để tắt)'));
