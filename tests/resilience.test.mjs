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

const PUBLIC_HTML_FILES = [
  "index.html",
  "shop/index.html",
  "product/index.html",
  "story/index.html",
  "contact/index.html",
  "p/index.html",
  "journal/index.html",
  "journal/post.html"
];

const PUBLIC_CODE_FILES = [
  ...PUBLIC_HTML_FILES,
  "shop/shop.js",
  "product/product.js",
  "shared/chrome.js",
  "shared/chooser.js",
  "shared/search.js",
  "shared/media.js",
  "shared/resilience.js"
];

function stripCommentsAndStrings(src) {
  return src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/(["'`])(?:\\.|(?!\1)[^\\])*\1/g, '""');
}

function hasTopLevelAwait(moduleSrc) {
  const cleaned = stripCommentsAndStrings(moduleSrc);
  let depth = 0;
  const tokens = cleaned.match(/\{|\}|\bawait\b/g) || [];
  for (const tok of tokens) {
    if (tok === "{") depth += 1;
    else if (tok === "}") depth = Math.max(0, depth - 1);
    else if (tok === "await" && depth === 0) return true;
  }
  return false;
}

function runStaticChecks() {
  console.log("Running static resilience checks...");

  for (const rel of PUBLIC_HTML_FILES) {
    const html = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert(
      html.includes('rel="preconnect"') && html.includes("ngltvypklrnafjvyusrz.supabase.co"),
      `${rel}: missing preconnect to Supabase host`
    );
    assert(
      html.includes("display=swap"),
      `${rel}: Google Fonts link missing display=swap`
    );

    const modScripts = [...html.matchAll(/<script\s+type="module"[^>]*>([\s\S]*?)<\/script>/gi)];
    for (const m of modScripts) {
      assert(!hasTopLevelAwait(m[1]), `${rel}: contains top-level await in inline module script`);
    }
  }

  for (const rel of PUBLIC_CODE_FILES) {
    const content = fs.readFileSync(path.join(ROOT, rel), "utf8");
    assert(!/\bstructuredClone\s*\(/.test(content), `${rel}: uses unguarded structuredClone`);
    assert(!/\brequestIdleCallback\s*\(/.test(content), `${rel}: uses unguarded requestIdleCallback`);
  }

  const dataSrc = fs.readFileSync(path.join(ROOT, "data.js"), "utf8");
  assert(dataSrc.includes("restRequest("), "data.js: missing plain fetch restRequest helper");
  assert(dataSrc.includes("aw_pub_v2:"), "data.js: missing versioned localStorage cache key");
  assert(dataSrc.includes("/rest/v1/rpc/increment_click"), "data.js: click tracking should use plain REST fetch");

  console.log("  PASS static checks");
}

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
    const listeners = new Map();

    ws.addEventListener("open", () => {
      resolve({
        send(method, params = {}) {
          const id = nextId++;
          return new Promise((res, rej) => {
            pending.set(id, { res, rej });
            ws.send(JSON.stringify({ id, method, params }));
          });
        },
        on(method, cb) {
          const arr = listeners.get(method) || [];
          arr.push(cb);
          listeners.set(method, arr);
        },
        clearListeners(method) {
          listeners.delete(method);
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
        return;
      }
      if (msg.method && listeners.has(msg.method)) {
        for (const cb of listeners.get(msg.method)) {
          try { cb(msg.params); } catch {}
        }
      }
    });

    ws.addEventListener("error", (err) => reject(err));
  });
}

async function launchHeadlessBrowser() {
  const bin = findBrowserBinary();
  if (!bin) throw new Error("No Chrome or Edge binary found for resilience test.");

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "aw-resilience-"));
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

  const wsUrl = await new Promise((resolve, reject) => {
    let buf = "";
    const timer = setTimeout(() => reject(new Error("Timed out waiting for CDP DevTools URL")), 10000);
    const onData = (chunk) => {
      buf += String(chunk);
      const m = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    };
    proc.stderr.on("data", onData);
    proc.stdout.on("data", onData);
    proc.on("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Browser exited early with code ${code}`));
    });
  });

  const browserCdp = await connectCdp(wsUrl);
  const { targetId } = await browserCdp.send("Target.createTarget", { url: "about:blank" });
  const browserWsPort = new URL(wsUrl).port;
  const targets = await fetch(`http://${PORT_HOST}:${browserWsPort}/json/list`).then((r) => r.json());
  const pageTarget = targets.find((t) => t.id === targetId);
  const cdp = await connectCdp(pageTarget.webSocketDebuggerUrl);

  const cleanup = () => {
    cdp.close();
    browserCdp.close();
    try { proc.kill(); } catch {}
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  };
  return { cdp, cleanup };
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function b64(obj) {
  return Buffer.from(typeof obj === "string" ? obj : JSON.stringify(obj)).toString("base64");
}

async function evalJson(cdp, expression) {
  const res = await cdp.send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true
  });
  if (res.exceptionDetails) {
    throw new Error(`Page eval error: ${JSON.stringify(res.exceptionDetails)}`);
  }
  return res.result ? res.result.value : undefined;
}

