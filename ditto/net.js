// ditto.io rooms: the site has no server, so room messages travel through a free public MQTT
// broker over a secure WebSocket. The host's browser runs the match; everyone else sends their
// moves to the host and draws whatever state the host broadcasts.
// A minimal MQTT 3.1.1 client: QoS 0 only, which is all a turn-based game needs.

const BROKERS = (() => {
  const own = new URLSearchParams(location.search).get('broker');
  return own ? [own] : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
})();
const enc = new TextEncoder(), dec = new TextDecoder();

class Mqtt {
  constructor(url, will) { this.url = url; this.will = will; this.subs = new Map(); this.pid = 1; this.buf = new Uint8Array(0); this.onclose = null; }
  static str(s) { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
  static packet(head, body) {
    const len = []; let n = body.length;
    do { let d = n % 128; n = Math.floor(n / 128); if (n) d |= 128; len.push(d); } while (n);
    return new Uint8Array([head, ...len, ...body]);
  }
  connect(timeout = 6000) {
    return new Promise((ok, fail) => {
      let done = false;
      const end = (err) => { if (done) return; done = true; clearTimeout(t); err ? fail(err) : ok(this); };
      const t = setTimeout(() => { end(new Error('timeout')); try { this.ws.close(); } catch (e) {} }, timeout);
      let ws;
      try { ws = this.ws = new WebSocket(this.url, 'mqtt'); } catch (e) { return end(e); }
      ws.binaryType = 'arraybuffer';
      this.id = 'dio' + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 8);
      ws.onopen = () => {
        const w = this.will, flags = 0x02 | (w ? 0x04 : 0);
        const body = [0, 4, 77, 81, 84, 84, 4, flags, 0, 30, ...Mqtt.str(this.id)];
        if (w) body.push(...Mqtt.str(w.topic), ...Mqtt.str(JSON.stringify(w.msg)));
        ws.send(Mqtt.packet(0x10, body));
      };
      ws.onmessage = e => this.data(new Uint8Array(e.data), end);
      ws.onerror = () => end(new Error('socket'));
      ws.onclose = () => { clearInterval(this.ping); end(new Error('closed')); if (this.up && this.onclose) { this.up = false; this.onclose(); } };
    });
  }
  data(chunk, end) {
    const b = new Uint8Array(this.buf.length + chunk.length); b.set(this.buf); b.set(chunk, this.buf.length); this.buf = b;
    for (;;) {
      const x = this.buf; if (x.length < 2) return;
      let len = 0, mul = 1, i = 1, c;
      do { if (i >= x.length) return; c = x[i++]; len += (c & 127) * mul; mul *= 128; } while (c & 128);
      if (x.length < i + len) return;
      const head = x[0], body = x.subarray(i, i + len);
      this.buf = x.slice(i + len);
      const type = head >> 4;
      if (type === 2) { // CONNACK
        if (body[1] === 0) {
          this.up = true; this.seen = Date.now();
          this.ping = setInterval(() => {
            if (Date.now() - this.seen > 50000) { try { this.ws.close(); } catch (e) {} return; }
            this.send(new Uint8Array([0xc0, 0]));
          }, 15000);
          end();
        } else end(new Error('refused ' + body[1]));
      } else if (type === 3) { // PUBLISH
        this.seen = Date.now();
        const tl = (body[0] << 8) | body[1], topic = dec.decode(body.subarray(2, 2 + tl));
        const q = (head >> 1) & 3, off = 2 + tl + (q ? 2 : 0);
        let msg; try { msg = JSON.parse(dec.decode(body.subarray(off))); } catch (e) { continue; }
        const fn = this.subs.get(topic); if (fn) try { fn(msg); } catch (e) { console.error(e); }
      } else this.seen = Date.now();
    }
  }
  send(bytes) { if (this.ws && this.ws.readyState === 1) { this.ws.send(bytes); return true; } return false; }
  sub(topic, fn) { this.subs.set(topic, fn); const id = this.pid++ & 0xffff || 1; this.send(Mqtt.packet(0x82, [id >> 8, id & 255, ...Mqtt.str(topic), 0])); }
  pub(topic, msg) { return this.send(Mqtt.packet(0x30, [...Mqtt.str(topic), ...enc.encode(JSON.stringify(msg))])); }
  close() { this.up = false; clearInterval(this.ping); this.send(new Uint8Array([0xe0, 0])); try { this.ws.close(); } catch (e) {} }
}

