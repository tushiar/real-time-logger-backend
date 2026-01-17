#!/usr/bin/env node
const WebSocketServer = require('websocket').server;
const fs = require('fs')
const readline = require('readline')
const http = require('http');
const LOG_FILE = 'tail.log'; // path to your log file

const server = http.createServer(function (request, response) {
  console.log((new Date()) + ' Received request for ' + request.url);
  response.writeHead(404);
  response.end();
});
server.listen(8080, function () {
  console.log((new Date()) + ' Server is listening on port 8080');
});
// Function to get last N lines from file
function getLastNLines(filePath, n) {
  return new Promise((resolve, reject) => {
    const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
    const rl = readline.createInterface({ input: stream });
    const lines = [];

    rl.on('line', (line) => {
      lines.push(line);
      if (lines.length > n) {
        lines.shift(); // keep only last n
      }
    });

    rl.on('close', () => resolve(lines));
    rl.on('error', reject);
  });
}
// Watch file for changes and broadcast
fs.watchFile(LOG_FILE, { interval: 1000 }, (curr, prev) => {
  if (curr.size > prev.size) {
    const stream = fs.createReadStream(LOG_FILE, {
      start: prev.size,
      end: curr.size,
      encoding: 'utf8',
    });

    stream.on('data', (chunk) => {
      const newLines = chunk.split('\n').filter(Boolean);
      if (newLines.length > 0) {
        wsServer.broadcast(newLines)
        // wsServer.clients.forEach((client) => {
        //   if (client.readyState === WebSocket.OPEN) {
        //     client.send(JSON.stringify({ type: 'update', lines: newLines }));
        //   }
        // });
      }
    });
  }
});
const wsServer = new WebSocketServer({
  httpServer: server,
  // You should not use autoAcceptConnections for production
  // applications, as it defeats all standard cross-origin protection
  // facilities built into the protocol and the browser.  You should
  // *always* verify the connection's origin and decide whether or not
  // to accept it.
  autoAcceptConnections: false
});

function originIsAllowed(origin) {
  // put logic here to detect whether the specified origin is allowed.
  return true;
}

wsServer.on('request', function (request) {
  if (!originIsAllowed(request.origin)) {
    // Make sure we only accept requests from an allowed origin
    request.reject();
    console.log((new Date()) + ' Connection from origin ' + request.origin + ' rejected.');
    return;
  }
  getLastNLines('tail.log', 10).then(d => connection.sendUTF(d.join('\n'))
  )
  var connection = request.accept("syslog-protocol");
  console.log((new Date()) + ' Connection accepted.');
  connection.on('message', function (message) {
    console.log("message: ", message)
    if (message.type === 'utf8') {
      console.log('Received Message: ' + message.utf8Data);
      connection.sendUTF(message.utf8Data);
    }
    else if (message.type === 'binary') {
      console.log('Received Binary Message of ' + message.binaryData.length + ' bytes');
      connection.sendBytes(message.binaryData);
    }
  });
  connection.on('close', function (reasonCode, description) {
    console.log((new Date()) + ' Peer ' + connection.remoteAddress + ' disconnected.');
  });
});