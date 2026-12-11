const http = require('node:http');

function add(a, b) {
  return a + b;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);

  const server = http.createServer((request, response) => {
    response.writeHead(200, {
      'Content-Type': 'text/plain; charset=utf-8'
    });

    response.end('Success\n');
  });

  server.listen(port, '0.0.0.0', () => {
    console.log(`Server running on port ${port}`);
    console.log(`Local: http://localhost:${port}`);
  });
}

module.exports = { add };