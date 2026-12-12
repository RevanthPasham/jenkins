import { createServer } from 'node:http';

const port = Number(process.env.PORT ?? 3000);
const host = '0.0.0.0';

const server = createServer((request, response) => {
  const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;

  if (request.method === 'GET' && pathname === '/api/health') {
    response.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8'
    });
    response.end(JSON.stringify({
      status: 'ok',
      service: 'backend',
      message: 'Backend API connected (no database configured).'
    }));
    return;
  }

  response.writeHead(404, {
    'Content-Type': 'application/json; charset=utf-8'
  });
  response.end(JSON.stringify({ error: 'Not found' }));
});

server.listen(port, host, () => {
  console.log(`Backend API running at http://localhost:${port}`);
});
