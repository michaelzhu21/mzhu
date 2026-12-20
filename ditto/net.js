// ditto.io rooms: the site has no server, so room messages travel through a free public MQTT
// broker over a secure WebSocket. The host's browser runs the match; everyone else sends their
// moves to the host and draws whatever state the host broadcasts.
// A minimal MQTT 3.1.1 client: QoS 0 only, which is all a turn-based game needs.

const BROKERS = (() => {
  const own = new URLSearchParams(location.search).get('broker');
  return own ? own.split(',') : ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'];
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
    const m = this.trying = new Mqtt(url, this.will());
    m.t0 = Date.now();
    try { await m.connect(); } finally { this.trying = null; }
    this.m = m; this.broker = url; this.upAt = Date.now();
    m.sub(topic(this.code, this.role === 'host' ? 'p' : 'h'), msg => this.onmsg && this.onmsg(msg));
    if (this.role === 'host') m.sub(topic(this.code, 'h'), msg => { if (msg.from !== this.me && this.onrival) this.onrival(msg); });
    m.onclose = () => this.lost();
    return this;
  }
  async lost() {
    if (this.closed || this.losing) return;
    this.losing = true;
    this.onstatus && this.onstatus('reconnecting');
    for (let n = 0; !this.closed; n++) {
      if (!this.hurry) await new Promise(r => { const t = setTimeout(r, Math.min(8000, 600 * 2 ** n)); this.retry = () => { clearTimeout(t); r(); }; });
      this.retry = null; this.hurry = false;
      if (this.closed) break;
      try { await this.open(this.broker); this.losing = false; this.onstatus && this.onstatus('online'); return; } catch (e) {}
    }
    this.losing = false;
  }
  // Back from sleep or another app: retry now instead of waiting out the backoff, and ping a
  // quiet socket, dropping it if nothing answers (a phone can hold a dead one without noticing).
  wake() {
    if (this.closed) return;
    if (this.retry) return this.retry();
    if (this.losing) { // mid-attempt: drop it (it may have begun before a sleep, on a dead network) and go again at once
      this.hurry = true; const t = this.trying;
      if (t && Date.now() - t.t0 > 300) try { t.ws.close(); } catch (e) {}
      return;
    }
    const m = this.m;
    if (!m || !m.up || Date.now() - m.seen < 4000) return;
    this.alive().then(ok => { if (!ok && this.m === m && m.up) { m.onclose = null; m.close(); this.lost(); if (this.retry) this.retry(); } });
  }
  // Resolves true if the relay answers a ping within 2 s: proof that our own link works.
  alive() {
    const m = this.m, t0 = Date.now();
    if (!m || !m.up) return Promise.resolve(false);
    m.send(new Uint8Array([0xc0, 0]));
    return new Promise(r => setTimeout(() => r(this.m === m && m.up && m.seen >= t0), 2000));
  }
  send(msg) { msg.from = this.me; return this.m ? this.m.pub(topic(this.code, this.role === 'host' ? 'h' : 'p'), msg) : false; }
  close(last) { if (last) this.send(last); this.closed = true; setTimeout(() => this.m && this.m.close(), 150); }
}

// Which broker a code lives on. A host picks a code that points at the broker it reached, so a guest
// with just the code knows where to look first.
const codeBroker = code => { let h = 7; for (const c of code) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % BROKERS.length; };

// Try brokers in order, starting the next one when the current one fails or hasn't answered within
// `stagger` ms; resolves with the first result that isn't null, and hands any later win to `spare`
// (so it can be closed).
function race(urls, attempt, spare, stagger) {
  return new Promise((resolve, reject) => {
    let i = 0, live = 0, won = false, lastErr = null;
    const finish = () => { if (!won && i >= urls.length && live === 0) reject(lastErr || new Error('no answer')); };
    const next = () => {
      if (won || i >= urls.length) return finish();
      const url = urls[i++]; live++;
      let moved = false;
      const go = () => { if (!moved) { moved = true; next(); } };
      const t = setTimeout(go, stagger);
      attempt(url).then(x => {
        live--; clearTimeout(t);
        if (won) { if (x) spare(x); return; }
        if (x) { won = true; return resolve(x); }
        go(); finish();
      }, e => { live--; clearTimeout(t); lastErr = e; go(); finish(); });
    };
    next();
  });
}

// Host: claim a fresh code on the first broker that answers. A code is taken if another host
// answers a probe on it within a second.
async function hostRoom(me) {
  return race(BROKERS, async url => {
    const k = BROKERS.indexOf(url);
    for (let tries = 0; tries < 4; tries++) {
      let code; do code = newCode(); while (codeBroker(code) !== k);
      const room = new Room(code, 'host', me);
      await room.open(url);
      let rival = false; room.onrival = () => { rival = true; };
      room.m.pub(topic(code, 'p'), { t: 'probe', from: me });
      await new Promise(r => setTimeout(r, 900));
      if (!rival) { room.onrival = null; return room; }
      room.close();
    }
    return null;
  }, room => room.close(), 2500);
}
// Guest: look for the code's host, on the broker the code points at first, then the others.
async function joinRoom(code, me, hello) {
  const k = codeBroker(code), order = [BROKERS[k], ...BROKERS.filter((u, i) => i !== k)];
  try {
    return await race(order, async url => {
      const room = new Room(code, 'guest', me);
      await room.open(url);
      const first = await new Promise(res => {
        const t = setTimeout(() => res(null), 3500);
        // the host's first state that seats us, or its word that the room is full
        room.onmsg = msg => { if ((msg.t === 'st' && msg.s && msg.s.pl.some(p => p.id === me)) || (msg.t === 'full' && msg.to === me)) { clearTimeout(t); res(msg); } };
        room.send(Object.assign({ t: 'join' }, hello));
      });
      if (first) { room.onmsg = null; return { room, first }; }
      room.close();
      return null;
    }, x => x.room.close({ t: 'bye' }), 1500);
  } catch (e) { return null; }
}
