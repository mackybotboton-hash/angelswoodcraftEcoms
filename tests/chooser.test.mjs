import assert from "node:assert";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const ROOT = process.cwd();
const PORT_HOST = "127.0.0.1";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".json": "application/json; charset=utf-8"
};

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

function walkHtmlFiles(dir = ROOT, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkHtmlFiles(full, out);
    else if (entry.name.endsWith(".html")) out.push(path.relative(ROOT, full).replace(/\\/g, "/"));
  }
  return out;
}

// ==================== STATIC CHECKS ====================
function runStaticChecks() {
  const siteCss = read("shared/site.css");
  for (const rule of [
    "[hidden]",
    "display: none !important",
    ".chooser {",
    ".chooser-panel {",
    ".chooser-close {",
    ".mp-btn {",
    ".mp-mark {",
    ".mp-ext {",
    "@media (max-width: 820px), (orientation: portrait)"
  ]) {
    assert(siteCss.includes(rule), `shared/site.css missing required chooser rule: ${rule}`);
  }

  // Every HTML page referencing the chooser (directly or via imported JS module) must load /shared/site.css
  const htmlFiles = walkHtmlFiles();
  let chooserPagesChecked = 0;
  for (const relHtml of htmlFiles) {
    const html = read(relHtml);
    let usesChooser = /\bid="chooser"|\bclass="chooser"|chooser\.js/.test(html);

    if (!usesChooser) {
      const scriptSrcs = [...html.matchAll(/<script[^>]+src="([^"]+)"/gi)].map((m) => m[1]);
      for (const src of scriptSrcs) {
        if (/^https?:\/\//i.test(src)) continue;
        const jsPath = src.startsWith("/") ? src.slice(1) : path.posix.join(path.posix.dirname(relHtml), src);
        if (fs.existsSync(path.join(ROOT, jsPath))) {
          const jsSrc = read(jsPath);
          if (/chooser\.js|mountChooser/.test(jsSrc)) {
            usesChooser = true;
            break;
          }
        }
      }
    }

    if (usesChooser) {
      chooserPagesChecked++;
      assert(
        /<link[^>]+rel="stylesheet"[^>]+href="\/shared\/site\.css"[^>]*>/i.test(html),
        `${relHtml} uses chooser but does not load root-absolute /shared/site.css`
      );
      if (/\bid="chooser"/.test(html)) {
        const tagMatch = html.match(/<[^>]*\bid="chooser"[^>]*>/i);
        assert(tagMatch && /\bhidden\b/i.test(tagMatch[0]), `${relHtml} #chooser element must have the hidden attribute in initial HTML`);
      }
    }
  }
  assert(chooserPagesChecked >= 2, `Expected at least 2 HTML pages using chooser, found ${chooserPagesChecked}`);

  // Hero must not duplicate inline .chooser-panel styles
  const heroHtml = read("index.html");
  const heroStyleMatch = heroHtml.match(/<style>([\s\S]*?)<\/style>/i);
  assert(heroStyleMatch && !heroStyleMatch[1].includes(".chooser-panel"), "index.html must not duplicate inline .chooser-panel CSS");

  // All SVGs in shared/chooser.js must declare explicit width and height
  const chooserJs = read("shared/chooser.js");
  assert(chooserJs.includes("chooserEl.hidden = true"), "shared/chooser.js must set chooserEl.hidden = true");
  assert(chooserJs.includes("document.documentElement.style.overflow"), "shared/chooser.js must lock/restore background scroll");

  const chooserSvgs = [...chooserJs.matchAll(/<svg\b[^>]*>/gi)].map((m) => m[0]);
  assert(chooserSvgs.length >= 4, "Expected SVG icons in shared/chooser.js");
  for (const svgTag of chooserSvgs) {
    assert(/\bwidth="\d+"/.test(svgTag) && /\bheight="\d+"/.test(svgTag), `SVG missing explicit width/height in shared/chooser.js: ${svgTag}`);
  }

  // Hero #chooser & renderChooserContent SVGs must declare explicit width and height
  const heroMpExtMatch = heroHtml.match(/<svg class="mp-ext"[^>]*>/i);
  assert(heroMpExtMatch && /\bwidth="\d+"/.test(heroMpExtMatch[0]) && /\bheight="\d+"/.test(heroMpExtMatch[0]), "Hero .mp-ext SVG must have explicit width/height");

  console.log(`STATIC CHOOSER CHECKS PASSED (${chooserPagesChecked} chooser pages verified)`);
}

// ==================== HEADLESS BROWSER CHECKS ====================
function findBrowserBinary() {
  const candidates = [
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
  ];
  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  return null;
}

function resolveRoute(urlPath) {
  const clean = urlPath.split("?")[0];
  if (clean === "/" || clean === "/index.html") return path.join(ROOT, "index.html");
  if (/^\/product\/[^.]+$/.test(clean)) return path.join(ROOT, "product", "index.html");
  if (/^\/p\/[^.]+$/.test(clean)) return path.join(ROOT, "p", "index.html");
  if (/^\/journal\/[^.]+$/.test(clean)) return path.join(ROOT, "journal", "post.html");

  const direct = path.join(ROOT, clean);
  if (fs.existsSync(direct) && fs.statSync(direct).isFile()) return direct;
  const htmlFile = `${direct}.html`;
  if (fs.existsSync(htmlFile) && fs.statSync(htmlFile).isFile()) return htmlFile;
  const dirIndex = path.join(direct, "index.html");
  if (fs.existsSync(dirIndex) && fs.statSync(dirIndex).isFile()) return dirIndex;
  return null;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const target = resolveRoute(req.url || "/");
      if (!target) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      fs.createReadStream(target).pipe(res);
    });
    server.listen(0, PORT_HOST, () => {
      const { port } = server.address();
      resolve({ server, baseUrl: `http://${PORT_HOST}:${port}` });
    });
  });
}

