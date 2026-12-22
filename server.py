"""Serve the built game and pair WebRTC peers on a trusted home LAN."""
import asyncio
import json
import os
import re
import secrets
import socket
import ssl
import sys
from http import HTTPStatus
from ipaddress import ip_network, ip_address
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / 'vendor/websockets-15.0.1-py3-none-any.whl'))
from websockets.asyncio.server import serve
from websockets.exceptions import ConnectionClosed
from websockets.datastructures import Headers
from websockets.http11 import Response

LOCAL = [ip_network(n) for n in ('127.0.0.0/8', '10.0.0.0/8', '192.168.0.0/16',
                                  '172.16.0.0/12', '169.254.0.0/16')]
DIST = ROOT / 'dist'
TYPES = {'.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html',
         '.woff': 'font/woff', '.woff2': 'font/woff2'}
ROOMS = {}
CAPTURE_SESSION = secrets.token_hex(12) if os.getenv('FOREST_CAPTURE') == '1' else None
VIEWS = {'alpine', 'boughs', 'snow', 'ridge', 'layers', 'moon', 'near', 'aerial', 'zoom', 'autumn', 'winter'}
SCHEME = 'https' if os.getenv('TLS_CERT') or os.getenv('TLS_KEY') else 'http'
FULL = 'This room is full. Six players can share a flight.'


def local(address):
    return any(ip_address(address) in network for network in LOCAL)


def request(conn, req):
    if not all(local(a[0]) for a in (conn.local_address, conn.remote_address)):
        return conn.respond(HTTPStatus.FORBIDDEN, 'Private LAN only.')
    if req.path == '/signal' or (CAPTURE_SESSION and req.path == '/forest-capture'):
        if req.headers.get_all('Origin') != [SCHEME + '://' + req.headers.get('Host', '')]:
            return conn.respond(HTTPStatus.FORBIDDEN, 'Origin mismatch.')
        return None
    path = urlsplit(req.path).path
    file = (DIST / ('index.html' if path == '/' else path.lstrip('/'))).resolve()
    if DIST not in file.parents or not file.is_file():
        return conn.respond(HTTPStatus.NOT_FOUND, 'Missing file.')
    asset = file
    encodings = ','.join(req.headers.get_all('Accept-Encoding'))
    gzip = re.search(r'(?:^|,)\s*gzip\s*(?:;\s*q=(\d+(?:\.\d*)?)\s*)?(?:,|$)', encodings, re.I)
    if file.suffix in ('.js', '.css') and gzip and float(gzip.group(1) or 1) > 0:
        compressed = file.with_name(file.name + '.gz')
        if compressed.is_file():
            asset = compressed
    data = asset.read_bytes()
    headers = Headers({'Content-Type': TYPES.get(file.suffix, 'application/octet-stream'),
                       'Content-Length': str(len(data)), 'Connection': 'close'})
    headers['Vary'] = 'Accept-Encoding'
    if asset != file:
        headers['Content-Encoding'] = 'gzip'
    return Response(200, 'OK', headers, data)


async def send(peer, **message):
    ws = peer.get('ws')
    if ws:
        try:
            await ws.send(json.dumps(message))
        except ConnectionClosed:
            pass


async def finish(room):
    if ROOMS.get(room['code']) is not room:
        return
    del ROOMS[room['code']]
    for guest in list(room['guests'].values()):
        await send(guest, type='ended')
        if guest.get('ws'):
            await guest['ws'].close()


async def expire(room, peer):
    await asyncio.sleep(120)
    if peer.get('ws') is None:
        if peer is room:
            await finish(room)
        else:
            room['guests'].pop(peer['id'], None)


def register(msg):
    if msg.get('protocol') != 1:
        raise ValueError('Incompatible browser version.')
    code = str(msg.get('code') or '')
    room = ROOMS.get(code)
    if msg.get('type') == 'host':
        if not code:
            while not code or code in ROOMS:
                code = ''.join(secrets.choice('ABCDEFGHJKLMNPQRSTUVWXYZ23456789') for _ in range(5))
            room = ROOMS[code] = dict(code=code, token=secrets.token_hex(24), guests={})
        elif not room or room['token'] != msg.get('token'):
            raise ValueError('The signaling room has expired.')
        return room, room
    if msg.get('type') != 'join' or not room or not room.get('ws'):
        raise ValueError('Room unavailable. Check the code and that the host is online.')
    name = str(msg.get('name') or '').strip()[:32]
    if not name:
        raise ValueError('Enter a display name.')
    guests = room['guests']
    guest = next((g for g in guests.values() if g['token'] == msg.get('token')), None)
    if not (guest and guest.get('ws')) and sum(bool(g.get('ws')) for g in guests.values()) >= 5:
        raise ValueError(FULL)
    if not guest:
        guest = dict(id=secrets.token_hex(16), name=name, token=secrets.token_hex(24))
        guests[guest['id']] = guest
    guest['attempt'] = secrets.token_hex(16)
    return room, guest


