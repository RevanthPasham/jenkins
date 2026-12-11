const http = require('node:http');

function add(a, b) {
  return a + b;
}

if (require.main === module) {
  const port = Number(process.env.PORT || 3000);
  const server = http.createServer((request, response) => {
    response.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Jenkins learning app is running\n');
  });

  server.listen(port, () => {
    console.log(`App listening on port ${port}`);
  });
}

module.exports = { add };