function connectCdp(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();

    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        close() {
          try { ws.close(); } catch {}
        }
      });
    });

    ws.addEventListener("message", (event) => {
      const msg = JSON.parse(String(event.data));
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message || "CDP error"));
        else res(msg.result);
      }
    });

    ws.addEventListener("error", (err) => reject(err));
  });
}

async function launchHeadlessBrowser() {
  const bin = findBrowserBinary();
  if (!bin) throw new Error("No Chrome or Edge binary found.");

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "aw-chooser-cdp-"));
  const proc = spawn(
    bin,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-first-run",
      "--no-default-browser-check",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank"
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  const wsEndpoint = await new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error("Timed out waiting for DevTools WebSocket URL")), 10000);
    let log = "";
    const onData = (chunk) => {
      log += chunk.toString();
      const m = /DevTools listening on (ws:\/\/[^\r\n]+)/.exec(log);
      if (m) {
        clearTimeout(timeout);
        resolve(m[1]);
      }
    };
    proc.stdout.on("data", onData);
    proc.stderr.on("data", onData);
    proc.on("exit", (code) => {
      clearTimeout(timeout);
      reject(new Error(`Browser exited early (${code}): ${log.slice(0, 400)}`));
    });
  });

  const browserCdp = await connectCdp(wsEndpoint);
  const { targetInfos } = await browserCdp.send("Target.getTargets");
  let pageTarget = targetInfos.find((t) => t.type === "page");
  if (!pageTarget) {
    const created = await browserCdp.send("Target.createTarget", { url: "about:blank" });
    pageTarget = { targetId: created.targetId };
  }
  const pageWsUrl = wsEndpoint.replace(/\/devtools\/browser\/.*$/, `/devtools/page/${pageTarget.targetId}`);
  const pageCdp = await connectCdp(pageWsUrl);
  await pageCdp.send("Page.enable");
  await pageCdp.send("Runtime.enable");

  return {
    pageCdp,
    async cleanup() {
      pageCdp.close();
      browserCdp.close();
      try { proc.kill("SIGKILL"); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    }
  };
}

