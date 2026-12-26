import {surfaces} from './flightControls.js'

const protocol = 1;
const maxGuests = 5;
const handshakeTimeout = 12_000;
const reconnectWindow = 120_000;
const heartbeatTimeout = 2_000;
const maxQueuedBytes = 64 * 1024;
const axisTypes = new Set(['axis', 'elevator', 'stick']);

function signalingSocket() {
  const url = new URL('/signal', location.href);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return new WebSocket(url);
}

function signal(socket, message) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function sendChannel(channel, message) {
  if (channel?.readyState !== 'open') return false;
  try {
    channel.send(JSON.stringify(message));
    return true;
  } catch {
    return false;
  }
}

function readMessage(data) {
  try {
    const message = JSON.parse(data);
    return message && typeof message === 'object' ? message : {};
  } catch {
    return {};
  }
}

export function createNetwork({ onJoin, onLeave, onCommand, onState, onInk, onStatus } = {}) {
  const peers = new Map();
  let mode;
  let socket;
  let id;
  let code;
  let name;
  let token;
  let participant;
  let pendingConnection;
  let retryTimer;
  let heartbeat;
  let reconnectUntil = 0;
  let hasJoined = false;
  let terminalReason;
  let ink;

  // Chart marks change rarely and must all arrive, unlike flight snapshots.
  function sendInk(peer) {
    if (ink && peer.ready && peer.ink !== ink && sendChannel(peer.control, { type: 'ink', marks: ink })) peer.ink = ink;
  }

  function status(message) {
    onStatus?.(message);
  }

  function createPeer(peerId, attempt, peerName) {
    const rtc = new RTCPeerConnection({ iceServers: [] });
    const peer = {
      rtc, id: peerId, attempt, name: peerName, candidates: [], signaling: Promise.resolve(),
      lastHeard: performance.now(), ready: false, axisSequence: 0, lastAxisSequence: new Map(),
    };
    peer.timeout = setTimeout(() => failPeer(peer, 'Direct WebRTC connection timed out.'), handshakeTimeout);
    rtc.onicecandidate = ({ candidate }) => {
      if (candidate) {
        signal(socket, { type: 'signal', id: peer.id, attempt: peer.attempt, candidate: candidate.toJSON() });
      }
    };
    rtc.onconnectionstatechange = () => {
      if (rtc.connectionState === 'failed') failPeer(peer, 'Direct WebRTC connection failed.');
    };
    return peer;
  }

  function openChannels(peer) {
    if (peer.ready || !peer.confirmed || peer.control?.readyState !== 'open' || peer.fast?.readyState !== 'open') return;
    peer.ready = true;
    peer.lastHeard = performance.now();
    clearTimeout(peer.timeout);
    if (mode === 'host') {
      onJoin?.(peer.id, peer.name);
      sendInk(peer);
    } else {
      hasJoined = true;
      reconnectUntil = 0;
      status('Connected to host.');
      pendingConnection?.resolve(code);
      pendingConnection = undefined;
    }
  }

  function attachChannel(peer, channel) {
    if (channel.label === 'control') peer.control = channel;
    else if (channel.label === 'fast') peer.fast = channel;
    else {
      channel.close();
      return;
    }

    channel.bufferedAmountLowThreshold = maxQueuedBytes / 2;
    channel.onbufferedamountlow = () => flushSnapshot(peer);
    channel.onclose = () => failPeer(peer, 'The peer connection closed.');
    channel.onopen = () => {
      if (channel === peer.control) sendChannel(channel, { type: 'hello', protocol });
      openChannels(peer);
    };
    channel.onmessage = ({ data }) => {
      if (mode === 'host' ? peers.get(peer.id) !== peer : participant !== peer) return;
      if (typeof data !== 'string' || data.length > 256 * 1024) return;
      const message = readMessage(data);
      if (message.type === 'hello' && channel === peer.control) {
        if (message.protocol !== protocol) {
          failPeer(peer, 'The host and guest are running different game versions.');
          return;
        }
        peer.confirmed = true;
        openChannels(peer);
        return;
      }
      if (!peer.ready) return;
      if (message.type === 'heartbeat' && channel === peer.control) peer.lastHeard = performance.now();
      if (message.type === 'ended' && channel === peer.control && mode === 'guest') endGuestSession();
      if (message.type === 'command' && mode === 'host' && data.length <= 16 * 1024
        && (channel === peer.fast) === axisTypes.has(message.command?.type)) {
        if (channel === peer.fast) {
          const key = message.command.type === 'stick' ? message.command.surface : message.command.type;
          if (key !== 'axis' && !surfaces.includes(key)) return;
          if (!Number.isSafeInteger(message.sequence) || message.sequence <= (peer.lastAxisSequence.get(key) ?? 0)) return;
          peer.lastAxisSequence.set(key, message.sequence);
        }
        onCommand?.(peer.id, message.command);
      }
      if (message.type === 'ink' && channel === peer.control && mode === 'guest' && Array.isArray(message.marks)) onInk?.(message.marks);
      if (message.type === 'snapshot' && mode === 'guest') {
        const generation = message.snapshot?.viewGeneration ?? message.snapshot?.generation;
        const tick = message.snapshot?.tick;
        if (Number.isFinite(generation) && generation < peer.generation) return;
        if (generation === peer.generation && Number.isFinite(tick) && tick < peer.tick) return;
        peer.generation = generation;
        peer.tick = tick;
        onState?.(message.snapshot);
      }
    };
    if (channel.readyState === 'open') channel.onopen();
  }

  function disposePeer(peer) {
    clearTimeout(peer.timeout);
    peer.control?.close();
    peer.fast?.close();
    peer.rtc.close();
  }

  function failPeer(peer, reason) {
    if (mode === 'host' && peers.get(peer.id) === peer) {
      peers.delete(peer.id);
      disposePeer(peer);
      if (peer.ready) onLeave?.(peer.id);
      return;
    }
    if (mode !== 'guest' || participant !== peer) return;
    participant = undefined;
    disposePeer(peer);
    stopSocket();
    if (hasJoined && !terminalReason) {
      reconnectUntil ||= performance.now() + reconnectWindow;
      status('Connection to host lost. Reconnecting…');
      scheduleGuestRetry();
    } else {
      status(reason);
      pendingConnection?.reject(new Error(reason));
      pendingConnection = undefined;
      mode = undefined;
    }
  }

  function flushSnapshot(peer) {
    if (!peer.snapshot || peer.fast?.bufferedAmount >= maxQueuedBytes) return;
    if (sendChannel(peer.fast, peer.snapshot)) peer.snapshot = undefined;
  }

  async function sendDescription(peer) {
    await peer.rtc.setLocalDescription();
    signal(socket, {
      type: 'signal', id: peer.id, attempt: peer.attempt, description: peer.rtc.localDescription,
    });
  }

  function acceptSignal(peer, message) {
    if (!peer || peer.attempt !== message.attempt) return;
    peer.signaling = peer.signaling.then(async () => {
      if (message.description) {
        await peer.rtc.setRemoteDescription(message.description);
        for (const candidate of peer.candidates.splice(0)) await peer.rtc.addIceCandidate(candidate);
        if (message.description.type === 'offer') await sendDescription(peer);
      }
      if (message.candidate) {
        if (peer.rtc.remoteDescription) await peer.rtc.addIceCandidate(message.candidate);
        else peer.candidates.push(message.candidate);
      }
    }).catch(() => failPeer(peer, 'Direct WebRTC negotiation failed.'));
  }

  function acceptGuest(message) {
    let peer = peers.get(message.id);
    if (peer) failPeer(peer);
    if (peers.size >= maxGuests) {
      signal(socket, { type: 'decline', id: message.id, attempt: message.attempt });
      return;
    }
    peer = createPeer(message.id, message.attempt, message.name);
    peers.set(peer.id, peer);
    attachChannel(peer, peer.rtc.createDataChannel('control'));
    attachChannel(peer, peer.rtc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 }));
    sendDescription(peer).catch(() => failPeer(peer, 'Direct WebRTC negotiation failed.'));
  }

  function stopSocket() {
    const old = socket;
    socket = undefined;
    old?.close();
  }

  function scheduleGuestRetry() {
    clearTimeout(retryTimer);
    if (performance.now() >= reconnectUntil) {
      status('Unable to reconnect. Return to the lobby to join another flight.');
      mode = undefined;
      return;
    }
    retryTimer = setTimeout(openSocket, 1_000);
  }

  function failSignaling(reason) {
    if (mode === 'host' && code) {
      status(reason);
      clearTimeout(retryTimer);
      retryTimer = setTimeout(openSocket, 1_000);
      return;
    }
    if (mode === 'guest' && participant?.ready) {
      status('Signaling disconnected. The flight connection is active.');
      return;
    }
    if (mode === 'guest' && hasJoined && !terminalReason) {
      if (participant) {
        failPeer(participant, reason);
      } else {
        scheduleGuestRetry();
      }
      return;
    }
    status(reason);
    pendingConnection?.reject(new Error(reason));
    pendingConnection = undefined;
    mode = undefined;
  }

  function endGuestSession() {
    terminalReason = 'The host ended the flight.';
    clearTimeout(retryTimer);
    if (participant) failPeer(participant, terminalReason);
    else {
      stopSocket();
      failSignaling(terminalReason);
    }
  }

  function openSocket() {
    const connection = signalingSocket();
    socket = connection;
    let accepted = false;
    let errorMessage;
    const timeout = setTimeout(() => connection.close(), handshakeTimeout);
    connection.onopen = () => {
      if (socket !== connection) return;
      signal(connection, { type: mode === 'host' ? 'host' : 'join', code, token, name, protocol });
    };
    connection.onclose = () => {
      clearTimeout(timeout);
      if (socket !== connection) return;
      socket = undefined;
      failSignaling(errorMessage ?? (accepted ? 'Signaling disconnected.' : 'Cannot reach the LAN signaling server.'));
    };
    connection.onmessage = ({ data }) => {
      if (socket !== connection) return;
      const message = readMessage(data);
      if (message.type === 'error') {
        errorMessage = message.message;
        connection.close();
      } else if (message.type === 'room' && mode === 'host') {
        accepted = true;
        clearTimeout(timeout);
        code = message.code;
        token = message.token;
        status('Room open.');
        pendingConnection?.resolve(code);
        pendingConnection = undefined;
      } else if (message.type === 'guest' && mode === 'host') {
        acceptGuest(message);
      } else if (message.type === 'joined' && mode === 'guest') {
        accepted = true;
        clearTimeout(timeout);
        id = message.id;
        token = message.token;
        participant = createPeer(id, message.attempt);
        const peer = participant;
        peer.rtc.ondatachannel = ({ channel }) => attachChannel(peer, channel);
        if (!hasJoined) status('Connecting directly to host…');
      } else if (message.type === 'signal') {
        acceptSignal(mode === 'host' ? peers.get(message.id) : participant, message);
      } else if (message.type === 'ended' && mode === 'guest') {
        endGuestSession();
      }
    };
  }

  function pulse() {
    const activePeers = mode === 'host' ? peers.values() : participant ? [participant] : [];
    for (const peer of activePeers) {
      if (!peer.ready) continue;
      if (performance.now() - peer.lastHeard > heartbeatTimeout) {
        failPeer(peer, 'The peer stopped responding.');
        continue;
      }
      sendChannel(peer.control, { type: 'heartbeat' });
      flushSnapshot(peer);
    }
  }

  function start(nextMode) {
    if (mode) return Promise.reject(new Error('Close the current connection before starting a new flight.'));
    mode = nextMode;
    terminalReason = undefined;
    reconnectUntil = 0;
    hasJoined = false;
    clearInterval(heartbeat);
    heartbeat = setInterval(pulse, 500);
    status(nextMode === 'host' ? 'Opening a LAN room…' : 'Contacting the LAN signaling server…');
    return new Promise((resolve, reject) => {
      pendingConnection = { resolve, reject };
      openSocket();
    });
  }

  return {
    get id() { return mode === 'host' ? 'host' : id; },
    get connected() { return mode === 'host' || Boolean(participant?.ready); },
    host() {
      if (mode) return Promise.reject(new Error('A flight is already open.'));
      code = undefined;
      token = undefined;
      return start('host');
    },
    join(roomCode, displayName) {
      if (mode) return Promise.reject(new Error('A flight is already open.'));
      const nextCode = roomCode.trim().toUpperCase();
      if (nextCode !== code || displayName !== name) token = undefined;
      code = nextCode;
      name = displayName;
      return start('guest');
    },
    send(command) {
      if (!participant?.ready) return false;
      const channel = axisTypes.has(command?.type) ? participant.fast : participant.control;
      if (channel === participant.fast) {
        if (channel.bufferedAmount >= maxQueuedBytes) return false;
        return sendChannel(channel, { type: 'command', command, sequence: ++participant.axisSequence });
      }
      return sendChannel(channel, { type: 'command', command });
    },
    share(marks) {
      ink = marks;
      for (const peer of peers.values()) sendInk(peer);
    },
    broadcast(snapshot, recipientId) {
      const recipients = recipientId === undefined ? peers.values() : [peers.get(recipientId)];
      for (const peer of recipients) {
        if (peer?.ready) {
          const message = { type: 'snapshot', snapshot };
          const generation = snapshot?.viewGeneration ?? snapshot?.generation;
          if (!peer.sentFirstSnapshot || generation !== peer.sentGeneration) {
            if (sendChannel(peer.control, message)) {
              peer.sentFirstSnapshot = true;
              peer.sentGeneration = generation;
              peer.snapshot = undefined;
              continue;
            }
          }
          peer.snapshot = message;
          flushSnapshot(peer);
        }
      }
    },
    close() {
      clearInterval(heartbeat);
      clearTimeout(retryTimer);
      if (mode === 'host') {
        signal(socket, { type: 'end' });
        for (const peer of peers.values()) sendChannel(peer.control, { type: 'ended' });
      }
      mode = undefined;
      stopSocket();
      for (const peer of peers.values()) disposePeer(peer);
      peers.clear();
      if (participant) disposePeer(participant);
      participant = undefined;
      pendingConnection?.reject(new Error('The connection was closed.'));
      pendingConnection = undefined;
    },
  };
}