async function waitFor(cdp, expr, timeoutMs = 8000, stepMs = 50) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ok = await evalJson(cdp, expr);
    if (ok) return true;
    await sleep(stepMs);
  }
  return false;
}

const LIVE_PRODUCTS = [
  {
    id: "heirloom-tray",
    name: "Heirloom Tray",
    slug: "heirloom-tray",
    slide: 1,
    description: "Hand-carved ironwood serving tray.",
    category_id: "cat-1",
    cutout_url: "/assets/products/slide1.png",
    gallery: [],
    alt_text: "Heirloom Tray",
    featured: true,
    hero_order: 1,
    theme: "walnut",
    hero_pill: "HAND-CARVED",
    hero_headline: "Feast / Tray",
    hero_body: "Carved from one piece of Philippine ironwood (magkuno).\nMade for the table that gathers everyone.",
    published: true,
    sort_order: 1,
    shopee: "https://shopee.ph/live-test-tray",
    tiktok: "https://shop.tiktok.com/live-test-tray",
    lazada: "",
    updated_at: "2026-12-21T00:00:00Z"
  },
  {
    id: "grand-board",
    name: "Grand Board",
    slug: "grand-board",
    slide: 2,
    description: "Long serving board with handle.",
    category_id: "cat-1",
    cutout_url: "/assets/products/slide2.png",
    gallery: [],
    alt_text: "Grand Board",
    featured: true,
    hero_order: 2,
    theme: "linen",
    hero_pill: "WITH HANDLE",
    hero_headline: "Grand / Board",
    hero_body: "A long, deep-polished board for platters and sharing.\nDense, strong and made to last.",
    published: true,
    sort_order: 2,
    shopee: "https://shopee.ph/live-test-board",
    tiktok: "",
    lazada: "",
    updated_at: "2026-12-21T00:00:00Z"
  },
  {
    id: "round-plate",
    name: "Round Plate",
    slug: "round-plate",
    slide: 3,
    description: "Smooth round ironwood plate.",
    category_id: "cat-1",
    cutout_url: "/assets/products/slide3.png",
    gallery: [],
    alt_text: "Round Plate",
    featured: true,
    hero_order: 3,
    theme: "charcoal",
    hero_pill: "EVERYDAY",
    hero_headline: "Round / Plate",
    hero_body: "Smooth, hand-finished ironwood for everyday meals.\nNatural grain, no two alike.",
    published: true,
    sort_order: 3,
    shopee: "https://shopee.ph/live-test-plate",
    tiktok: "",
    lazada: "",
    updated_at: "2026-12-21T00:00:00Z"
  }
];

const TINY_PNG_B64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