// Room codes: four characters, no look-alikes (no I, L, O, 0 or 1).
const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
const topic = (code, who) => 'dittoio/br1/' + code + '/' + who; // who: h (host → all) or p (players → host)

// A link to one room. role 'host' listens on p and broadcasts on h; role 'guest' the reverse.
// Reconnects by itself (same broker) when the socket drops.
class Room {
  constructor(code, role, me, broker) {
    Object.assign(this, { code, role, me, broker, onmsg: null, onstatus: null, closed: false });
  }
  will() { return this.role === 'host' ? { topic: topic(this.code, 'h'), msg: { t: 'gone', from: this.me } } : { topic: topic(this.code, 'p'), msg: { t: 'drop', from: this.me } }; }
  async open(url) {
    const m = new Mqtt(url, this.will());
    await m.connect();
    this.m = m; this.broker = url;
    m.sub(topic(this.code, this.role === 'host' ? 'p' : 'h'), msg => this.onmsg && this.onmsg(msg));
    if (this.role === 'host') m.sub(topic(this.code, 'h'), msg => { if (msg.from !== this.me && this.onrival) this.onrival(msg); });
    m.onclose = () => this.lost();
    return this;
  }
  async lost() {
    if (this.closed) return;
    this.onstatus && this.onstatus('reconnecting');
    for (let n = 0; !this.closed; n++) {
      await new Promise(r => setTimeout(r, Math.min(8000, 600 * 2 ** n)));
      if (this.closed) return;
      try { await this.open(this.broker); this.onstatus && this.onstatus('online'); return; } catch (e) {}
    }
  }
  send(msg) { msg.from = this.me; return this.m ? this.m.pub(topic(this.code, this.role === 'host' ? 'h' : 'p'), msg) : false; }
  close(last) { if (last) this.send(last); this.closed = true; setTimeout(() => this.m && this.m.close(), 150); }
}

// Host: claim a fresh code on the first broker that answers. A code is taken if another host
// answers a probe on it within a second.
async function hostRoom(me) {
  let err;
  for (const url of BROKERS) {
    for (let tries = 0; tries < 4; tries++) {
      const code = newCode(), room = new Room(code, 'host', me);
      try { await room.open(url); } catch (e) { err = e; break; }
      let rival = false; room.onrival = () => { rival = true; };
      room.m.pub(topic(code, 'p'), { t: 'probe', from: me });
      await new Promise(r => setTimeout(r, 900));
      if (!rival) { room.onrival = null; return room; }
      room.close();
    }
  }
  throw err || new Error('no broker');
}
// Guest: look for the code's host on each broker in turn.
async function joinRoom(code, me, hello) {
  for (const url of BROKERS) {
    const room = new Room(code, 'guest', me);
    try { await room.open(url); } catch (e) { continue; }
    const first = await new Promise(res => {
      const t = setTimeout(() => res(null), 3500);
      // the host's first state that seats us, or its word that the room is full
      room.onmsg = msg => { if ((msg.t === 'st' && msg.s && msg.s.pl.some(p => p.id === me)) || (msg.t === 'full' && msg.to === me)) { clearTimeout(t); res(msg); } };
      room.send(Object.assign({ t: 'join' }, hello));
    });
    if (first) { room.onmsg = null; return { room, first }; }
    room.close();
  }
  return null;
}
