// خادم غرف «مسابقة المجلس»: كل غرفة Durable Object يربط اللاعبين عبر WebSocket.
// الخادم وسيط بسيط: يحفظ "حضور" كل لاعب (presence) ويرسل القائمة كاملة للكل عند أي تغيير.
// منطق اللعبة كله عند المضيف (مرجع الحالة)، والخادم ما يعرف الإجابات.
const GAME_SRC = "https://raw.githubusercontent.com/Mohammedsaud-bot/majlis-quiz/main/app/src/main/assets/index.html";
const STATIC = { "/manifest.webmanifest": "application/manifest+json", "/icon-192.png": "image/png", "/icon-512.png": "image/png", "/apple-touch-icon.png": "image/png", "/favicon.ico": "image/png" };
const RAW = "https://raw.githubusercontent.com/Mohammedsaud-bot/majlis-quiz/main/web";
const ORIGINS = ["https://mohammedsaud-bot.github.io", "https://majlis-rooms.njo010om.workers.dev", "null"];
const MAX_PEERS = 12, MAX_PRESENCE = 4500, MAX_MSG = 6000;

export class Room {
  constructor(state) { this.state = state; this.peers = new Map(); }
  async fetch(req) {
    if (req.headers.get("Upgrade") !== "websocket") return new Response("expected websocket", { status: 426 });
    const url = new URL(req.url);
    const want = (url.searchParams.get("id") || "").toLowerCase();
    const id = /^[a-z0-9]{8,16}$/.test(want) ? want : crypto.randomUUID().replace(/-/g, "").slice(0, 12);
    const [client, server] = Object.values(new WebSocketPair());
    server.accept();
    // اتصال سابق بنفس المعرّف (إعادة اتصال) يُغلق ويُستبدل مع الاحتفاظ بحضوره
    let presence = {};
    for (const [ws, p] of this.peers) if (p.id === id) { presence = p.presence; this.peers.delete(ws); try { ws.close(4000, "replaced"); } catch (e) {} }
    if (this.peers.size >= MAX_PEERS) { server.send(JSON.stringify({ t: "full" })); server.close(4001, "full"); return new Response(null, { status: 101, webSocket: client }); }
    const me = { id, presence, bucket: 30, last: Date.now() };
    this.peers.set(server, me);
    server.addEventListener("message", (e) => this.onMessage(server, e.data));
    const bye = () => { if (this.peers.delete(server)) this.broadcast(); };
    server.addEventListener("close", bye);
    server.addEventListener("error", bye);
    server.send(JSON.stringify({ t: "hi", me: id }));
    this.broadcast();
    return new Response(null, { status: 101, webSocket: client });
  }
  onMessage(ws, data) {
    const me = this.peers.get(ws);
    if (!me || typeof data !== "string" || data.length > MAX_MSG) return;
    // حد معدل بسيط: 30 رسالة رصيد، تتجدد 20 في الثانية
    const now = Date.now(); me.bucket = Math.min(30, me.bucket + (now - me.last) / 50); me.last = now;
    if (me.bucket < 1) return; me.bucket--;
    let m; try { m = JSON.parse(data); } catch (e) { return; }
    if (m && m.t === "ping") { ws.send('{"t":"pong"}'); return; }
    if (m && m.t === "p" && m.patch && typeof m.patch === "object" && !Array.isArray(m.patch)) {
      const next = { ...me.presence };
      for (const [k, v] of Object.entries(m.patch)) { if (!/^[a-z]{1,8}$/.test(k)) continue; if (v === null) delete next[k]; else next[k] = v; }
      if (JSON.stringify(next).length > MAX_PRESENCE) { ws.send('{"t":"err","e":"too_big"}'); return; }
      me.presence = next; this.broadcast();
    }
  }
  broadcast() {
    const msg = JSON.stringify({ t: "peers", peers: [...this.peers.values()].map(p => ({ id: p.id, presence: p.presence })) });
    for (const ws of this.peers.keys()) { try { ws.send(msg); } catch (e) {} }
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === "/" || url.pathname === "/index.html") {
      const r = await fetch(GAME_SRC, { cf: { cacheTtl: 120, cacheEverything: true } });
      if (!r.ok) return new Response("تعذر تحميل اللعبة، جرّب بعد شوي", { status: 502, headers: { "content-type": "text/plain; charset=utf-8" } });
      return new Response(r.body, { headers: { "content-type": "text/html; charset=utf-8", "cache-control": "public, max-age=60", "x-content-type-options": "nosniff" } });
    }
    if (STATIC[url.pathname]) {
      const f = url.pathname === "/favicon.ico" ? "/icon-192.png" : url.pathname;
      const r = await fetch(RAW + f, { cf: { cacheTtl: 3600, cacheEverything: true } });
      if (!r.ok) return new Response("not found", { status: 404 });
      return new Response(r.body, { headers: { "content-type": STATIC[url.pathname], "cache-control": "public, max-age=86400" } });
    }
    if (url.pathname === "/health") return new Response("majlis-rooms ok", { headers: { "access-control-allow-origin": "*" } });
    const m = url.pathname.match(/^\/room\/([a-z0-9]{4})$/);
    if (!m) return new Response("not found", { status: 404 });
    const origin = req.headers.get("Origin") || "null";
    if (!ORIGINS.includes(origin)) return new Response("forbidden", { status: 403 });
    return env.ROOMS.get(env.ROOMS.idFromName(m[1])).fetch(req);
  }
};
