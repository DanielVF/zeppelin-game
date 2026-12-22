import { createReadStream, readFileSync } from 'node:fs';
import { stat } from 'node:fs/promises';
import http from 'node:http';
import https from 'node:https';
import { networkInterfaces } from 'node:os';
import { extname, resolve, sep } from 'node:path';
import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { WebSocket, WebSocketServer } from 'ws';

const port = Number(process.env.PORT ?? 8080);
const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const rooms = new Map();
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const protocol = 1;
const reconnectWindow = 120_000;
const contentTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

const tls = process.env.TLS_CERT || process.env.TLS_KEY;
const scheme = tls ? 'https' : 'http';
const server = tls
  ? https.createServer({cert: readFileSync(process.env.TLS_CERT), key: readFileSync(process.env.TLS_KEY)})
  : http.createServer();
server.on('request', async (request, response) => {
  if (!['GET', 'HEAD'].includes(request.method)) {
    response.writeHead(405, { Allow: 'GET, HEAD' }).end();
    return;
  }
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const filename = resolve(dist, '.' + (pathname === '/' ? '/index.html' : pathname));
    if (!filename.startsWith(resolve(dist) + sep)) {
      response.writeHead(403).end();
      return;
    }
    let info = await stat(filename);
    if (!info.isFile()) {
      response.writeHead(404).end();
      return;
    }
    let asset = filename;
    const gzip = /(?:^|,)\s*gzip\s*(?:;\s*q=(\d+(?:\.\d*)?)\s*)?(?:,|$)/i.exec(request.headers['accept-encoding']);
    if (/\.(js|css)$/.test(filename) && gzip && Number(gzip[1] ?? 1) > 0) {
      const compressed = await stat(filename + '.gz').catch(() => null);
      if (compressed?.isFile()) {
        asset += '.gz';
        info = compressed;
        response.setHeader('Content-Encoding', 'gzip');
      }
    }
    response.writeHead(200, {
      'Vary': 'Accept-Encoding',
      'Content-Type': contentTypes[extname(filename)] ?? 'application/octet-stream',
      'Content-Length': info.size,
    });
    if (request.method === 'HEAD') {
      response.end();
      return;
    }
    const stream = createReadStream(asset);
    stream.on('error', () => response.destroy());
    response.on('close', () => stream.destroy());
    stream.pipe(response);
  } catch (error) {
    const status = error instanceof URIError ? 400 : error.code === 'ENOENT' || error.code === 'ENOTDIR' ? 404 : 500;
    response.writeHead(status).end();
  }
});

