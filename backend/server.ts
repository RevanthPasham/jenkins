import 'dotenv/config';
import { createServer } from 'node:http';

function startServer(port: number, nodeEnv: 'production' | 'staging') {
  const host = '0.0.0.0';
  const server = createServer((request, response) => {
    const pathname = new URL(request.url ?? '/', 'http://localhost').pathname;

    if (request.method === 'GET' && pathname === '/') {
      response.writeHead(200, {
        'Content-Type': 'text/plain; charset=utf-8'
      });
      response.end('Backend is running successfully. API health check: /api/health\n');
      return;
    }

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
    console.log(`Backend API (${nodeEnv}) running at http://localhost:${port}`);
  });
}

const nodeEnv = process.env.NODE_ENV;
const portValue = process.env.PORT;
const missingValues = [
  !nodeEnv && 'NODE_ENV',
  !portValue && 'PORT'
].filter((value): value is string => Boolean(value));

if (missingValues.length > 0) {
  console.error(`Missing required environment values: ${missingValues.join(', ')}`);
  process.exitCode = 1;
} else if (nodeEnv !== 'production' && nodeEnv !== 'staging') {
  console.error('Invalid NODE_ENV: expected "production" or "staging".');
  process.exitCode = 1;
} else if (!/^\d+$/.test(portValue ?? '') || Number(portValue) < 1 || Number(portValue) > 65535) {
  console.error('Invalid PORT: expected a number between 1 and 65535.');
  process.exitCode = 1;
} else {
  startServer(Number(portValue), nodeEnv);
}