async function run() {
  runStaticChecks();

  const { server, baseUrl } = await startStaticServer();
  const { cdp, cleanup } = await launchHeadlessBrowser();

  try {
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");
    await cdp.send("Network.enable");
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true
    });
    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });

    // Scenario 1: Cold cache, Slow 3G, blocked CDN, failed first Supabase REST call, slow slide1.png
    console.log("Running Scenario 1: Cold cache + Slow 3G + blocked CDN + first REST 503...");
    let cdnRequests = 0;
    let productsAttempts = 0;
    let mode = "retry-succeeds";
    let brokenImgAttempt = 0;
    let sawSlide2RetryUrl = false;

    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      latency: 400,
      downloadThroughput: 50 * 1024,
      uploadThroughput: 20 * 1024
    });

    await cdp.send("Fetch.enable", {
      patterns: [
        { urlPattern: "*cdn.jsdelivr.net*", requestStage: "Request" },
        { urlPattern: "*fonts.googleapis.com*", requestStage: "Request" },
        { urlPattern: "*fonts.gstatic.com*", requestStage: "Request" },
        { urlPattern: "*supabase.co/rest/v1/*", requestStage: "Request" },
        { urlPattern: "*assets/products/slide1.png*", requestStage: "Request" },
        { urlPattern: "*assets/products/slide2.png*", requestStage: "Request" },
        { urlPattern: "*assets/products/slide3.png*", requestStage: "Request" }
      ]
    });

    const CORS_HEADERS = [
      { name: "Access-Control-Allow-Origin", value: "*" },
      { name: "Access-Control-Allow-Headers", value: "apikey, authorization, content-type, accept" },
      { name: "Access-Control-Allow-Methods", value: "GET, POST, OPTIONS" }
    ];

    cdp.on("Fetch.requestPaused", async (ev) => {
      const { requestId, request } = ev;
      const url = request.url || "";
      const method = String(request.method || "GET").toUpperCase();

      if (url.includes("cdn.jsdelivr.net")) {
        cdnRequests += 1;
        await cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {});
        return;
      }

      if (url.includes("fonts.googleapis.com") || url.includes("fonts.gstatic.com")) {
        await cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }).catch(() => {});
        return;
      }

      if (url.includes("/rest/v1/") && method === "OPTIONS") {
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 204,
          responseHeaders: CORS_HEADERS
        }).catch(() => {});
        return;
      }

      if (url.includes("/rest/v1/products")) {
        productsAttempts += 1;
        if (mode === "always-fail") {
          await cdp.send("Fetch.fulfillRequest", {
            requestId,
            responseCode: 503,
            responseHeaders: [
              { name: "Content-Type", value: "application/json" },
              ...CORS_HEADERS
            ],
            body: b64({ message: "Simulated outage" })
          }).catch(() => {});
          return;
        }
        if (mode === "retry-succeeds" && productsAttempts === 1) {
          await cdp.send("Fetch.fulfillRequest", {
            requestId,
            responseCode: 503,
            responseHeaders: [
              { name: "Content-Type", value: "application/json" },
              ...CORS_HEADERS
            ],
            body: b64({ message: "First attempt failed" })
          }).catch(() => {});
          return;
        }
        // Delay retry response so we can observe the chooser loading state first.
        await sleep(900);
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [
            { name: "Content-Type", value: "application/json" },
            ...CORS_HEADERS
          ],
          body: b64(LIVE_PRODUCTS)
        }).catch(() => {});
        return;
      }

      if (url.includes("/rest/v1/categories")) {
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [
            { name: "Content-Type", value: "application/json" },
            ...CORS_HEADERS
          ],
          body: b64([{ id: "cat-1", name: "Kitchen & Dining", slug: "kitchen-dining", sort_order: 1 }])
        }).catch(() => {});
        return;
      }

      if (url.includes("/rest/v1/site_settings")) {
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [
            { name: "Content-Type", value: "application/json" },
            ...CORS_HEADERS
          ],
          body: b64([{ id: 1, brand_name: "Angels Woodcraft", address: "Bretania, San Agustin" }])
        }).catch(() => {});
        return;
      }

      if (url.includes("/rest/v1/nav_items")) {
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [
            { name: "Content-Type", value: "application/json" },
            ...CORS_HEADERS
          ],
          body: b64([
            { id: "n1", label: "Home", kind: "home", url: "", position: 1, visible: true },
            { id: "n2", label: "Shop", kind: "shop", url: "", position: 2, visible: true }
          ])
        }).catch(() => {});
        return;
      }

      if (url.includes("assets/products/slide1.png")) {
        if (mode === "retry-succeeds") {
          // Slow hero image (> 1.5s cap) so it is still loading when the user taps Shop Now
          await sleep(4500);
        }
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "image/png" }],
          body: TINY_PNG_B64
        }).catch(() => {});
        return;
      }

      if (url.includes("assets/products/slide2.png") && mode === "shop-cls") {
        brokenImgAttempt += 1;
        if (url.includes("retry=")) sawSlide2RetryUrl = true;
        if (brokenImgAttempt === 1) {
          await cdp.send("Fetch.fulfillRequest", {
            requestId,
            responseCode: 500,
            responseHeaders: [{ name: "Content-Type", value: "text/plain" }],
            body: b64("transient error")
          }).catch(() => {});
          return;
        }
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "image/png" }],
          body: TINY_PNG_B64
        }).catch(() => {});
        return;
      }

      if (url.includes("assets/products/slide2.png")) {
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "image/png" }],
          body: TINY_PNG_B64
        }).catch(() => {});
        return;
      }

      if (url.includes("assets/products/slide3.png")) {
        await cdp.send("Fetch.fulfillRequest", {
          requestId,
          responseCode: 200,
          responseHeaders: [{ name: "Content-Type", value: "image/png" }],
          body: TINY_PNG_B64
        }).catch(() => {});
        return;
      }

      await cdp.send("Fetch.continueRequest", { requestId }).catch(() => {});
    });

    await cdp.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `
        window.__cls = 0;
        window.__clsEntries = [];
        try {
          const po = new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) {
              if (!entry.hadRecentInput) {
                window.__cls += entry.value;
                window.__clsEntries.push({
                  v: Number(entry.value.toFixed(4)),
                  src: (entry.sources || []).map((s) => (s.node && s.node.className) || (s.node && s.node.tagName) || "").slice(0, 3)
                });
              }
            }
          });
          po.observe({ type: "layout-shift", buffered: true });
        } catch {}
      `
    });

    // Clear storage by navigating to blank origin page first then clearing
    await cdp.send("Page.navigate", { url: `${baseUrl}/favicon.svg` });
    await sleep(150);
    await evalJson(cdp, `(() => { localStorage.clear(); sessionStorage.clear(); return true; })()`);

    // Navigate to hero WITHOUT waiting for full load event (simulate user tapping fast on Slow 3G)
    await cdp.send("Page.navigate", { url: `${baseUrl}/` });
    const btnReady = await waitFor(cdp, `Boolean(document.querySelector(".slide.is-active .btn.fill"))`, 5000, 30);
    assert(btnReady, "Hero Shop Now button did not render promptly on cold Slow 3G load");

    const immediateText = await evalJson(cdp, `document.querySelector(".slide.is-active .headline")?.textContent || ""`);
    assert(immediateText.toUpperCase().includes("FEAST"), `Expected default headline immediately, got: ${immediateText}`);

    // Tap Shop Now immediately while image & retry request are still in flight
    const tapResult = await evalJson(cdp, `(() => {
      const btn = document.querySelector(".slide.is-active .btn.fill");
      const t0 = performance.now();
      btn.click();
      const chooser = document.getElementById("chooser");
      const dt = performance.now() - t0;
      return {
        dt,
        open: Boolean(chooser && !chooser.hidden && chooser.classList.contains("is-open")),
        text: chooser ? chooser.textContent : ""
      };
    })()`);

    assert(tapResult.open, "Shop Now click did not open #chooser immediately on cold visit");
    assert(tapResult.dt <= 150, `Expected #chooser to open within 150ms, took ${tapResult.dt.toFixed(1)}ms`);
    assert(
      tapResult.text.includes("Loading marketplaces..."),
      `Expected loading state in chooser before retry resolved, got: ${tapResult.text}`
    );

    // Confirm hero reveals cleanly under the 1.5s image cap even though slide1.png takes 2.2s
    const revealed = await waitFor(cdp, `!document.getElementById("hero").classList.contains("is-waiting-first")`, 2500, 50);
    assert(revealed, "Hero remained stuck in is-waiting-first past image timeout cap");

    // Confirm retried Supabase request hydrates live links WITHOUT refreshing
    const hydrated = await waitFor(
      cdp,
      `Boolean(document.querySelector('#chooser a[href="https://shopee.ph/live-test-tray"]'))`,
      6000,
      100
    );
    assert(hydrated, "Chooser did not hydrate with live Shopee link after retried Supabase request");
    assert(productsAttempts >= 2, `Expected automatic retry on first 503, saw ${productsAttempts} attempts`);
    assert.strictEqual(cdnRequests, 0, `Expected 0 requests to cdn.jsdelivr.net on public pages, saw ${cdnRequests}`);
    console.log(`  PASS Scenario 1 (chooser opened in ${tapResult.dt.toFixed(1)}ms, attempts=${productsAttempts}, cdnRequests=0)`);

    // Scenario 2: All Supabase attempts fail -> NOT cached in localStorage + Retry button recovers
    console.log("Running Scenario 2: Failed fetch not cached + Retry button recovery...");
    mode = "always-fail";
    productsAttempts = 0;
    await evalJson(cdp, `(() => { localStorage.clear(); sessionStorage.clear(); return true; })()`);
    await cdp.send("Page.navigate", { url: `${baseUrl}/` });
    await waitFor(cdp, `Boolean(document.querySelector(".slide.is-active .btn.fill"))`, 5000, 30);

    // Wait for both initial + retry 503 attempts to settle
    await waitFor(cdp, `document.getElementById("saved-content-hint") && !document.getElementById("saved-content-hint").hidden`, 5000, 100);
    const cachedProductsAfterFail = await evalJson(cdp, `localStorage.getItem("aw_pub_v2:products:public")`);
    assert.strictEqual(cachedProductsAfterFail, null, "Failed fetch must NOT be cached in localStorage");

    // Open chooser -> expect Retry button
    await evalJson(cdp, `document.querySelector(".slide.is-active .btn.fill").click()`);
    const retryVisible = await waitFor(cdp, `Boolean(document.querySelector("#chooser .mp-retry-btn"))`, 2000, 50);
    assert(retryVisible, "Expected Retry button inside chooser after failed fetch");

    // Recover network and tap Retry without refreshing page
    mode = "recovered";
    await evalJson(cdp, `document.querySelector("#chooser .mp-retry-btn").click()`);
    const recoveredLink = await waitFor(
      cdp,
      `Boolean(document.querySelector('#chooser a[href="https://shopee.ph/live-test-tray"]'))`,
      6000,
      100
    );
    assert(recoveredLink, "Retry button did not recover live links without refreshing");
    console.log("  PASS Scenario 2 (failed fetch uncached, Retry recovered live links)");

    // Scenario 3: /shop progressive image loading, CLS < 0.05, and image auto-retry on 500
    console.log("Running Scenario 3: /shop CLS + broken image auto-retry...");
    mode = "shop-cls";
    brokenImgAttempt = 0;
    sawSlide2RetryUrl = false;
    await cdp.send("Network.clearBrowserCache");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    await cdp.send("Page.navigate", { url: `${baseUrl}/shop` });
    const cardsReady = await waitFor(cdp, `document.querySelectorAll(".product-card").length >= 2`, 5000, 50);
    assert(cardsReady, "Shop product cards did not render promptly");

    const retriedOk = await waitFor(
      cdp,
      `(() => {
        const imgs = Array.from(document.querySelectorAll('.product-card img'));
        const slide2 = imgs.find((i) => i.src.includes('slide2.png'));
        return Boolean(slide2 && slide2.complete && slide2.naturalWidth > 0);
      })()`,
      8000,
      100
    );
    await sleep(300);
    assert(retriedOk && sawSlide2RetryUrl && brokenImgAttempt >= 2, `Expected slide2.png to auto-retry once with ?retry= and load cleanly (sawRetry=${sawSlide2RetryUrl}, attempts=${brokenImgAttempt})`);

    const clsInfo = await evalJson(cdp, `({ cls: window.__cls || 0, entries: window.__clsEntries || [] })`);
    assert(clsInfo.cls < 0.05, `Expected CLS < 0.05 on /shop progressive load, got ${clsInfo.cls} (${JSON.stringify(clsInfo.entries)})`);
    console.log(`  PASS Scenario 3 (CLS=${clsInfo.cls.toFixed(4)}, slide2 auto-retry attempts=${brokenImgAttempt})`);

    console.log("\nALL RESILIENCE TESTS PASSED");
  } finally {
    cleanup();
    server.close();
  }
}

run().catch((err) => {
  console.error("\nRESILIENCE TEST FAILED:", err && err.stack ? err.stack : err);
  process.exit(1);
});
