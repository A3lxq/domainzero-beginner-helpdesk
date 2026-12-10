// Meridian Systems Helpdesk -- a deliberately vulnerable Node.js app.
// No npm dependencies on purpose (just Node's built-in http/url) --
// MinIO's community binaries disappearing from distribution mid-
// project is a fresh enough lesson not to add an avoidable external
// dependency to a box that doesn't need one.
"use strict";
const http = require("http");
const fs = require("fs");

const FLAGS = JSON.parse(fs.readFileSync("/opt/app/flags.json", "utf8"));
const OPS_ACCOUNT = "ops-triage";
const OPS_PASSWORD = "Triage-Escalate-99!"; // fixed/narrative -- leaked via the auth-bypassed admin endpoint

// --- THE vulnerability: a naive recursive merge with no __proto__/
// constructor/prototype key filtering. For plain objects this merges
// `__proto__` right into Object.prototype itself (an ordinary,
// real-world prototype-pollution bug class, not contrived for this
// box -- the same missing-key-filter pattern shows up in real naive
// deep-merge implementations and in several real npm packages'
// pre-patch CVEs).
function merge(target, source) {
  for (const key in source) {
    if (source[key] !== null && typeof source[key] === "object") {
      if (typeof target[key] !== "object" || target[key] === null) target[key] = {};
      merge(target[key], source[key]);
    } else {
      target[key] = source[key];
    }
  }
  return target;
}

function sendJson(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) });
  res.end(body);
}

function sendText(res, status, text, contentType = "text/plain") {
  res.writeHead(status, { "Content-Type": contentType, "Content-Length": Buffer.byteLength(text) });
  res.end(text);
}

// Meridian Systems' internal-tools house style -- a muted corporate
// blue, reused (with its own per-box accent/wordmark) across the other
// Domain Zero Directory boxes that have a real web page.
const STYLE_CSS = `:root {
  --bg: #f4f6fa;
  --surface: #ffffff;
  --border: #d7dee8;
  --text: #1c2b3a;
  --text-muted: #5b6b7c;
  --brand: #1d4e89;
  --pill-open-bg: #fff4e5; --pill-open-fg: #9a5b00;
  --pill-closed-bg: #e6f4ea; --pill-closed-fg: #1a7f37;
  --radius: 6px;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
  font-size: 14px;
  line-height: 1.55;
}
a { color: var(--brand); text-decoration: none; }
a:hover { text-decoration: underline; }
header.site-header { background: var(--brand); color: #fff; padding: 14px 24px; }
header.site-header .header-inner { max-width: 820px; margin: 0 auto; display: flex; align-items: center; gap: 10px; }
header.site-header .brand { font-weight: 700; font-size: 16px; color: #fff; letter-spacing: .2px; }
header.site-header .tag { font-size: 12px; color: #cfe0f5; margin-left: auto; }
main { max-width: 820px; margin: 32px auto; padding: 0 24px; }
h1 { font-size: 22px; margin: 0 0 6px; }
.meta { color: var(--text-muted); margin: 0 0 18px; }
.ticket-meta { color: var(--text-muted); font-size: 13px; margin: 2px 0 14px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px 20px; margin-bottom: 16px; }
ul.link-list { list-style: none; margin: 0; padding: 0; }
ul.link-list li { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid var(--border); }
ul.link-list li:last-child { border-bottom: none; }
.pill { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.pill-closed { background: var(--pill-closed-bg); color: var(--pill-closed-fg); }
.pill-open { background: var(--pill-open-bg); color: var(--pill-open-fg); }
code { background: #f1f4f8; border-radius: 4px; padding: 2px 6px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12.5px; }
`;

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = "";
    req.on("data", (chunk) => {
      data += chunk;
      if (data.length > 1_000_000) req.destroy();
    });
    req.on("end", () => resolve(data));
    req.on("error", reject);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === "GET" && url.pathname === "/style.css") {
    sendText(res, 200, STYLE_CSS, "text/css");
    return;
  }

  if (req.method === "GET" && url.pathname === "/") {
    sendText(
      res, 200,
      `<!doctype html><html><head><title>Meridian Systems Helpdesk</title><link rel="stylesheet" href="/style.css"></head><body>
<header class="site-header"><div class="header-inner"><span class="brand">Meridian Systems</span><span class="tag">Internal Helpdesk</span></div></header>
<main>
<h1>Internal Helpdesk</h1>
<p class="meta">Log a ticket, check ticket status, or view the changelog.</p>
<!-- ${FLAGS["1"]} -->
<div class="card">
<ul class="link-list">
  <li><a href="/tickets/1">Ticket #1</a> <span class="pill pill-closed">closed</span></li>
  <li><a href="/CHANGELOG.md">Changelog</a></li>
</ul>
</div>
</main>
</body></html>`,
      "text/html",
    );
    return;
  }

  if (req.method === "GET" && url.pathname === "/tickets/1") {
    sendText(
      res, 200,
      `<!doctype html><html><head><title>Ticket #1 -- Meridian Systems Helpdesk</title><link rel="stylesheet" href="/style.css"></head><body>
<header class="site-header"><div class="header-inner"><a class="brand" href="/" style="color:#fff">Meridian Systems</a><span class="tag">Internal Helpdesk</span></div></header>
<main>
<h1>Welcome to the new helpdesk portal <span class="pill pill-closed">closed</span></h1>
<p class="ticket-meta">Ticket #1 &middot; submitted by: onboarding-bot</p>
<div class="card">
<p>Welcome flag: <code>${FLAGS["2"]}</code></p>
<p>Heads up: profile preferences now accept nested JSON (see the
changelog) &mdash; handy for saving complex notification settings.</p>
</div>
</main>
</body></html>`,
      "text/html",
    );
    return;
  }

  if (req.method === "GET" && url.pathname === "/CHANGELOG.md") {
    sendText(
      res, 200,
      `# Changelog

## v2.4.0
- Profile preferences (POST /api/profile) now accept arbitrary nested
  JSON objects, merged into your saved settings. No more flat
  key-value pairs only!

Changelog flag: ${FLAGS["3"]}

(Internal note, should've been removed before this went out: the
merge is a plain recursive \`for...in\` walk, nothing special-cased.)`,
      "text/markdown",
    );
    return;
  }

  if (req.method === "POST" && url.pathname === "/api/profile") {
    let parsed;
    try {
      parsed = JSON.parse(await readBody(req));
    } catch {
      sendJson(res, 400, { error: "invalid JSON" });
      return;
    }
    const merged = merge({}, parsed);
    sendJson(res, 200, { merged, flag4: FLAGS["4"] });
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/whoami") {
    const ctx = {}; // a fresh plain object every request -- its own
    // properties are never set to isAdmin anywhere in this app. If
    // this reads true, it can only be because Object.prototype itself
    // was polluted by a prior /api/profile request.
    const body = { isAdmin: !!ctx.isAdmin };
    if (ctx.isAdmin) body.flag5 = FLAGS["5"];
    sendJson(res, 200, body);
    return;
  }

  if (req.method === "GET" && url.pathname === "/api/admin/users") {
    const ctx = {};
    if (!ctx.isAdmin) {
      sendJson(res, 403, { error: "forbidden" });
      return;
    }
    sendJson(res, 200, {
      flag6: FLAGS["6"],
      users: [{ username: OPS_ACCOUNT, password: OPS_PASSWORD, note: "also this account's SSH login on the helpdesk host -- never rotated" }],
    });
    return;
  }

  sendJson(res, 404, { error: "not found" });
});

server.listen(5000, "0.0.0.0");