async def capture(ws):
    """Receive a bounded JPEG and frame report, outside the served directory."""
    await ws.send(json.dumps({'session': CAPTURE_SESSION}))
    folder = ROOT / 'forest-captures'
    try:
        async for header in ws:
            if not isinstance(header, str) or len(header) > 8192:
                break
            message = json.loads(header)
            report, size = message['report'], message['size']
            key = report['key']
            if key not in VIEWS or not isinstance(size, int) or not 0 < size <= 4_000_000:
                break
            image = bytearray()
            while len(image) < size:
                chunk = await asyncio.wait_for(ws.recv(), timeout=10)
                if not isinstance(chunk, bytes) or not chunk or len(image) + len(chunk) > size:
                    return
                image.extend(chunk)
            if not image.startswith(b'\xff\xd8\xff') or not image.endswith(b'\xff\xd9'):
                break
            folder.mkdir(exist_ok=True)
            (folder / (key + '.jpg')).write_bytes(image)
            (folder / (key + '.json')).write_text(json.dumps(report, indent=2) + '\n')
            await ws.send(json.dumps({'saved': key}))
    except (ConnectionClosed, asyncio.TimeoutError, ValueError, KeyError, TypeError):
        return


async def signal(ws):
    if CAPTURE_SESSION and ws.request.path == '/forest-capture':
        return await capture(ws)
    peer = None
    try:
        async for raw in ws:
            msg = json.loads(raw)
            if not isinstance(msg, dict):
                break
            kind = msg.get('type')
            if peer is None:
                room, peer = register(msg)
                old = peer.get('ws')
                if peer.get('timer'):
                    peer.pop('timer').cancel()
                peer['ws'] = ws
                if old:
                    await old.close()
                if peer is room:
                    await send(room, type='room', code=room['code'], token=room['token'])
                else:
                    args = dict(id=peer['id'], attempt=peer['attempt'])
                    await send(peer, type='joined', token=peer['token'], **args)
                    await send(room, type='guest', name=peer['name'], **args)
                continue
            if peer.get('ws') is not ws:
                break
            if peer is room and kind == 'end':
                await finish(room)
                break
            guest = room['guests'].get(str(msg.get('id'))) if peer is room else peer
            if not guest or guest['attempt'] != msg.get('attempt'):
                continue
            if kind == 'decline' and peer is room:
                await send(guest, type='error', message=FULL)
            elif kind == 'signal':
                payload = {k: msg[k] for k in ('candidate', 'description') if k in msg}
                await send(guest if peer is room else room, type='signal',
                           id=guest['id'], attempt=guest['attempt'], **payload)
    except ValueError as error:
        await send({'ws': ws}, type='error', message=str(error))
    except ConnectionClosed:
        pass
    finally:
        if peer and peer.get('ws') is ws:
            peer['ws'] = None
            if ROOMS.get(room['code']) is room:
                peer['timer'] = asyncio.create_task(expire(room, peer))


async def main():
    context = None
    if SCHEME == 'https':
        context = ssl.SSLContext(ssl.PROTOCOL_TLS_SERVER)
        context.load_cert_chain(os.environ['TLS_CERT'], os.environ['TLS_KEY'])
    async with serve(signal, '0.0.0.0', int(os.getenv('PORT', '9341')),
                     ssl=context, process_request=request, max_size=65536) as server:
        port = server.sockets[0].getsockname()[1]
        print(f'Zeppelin is available at {SCHEME}://localhost:{port}/', flush=True)
        if CAPTURE_SESSION:
            print(f'Forest preview: {SCHEME}://localhost:{port}/forest.html', flush=True)
        addresses = set()
        try:
            addresses.update(socket.gethostbyname_ex(socket.gethostname())[2])
        except OSError:
            pass
        if sys.platform.startswith('linux'):
            import fcntl
            import struct
            with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as interface:
                for _, name in socket.if_nameindex():
                    try:
                        data = fcntl.ioctl(interface, 0x8915, struct.pack('256s', name.encode()))
                        addresses.add(socket.inet_ntoa(data[20:24]))
                    except OSError:
                        continue
        # UDP route lookup only. No connection or external service is required.
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            try:
                sock.connect(('192.0.2.1', 9))
                addresses.add(sock.getsockname()[0])
            except OSError:
                pass
        for address in sorted(addresses):
            if local(address) and not address.startswith('127.'):
                print(f'LAN: {SCHEME}://{address}:{port}/', flush=True)
        await server.serve_forever()


if __name__ == '__main__':
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        pass
