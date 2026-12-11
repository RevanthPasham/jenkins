
const http = require('node:http');

function add(a, b) {
  return a + b;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const host = '0.0.0.0';

  const server = http.createServer((request, response) => {
    response.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8'
    });

    response.end('Success! Docker networking is working.\n');
  });

  server.listen(port, host, () => {
    console.log(`Server running on ${host}:${port}`);
  });
}

module.exports = { add };