async function verifyRouteInBrowser(pageCdp, baseUrl, { route, vp, triggerSelector, closeSelector, isHero }) {
  await pageCdp.send("Emulation.setDeviceMetricsOverride", {
    width: vp.width,
    height: vp.height,
    deviceScaleFactor: 1,
    mobile: vp.width <= 820
  });
  await pageCdp.send("Page.navigate", { url: `${baseUrl}${route}` });

  const readyExpr = isHero
    ? `new Promise((r) => { const s = Date.now(); (function c() { if (document.getElementById("chooser") && document.querySelector(".nav-cta") || Date.now()-s > 4000) return setTimeout(() => r(true), 120); setTimeout(c, 80); })(); })`
    : `new Promise((r) => { const s = Date.now(); (function c() { if (document.querySelector(".chooser") && document.querySelector(".pd-actions .btn-pill.fill") || Date.now()-s > 7000) return setTimeout(() => r(true), 120); setTimeout(c, 80); })(); })`;
  await pageCdp.send("Runtime.evaluate", { expression: readyExpr, awaitPromise: true });

  // 1. Before clicking: chooser must be hidden & out of flow
  const before = (await pageCdp.send("Runtime.evaluate", {
    expression: `(() => {
      const c = document.querySelector(".chooser");
      if (!c) return { error: "Missing .chooser" };
      const st = getComputedStyle(c);
      const r = c.getBoundingClientRect();
      return { hiddenAttr: c.hidden, display: st.display, height: r.height, width: r.width, overflow: document.documentElement.style.overflow };
    })()`,
    returnByValue: true
  })).result.value;

  const ctx = `${route} ${vp.width}x${vp.height} (${triggerSelector})`;
  assert(!before.error, `${ctx} before: ${before.error}`);
  assert.strictEqual(before.hiddenAttr, true, `${ctx}: chooser must start with hidden=true`);
  assert.strictEqual(before.display, "none", `${ctx}: chooser must compute display:none before open`);
  assert.strictEqual(before.height, 0, `${ctx}: chooser must have height 0 before open`);

  // 2. Click trigger & verify styled modal/bottom-sheet overlay (allow time for live links after instant loading state)
  const afterOpen = (await pageCdp.send("Runtime.evaluate", {
    expression: `new Promise((resolve) => {
      const btn = document.querySelector(${JSON.stringify(triggerSelector)});
      if (!btn) return resolve({ error: "Missing trigger" });
      btn.click();
      const start = Date.now();
      (function poll() {
        const c = document.querySelector(".chooser");
        const hasLinks = c && c.querySelectorAll(".mp-btn").length > 0;
        const doneWaiting = Date.now() - start >= 6000;
        if ((hasLinks && Date.now() - start >= 420) || doneWaiting) {
          const panel = c.querySelector(".chooser-panel");
          const header = document.querySelector("header.nav, header.site-nav");
          const stC = getComputedStyle(c);
          const stP = getComputedStyle(panel);
          const pRect = panel.getBoundingClientRect();
          const links = [...c.querySelectorAll(".mp-btn")].map((a) => {
            const st = getComputedStyle(a);
            const r = a.getBoundingClientRect();
            return { text: a.textContent.trim(), height: r.height, textDec: st.textDecorationLine, color: st.color, borderRadius: st.borderRadius };
          });
          const svgs = [...c.querySelectorAll("svg")].map((s) => {
            const r = s.getBoundingClientRect();
            return { cls: s.getAttribute("class") || "", w: r.width, h: r.height };
          });
          return resolve({
            hiddenAttr: c.hidden,
            isOpen: c.classList.contains("is-open"),
            position: stC.position,
            zIndex: Number(stC.zIndex) || 0,
            headerZ: header ? (Number(getComputedStyle(header).zIndex) || 0) : 0,
            panelBg: stP.backgroundColor,
            panelBottom: pRect.bottom,
            innerHeight: window.innerHeight,
            overflow: document.documentElement.style.overflow,
            links,
            svgs
          });
        }
        setTimeout(poll, 100);
      })();
    })`,
    awaitPromise: true,
    returnByValue: true
  })).result.value;

  assert(!afterOpen.error, `${ctx} open: ${afterOpen.error}`);
  assert.strictEqual(afterOpen.hiddenAttr, false, `${ctx}: chooser must unhide when opened`);
  assert.strictEqual(afterOpen.isOpen, true, `${ctx}: chooser must have .is-open when opened`);
  assert.strictEqual(afterOpen.position, "fixed", `${ctx}: chooser must be position:fixed`);
  assert(afterOpen.zIndex >= 50 && afterOpen.zIndex > afterOpen.headerZ, `${ctx}: chooser z-index (${afterOpen.zIndex}) must exceed header (${afterOpen.headerZ})`);
  assert(afterOpen.panelBg && afterOpen.panelBg !== "rgba(0, 0, 0, 0)", `${ctx}: chooser panel must have styled dark background, got ${afterOpen.panelBg}`);
  if (!isHero) {
    assert.strictEqual(afterOpen.overflow, "hidden", `${ctx}: background page scroll must be locked when open`);
  }
  assert(afterOpen.links.length > 0, `${ctx}: expected marketplace links inside chooser`);
  for (const l of afterOpen.links) {
    assert(l.height >= 44, `${ctx}: mp-btn "${l.text}" height ${l.height}px < 44px`);
    assert.strictEqual(l.textDec, "none", `${ctx}: mp-btn "${l.text}" must not have underline`);
    assert.notStrictEqual(l.color, "rgb(0, 0, 238)", `${ctx}: mp-btn "${l.text}" must not be default link blue`);
  }
  for (const s of afterOpen.svgs) {
    assert(s.w > 0 && s.w <= 28 && s.h > 0 && s.h <= 28, `${ctx}: chooser SVG "${s.cls}" oversized or collapsed (${s.w}x${s.h})`);
  }
  if (vp.width <= 820) {
    assert(Math.abs(afterOpen.panelBottom - afterOpen.innerHeight) <= 2, `${ctx}: mobile chooser should dock as bottom sheet`);
  }

  // 3. Close via closeSelector (or Escape) and confirm hidden again + scroll restored
  const afterClose = (await pageCdp.send("Runtime.evaluate", {
    expression: `new Promise((resolve) => {
      const cls = document.querySelector(${JSON.stringify(closeSelector)});
      if (cls) cls.click();
      else window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
      setTimeout(() => {
        const c = document.querySelector(".chooser");
        resolve({
          hiddenAttr: c.hidden,
          isOpen: c.classList.contains("is-open"),
          display: getComputedStyle(c).display,
          overflow: document.documentElement.style.overflow
        });
      }, 80);
    })`,
    awaitPromise: true,
    returnByValue: true
  })).result.value;

  assert.strictEqual(afterClose.hiddenAttr, true, `${ctx}: chooser must restore hidden=true after close`);
  assert.strictEqual(afterClose.isOpen, false, `${ctx}: chooser must remove .is-open after close`);
  assert.strictEqual(afterClose.display, "none", `${ctx}: chooser must compute display:none after close`);
  if (!isHero) {
    assert.strictEqual(afterClose.overflow, "", `${ctx}: background scroll overflow must restore after close`);
  }
}

async function run() {
  runStaticChecks();

  const { server, baseUrl } = await startStaticServer();
  let browser = null;
  try {
    browser = await launchHeadlessBrowser();
    const { pageCdp } = browser;

    const cases = [
      { route: "/product/heirloom-tray", vp: { width: 1280, height: 800 }, triggerSelector: ".pd-actions .btn-pill.fill", closeSelector: null, isHero: false },
      { route: "/product/heirloom-tray", vp: { width: 390, height: 844 }, triggerSelector: ".site-nav .site-cta", closeSelector: ".chooser-close", isHero: false },
      { route: "/", vp: { width: 1440, height: 900 }, triggerSelector: ".nav-cta", closeSelector: "#chooser-close", isHero: true },
      { route: "/", vp: { width: 390, height: 844 }, triggerSelector: ".nav-cta", closeSelector: "#chooser-close", isHero: true }
    ];

    for (const tc of cases) {
      await verifyRouteInBrowser(pageCdp, baseUrl, tc);
    }

    console.log(`ALL ${cases.length} LIVE CHOOSER CHECKS PASSED`);
  } finally {
    if (browser) await browser.cleanup();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
