import net from 'node:net';
import crypto from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';

class WsConnection {
  constructor(socket, { isServer = false, maskOutgoing = false } = {}) {
    this.socket = socket;
    this.isServer = isServer;
    this.maskOutgoing = maskOutgoing;
    this.buf = Buffer.alloc(0);
    this.frag = null;
    this.upgraded = isServer ? false : true;
    this.onMessage = () => {};
    this.onClose = () => {};
    socket.on('data', (chunk) => this._data(chunk));
    socket.on('close', () => this.onClose());
    socket.on('error', () => {});
  }

  _data(chunk) {
    this.buf = Buffer.concat([this.buf, chunk]);
    if (!this.upgraded && !this._tryUpgrade()) return;
    this._parse();
  }

  _tryUpgrade() {
    const idx = this.buf.indexOf('\r\n\r\n');
    if (idx < 0) return false;
    const head = this.buf.subarray(0, idx).toString('utf8');
    this.buf = this.buf.subarray(idx + 4);
    this.upgraded = true;
    const m = /Sec-WebSocket-Key:\s*(.+)\r?\n/i.exec(head);
    const accept = crypto.createHash('sha1').update((m ? m[1].trim() : '') + GUID).digest('base64');
    this.socket.write(
      'HTTP/1.1 101 Switching Protocols\r\n' +
      'Upgrade: websocket\r\n' +
      'Connection: Upgrade\r\n' +
      'Sec-WebSocket-Accept: ' + accept + '\r\n\r\n'
    );
    return true;
  }

  _parse() {
    while (true) {
      const b = this.buf;
      if (b.length < 2) return;
      const b0 = b[0], b1 = b[1];
      const fin = (b0 & 0x80) !== 0;
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let len = b1 & 0x7f, off = 2;
      if (len === 126) {
        if (b.length < off + 2) return;
        len = b.readUInt16BE(off); off += 2;
      } else if (len === 127) {
        if (b.length < off + 8) return;
        len = Number(b.readBigUInt64BE(off)); off += 8;
      }
      let mask = null;
      if (masked) {
        if (b.length < off + 4) return;
        mask = b.subarray(off, off + 4); off += 4;
      }
      if (b.length < off + len) return;
      const payload = Buffer.from(b.subarray(off, off + len));
      if (mask) for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i % 4];
      this.buf = b.subarray(off + len);

      if (opcode === 0x8) { this.onClose(); this.socket.end(); return; }
      if (opcode === 0x9) { this._send(payload, 0xA); continue; }
      if (opcode === 0xA) continue;
      if (opcode === 0x1 || opcode === 0x2 || opcode === 0x0) {
        if (!this.frag) this.frag = { chunks: [] };
        this.frag.chunks.push(payload);
        if (fin) {
          const text = Buffer.concat(this.frag.chunks).toString('utf8');
          this.frag = null;
          this.onMessage(text);
        }
      }
    }
  }

  _send(payload, opcode) {
    const mask = this.maskOutgoing ? crypto.randomBytes(4) : null;
    const len = payload.length;
    let header;
    if (len < 126) {
      header = Buffer.alloc(2); header[1] = len;
    } else if (len < 65536) {
      header = Buffer.alloc(4); header[1] = 126; header.writeUInt16BE(len, 2);
    } else {
      header = Buffer.alloc(10); header[1] = 127; header.writeBigUInt64BE(BigInt(len), 2);
    }
    header[0] = 0x80 | opcode;
    if (mask) header[1] |= 0x80;
    const out = Buffer.from(payload);
    if (mask) for (let i = 0; i < out.length; i++) out[i] ^= mask[i % 4];
    this.socket.write(mask ? Buffer.concat([header, mask, out]) : Buffer.concat([header, out]));
  }

  send(text) { this._send(Buffer.from(String(text), 'utf8'), 0x1); }
  close() { try { this.socket.end(); } catch (e) {} }
}

export function createWsServer({ host = '127.0.0.1', port = 48760, onConnection = () => {} } = {}) {
  const server = net.createServer((socket) => {
    const conn = new WsConnection(socket, { isServer: true });
    conn.onMessage = (text) => onConnection(conn, text);
    conn.onClose = () => onConnection(conn, null);
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => {
      server.removeListener('error', reject);
      resolve({ server, port: server.address().port });
    });
  });
}

export function connectWs({ host = '127.0.0.1', port = 48760, path = '/', onMessage = () => {}, onClose = () => {} } = {}) {
  return new Promise((resolve, reject) => {
    const socket = net.connect(port, host, () => {
      const key = crypto.randomBytes(16).toString('base64');
      socket.write(
        'GET ' + path + ' HTTP/1.1\r\n' +
        'Host: ' + host + ':' + port + '\r\n' +
        'Upgrade: websocket\r\nConnection: Upgrade\r\n' +
        'Sec-WebSocket-Key: ' + key + '\r\n' +
        'Sec-WebSocket-Version: 13\r\n' +
        'Origin: null\r\n\r\n'
      );
      let head = Buffer.alloc(0);
      const onHead = (chunk) => {
        head = Buffer.concat([head, chunk]);
        const idx = head.indexOf('\r\n\r\n');
        if (idx < 0) return;
        const status = head.subarray(0, idx).toString('utf8');
        socket.removeListener('data', onHead);
        socket.removeListener('error', onErr);
        if (!/^HTTP\/1\.1 101/.test(status)) {
          reject(new Error('WebSocket upgrade failed: ' + status.split('\r\n')[0]));
          socket.destroy();
          return;
        }
        const conn = new WsConnection(socket, { maskOutgoing: true });
        conn.onMessage = onMessage;
        conn.onClose = onClose;
        const rest = head.subarray(idx + 4);
        if (rest.length) conn._data(rest);
        resolve(conn);
      };
      const onErr = (e) => reject(e);
      socket.on('data', onHead);
      socket.once('error', onErr);
    });
    socket.once('error', reject);
  });
}
