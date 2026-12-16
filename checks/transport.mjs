import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { WebSocket } from 'ws';
const server = spawn(process.env.PYTHON || process.execPath, [process.env.PYTHON ? 'server.py' : 'server.mjs'], { env: {...process.env, PORT: '0'}, stdio: ['ignore','pipe','inherit'] });
const url = await new Promise((resolve) => server.stdout.on('data', (line) => {
  const match = /http:\/\/localhost:\d+/.exec(line);
  if (match) resolve(match[0]);
}));
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox','--disable-dev-shm-usage']});
  const source = await readFile('src/network.js', 'utf8');
  async function page() {
    const p = await browser.newPage({permissions:["local-network-access"]});
    await p.route(url + '/fixture', (route) => route.fulfill({contentType:'text/html', body:'<!doctype html><title>Transport test</title>'}));
    await p.route(url + '/network.js', (route) => route.fulfill({contentType:'text/javascript', body:source}));
    await p.goto(url + '/fixture');
    await p.evaluate(async () => {
      const RTCPeer = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends RTCPeer {
        constructor(...args) {
          super(...args);
          window.lastPeer = this;
        }
      };
      const {createNetwork} = await import('/network.js');
      window.events = [];
      window.net = createNetwork({
        onJoin: (...data) => events.push(['join', ...data]),
        onLeave: (...data) => events.push(['leave', ...data]),
        onState: (...data) => events.push(['state', ...data]),
        onCommand: (...data) => events.push(['command', ...data]),
        onStatus: (...data) => events.push(['status', ...data]),
      });
    });
    return p;
  }
  await new Promise((resolve, reject) => {
    const invalid = new WebSocket(url.replace('http:', 'ws:') + '/signal', {origin:'http://invalid.test'});
    invalid.on('unexpected-response', (_, response) => {
      try { assert.equal(response.statusCode, 403); resolve(); } catch (e) { reject(e); }
    });
    invalid.on('error', reject);
  });
  const host = await page();
  const code = await host.evaluate(() => net.host());
  const guests = await Promise.all(Array.from({length:5}, page));
  await Promise.all(guests.map((guest, index) => guest.evaluate(({code, index}) => net.join(code, 'Guest ' + index), {code,index})));
  await host.waitForFunction(() => events.filter(([t]) => t === 'join').length === 5);
  const [guest, second] = guests;
  const id = await guest.evaluate(() => net.id);
  await guest.evaluate(() => net.send({type:'axis', rudder:1}));
  await guest.evaluate(() => net.send({type:'claim', station:2}));
  await host.waitForFunction((id) => events.filter(([t,i]) => t === 'command' && i === id).length === 2, id);
  await host.evaluate((id) => net.broadcast({ tick: 17 }, id), id);
  await guest.waitForFunction(() => events.some(([t,state]) => t === 'state' && state.tick === 17));
  assert.equal(await second.evaluate(() => events.some(([t]) => t === 'state')), false);
  const excess = await page();
  await assert.rejects(excess.evaluate((code) => net.join(code, 'Excess'), code), /room is full/);
  await guest.evaluate(() => lastPeer.close());
  await host.waitForFunction((id) => events.filter(([t,i]) => t === 'join' && i === id).length === 2, id);
  assert.equal(await guest.evaluate(() => net.id), id);
  await host.evaluate(() => net.close());
  await guest.waitForFunction(() => events.some(([t,msg]) => t === 'status' && msg === 'The host ended the flight.'));
  console.log('Passed same-origin rejection, six browser participants, full-room rejection, axes, reliable commands, private snapshots, same-ID rejoin, and host shutdown.');
} finally {
  await browser?.close();
  server.kill();
}