const signaling = new WebSocketServer({ noServer: true, maxPayload: 64 * 1024 });
server.on('upgrade', (request, socket, head) => {
  if (request.url !== '/signal' || request.headers.origin !== `${scheme}://${request.headers.host}`) {
    socket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  signaling.handleUpgrade(request, socket, head, (connection) => signaling.emit('connection', connection));
});

function send(socket, message) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function reject(socket, message) {
  send(socket, { type: 'error', message });
  socket.close();
}

function endRoom(room) {
  if (!rooms.delete(room.code)) return;
  for (const guest of room.guests.values()) {
    send(guest.socket, { type: 'ended' });
    guest.socket?.close();
  }
}

function createRoom(socket) {
  let code;
  do {
    code = Array.from({ length: 5 }, () => alphabet[randomInt(alphabet.length)]).join('');
  } while (rooms.has(code));
  const room = { code, host: socket, token: randomBytes(24).toString('hex'), guests: new Map() };
  rooms.set(code, room);
  return room;
}

signaling.on('connection', (socket) => {
  let room;
  let guest;
  let isHost = false;
  socket.alive = true;
  socket.on('pong', () => { socket.alive = true; });
  socket.on('error', () => socket.terminate());
  socket.on('close', () => {
    if (isHost && room.host === socket) {
      room.host = undefined;
      room.expires = Date.now() + reconnectWindow;
    }
    if (guest?.socket === socket) {
      guest.socket = undefined;
      guest.expires = Date.now() + reconnectWindow;
    }
  });
  socket.on('message', (raw) => {
    let message;
    try {
      message = JSON.parse(raw);
    } catch {
      reject(socket, 'Invalid signaling message.');
      return;
    }
    if (!message || typeof message !== 'object') return;
    const { type } = message;
    if (!room) {
      if (message.protocol !== protocol) {
        reject(socket, 'The browser and LAN server are running different game versions.');
        return;
      }
      if (type === 'host') {
        if (message.code) {
          const previous = rooms.get(message.code);
          if (!previous || previous.token !== message.token) {
            reject(socket, 'The signaling room has expired.');
            return;
          }
          previous.host?.close();
          previous.host = socket;
          room = previous;
        } else {
          room = createRoom(socket);
        }
        room.expires = undefined;
        isHost = true;
        send(socket, { type: 'room', code: room.code, token: room.token });
        return;
      }
      if (type !== 'join') {
        reject(socket, 'Start by hosting or joining a room.');
        return;
      }
      const requestedRoom = rooms.get(message.code);
      if (!requestedRoom?.host || requestedRoom.host.readyState !== WebSocket.OPEN) {
        reject(socket, 'The room is unavailable. Check the code and that the host is online.');
        return;
      }
      const name = typeof message.name === 'string' ? message.name.trim().slice(0, 32) : '';
      if (!name) {
        reject(socket, 'Enter a display name.');
        return;
      }
      const existing = [...requestedRoom.guests.values()].find((item) => item.token === message.token);
      if (!existing?.socket && [...requestedRoom.guests.values()].filter((item) => item.socket).length >= 5) {
        reject(socket, 'This room is full. Six players can share a flight.');
        return;
      }
      room = requestedRoom;
      guest = existing ?? { id: randomUUID(), token: randomBytes(24).toString('hex'), name };
      guest.socket?.close();
      guest.socket = socket;
      guest.expires = undefined;
      guest.attempt = randomUUID();
      room.guests.set(guest.id, guest);
      send(socket, { type: 'joined', id: guest.id, token: guest.token, attempt: guest.attempt });
      send(room.host, { type: 'guest', id: guest.id, name: guest.name, attempt: guest.attempt });
      return;
    }
    if (isHost && room.host !== socket || guest && guest.socket !== socket) return;
    if (isHost && type === 'end') {
      endRoom(room);
      socket.close();
      return;
    }
    if (isHost && type === 'decline') {
      const participant = room.guests.get(message.id);
      if (participant?.attempt === message.attempt) {
        reject(participant.socket, 'This room is full. Six players can share a flight.');
      }
      return;
    }
    if (type !== 'signal') return;
    const participant = isHost ? room.guests.get(message.id) : guest;
    if (!participant || participant.attempt !== message.attempt) return;
    send(isHost ? participant.socket : room.host, {
      type: 'signal',
      id: participant.id,
      attempt: participant.attempt,
      description: message.description,
      candidate: message.candidate,
    });
  });
});

const maintenance = setInterval(() => {
  for (const socket of signaling.clients) {
    if (!socket.alive) {
      socket.terminate();
      continue;
    }
    socket.alive = false;
    socket.ping();
  }
  const now = Date.now();
  for (const room of rooms.values()) {
    if (room.expires && room.expires <= now) endRoom(room);
    for (const guest of room.guests.values()) {
      if (guest.expires && guest.expires <= now) room.guests.delete(guest.id);
    }
  }
}, 10_000);
maintenance.unref();

// The demo is only intended for loopback and private home networks.
function isLocal(address = '') {
  return /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.|169\.254\.)/.test(address);
}
server.on('connection', socket => {
  if (!isLocal(socket.remoteAddress) || !isLocal(socket.localAddress)) socket.destroy();
});
server.listen(port, '0.0.0.0', () => {
  const actualPort = server.address().port;
  console.log(`Zeppelins is available at ${scheme}://localhost:${actualPort}/`);
  for (const interfaces of Object.values(networkInterfaces())) {
    for (const address of interfaces ?? []) {
      if (address.family === 'IPv4' && !address.internal && isLocal(address.address)) console.log(`LAN: ${scheme}://${address.address}:${actualPort}/`);
    }
  }
});
