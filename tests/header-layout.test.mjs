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
  if (!bin) throw new Error("No Chrome or Edge binary found for layout testing.");

  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), "aw-cdp-"));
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

const ROUTES = [
  "/",
  "/shop",
  "/product/heirloom-tray",
  "/story",
  "/contact",
  "/journal",
  "/p/sample-page"
];

const WIDTHS = [320, 360, 375, 390, 414, 430, 768, 1024];

async function run() {
  const { server, baseUrl } = await startStaticServer();
  let browser = null;

  try {
    browser = await launchHeadlessBrowser();
    const { pageCdp } = browser;

    const failures = [];
    let checksRun = 0;

    for (const route of ROUTES) {
      await pageCdp.send("Page.navigate", { url: `${baseUrl}${route}` });

      // Wait until chrome renders real links/logo or hero initializes (max 3s)
      const waitExpr = `new Promise((resolve) => {
        const start = Date.now();
        function check() {
          const heroReady = document.getElementById("hero") && document.querySelectorAll(".dash").length >= 3;
          const siteReady = document.querySelector(".site-nav") && !document.querySelector(".skel-brand-pill");
          if (heroReady || siteReady || Date.now() - start > 3500) {
            setTimeout(() => resolve(true), 80);
            return;
          }
          setTimeout(check, 60);
        }
        check();
      })`;
      await pageCdp.send("Runtime.evaluate", { expression: waitExpr, awaitPromise: true });

      const orientations = (w) => [
        { label: "portrait", width: w, height: w >= 768 ? 1024 : Math.round(w * 1.85) },
        { label: "landscape", width: w, height: w <= 430 ? Math.max(240, Math.round(w * 0.65)) : Math.min(640, Math.round(w * 0.65)) }
      ];

      // Check both default settings lockup and stress-test long brand name + logo mark
      for (const stressLongBrand of [false, true]) {
        if (stressLongBrand) {
          await pageCdp.send("Runtime.evaluate", {
            expression: `(() => {
              const target = document.getElementById("brand-logo") || document.querySelector(".site-logo");
              if (!target) return;
              target.classList.add("brand-lockup");
              target.textContent = "";
              const mark = document.createElement("span");
              mark.className = "brand-mark brand-mark--circle";
              const img = document.createElement("img");
              img.src = "/favicon.svg";
              img.alt = "";
              mark.appendChild(img);
              const name = document.createElement("span");
              name.className = "brand-name";
              name.textContent = "Angels Traditional Philippine Ironwood Handcrafted Workshop & Souvenir Store";
              target.append(mark, name);
            })()`
          });
        }

        for (const w of WIDTHS) {
          for (const vp of orientations(w)) {
            if (stressLongBrand && ![320, 360, 390, 768, 1024].includes(w)) continue;

            await pageCdp.send("Emulation.setDeviceMetricsOverride", {
              width: vp.width,
              height: vp.height,
              deviceScaleFactor: 1,
              mobile: vp.width <= 820
            });

            // Trigger resize & wait 2 frames for fit() + ResizeObserver
            const evalRes = await pageCdp.send("Runtime.evaluate", {
              expression: `new Promise((resolve) => {
                window.dispatchEvent(new Event("resize"));
                requestAnimationFrame(() => requestAnimationFrame(() => {
                  const W = window.innerWidth;
                  const header = document.querySelector("header.nav, header.site-nav");
                  if (!header) return resolve({ error: "Missing header element" });

                  const visible = (el) => {
                    if (!el) return false;
                    const st = getComputedStyle(el);
                    if (st.display === "none" || st.visibility === "hidden" || st.opacity === "0") return false;
                    const r = el.getBoundingClientRect();
                    return r.width > 0.5 && r.height > 0.5;
                  };

                  const items = [];
                  const pushItem = (name, el) => {
                    if (!visible(el)) return;
                    const r = el.getBoundingClientRect();
                    items.push({ name, left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height });
                  };

                  pushItem("logo", header.querySelector("#brand-logo, .site-logo"));
                  header.querySelectorAll(".nav-links a, .site-nav-links a").forEach((a, i) => pushItem("link-" + i, a));
                  pushItem("search", header.querySelector(".nav-search, .site-search-btn"));
                  pushItem("cta", header.querySelector(".nav-cta, .site-cta"));
                  pushItem("menu", header.querySelector(".nav-menu-btn, .site-menu-btn"));

                  const overlaps = [];
                  for (let i = 0; i < items.length; i++) {
                    for (let j = i + 1; j < items.length; j++) {
                      const a = items[i], b = items[j];
                      const hit = a.right > b.left + 0.5 && b.right > a.left + 0.5 && a.bottom > b.top + 0.5 && b.bottom > a.top + 0.5;
                      if (hit) overlaps.push(a.name + " overlaps " + b.name);
                    }
                  }

                  const outOfBounds = items
                    .filter((it) => it.left < -1 || it.right > W + 1)
                    .map((it) => it.name + "(" + Math.round(it.left) + ".." + Math.round(it.right) + " > " + W + ")");

                  const ctaEl = header.querySelector(".nav-cta, .site-cta");
                  let ctaText = "";
                  if (ctaEl) {
                    const full = ctaEl.querySelector(".cta-label-full");
                    const short = ctaEl.querySelector(".cta-label-short");
                    ctaText = (short && getComputedStyle(short).display !== "none") ? short.textContent.trim()
                      : (full ? full.textContent.trim() : ctaEl.textContent.trim());
                  }

                  const smallTargets = [];
                  if (W <= 820) {
                    for (const key of ["search", "cta", "menu"]) {
                      const it = items.find((x) => x.name === key);
                      if (it && (it.height < 43.5 || (key !== "cta" && it.width < 43.5))) {
                        smallTargets.push(key + "=" + Math.round(it.width) + "x" + Math.round(it.height));
                      }
                    }
                  }

                  const hOverflow = document.documentElement.scrollWidth > W + 1;
                  resolve({ overlaps, outOfBounds, ctaText, smallTargets, hOverflow, itemCount: items.length });
                }));
              })`,
              awaitPromise: true,
              returnByValue: true
            });

            const res = evalRes.result.value;
            checksRun++;
            const ctx = `${route} ${vp.width}x${vp.height} (${vp.label}${stressLongBrand ? ", longBrand" : ""})`;
            if (res.error) failures.push(`${ctx}: ${res.error}`);
            if (res.overlaps.length) failures.push(`${ctx}: overlap -> ${res.overlaps.join("; ")}`);
            if (res.outOfBounds.length) failures.push(`${ctx}: outOfBounds -> ${res.outOfBounds.join("; ")}`);
            if (res.smallTargets.length) failures.push(`${ctx}: smallTargets -> ${res.smallTargets.join("; ")}`);
            if (res.hOverflow) failures.push(`${ctx}: horizontal document overflow`);
            if (vp.width <= 360 && res.ctaText !== "Buy") {
              failures.push(`${ctx}: expected compact pill label "Buy", got "${res.ctaText}"`);
            }
            if (vp.width > 360 && res.ctaText !== "Where to Buy") {
              failures.push(`${ctx}: expected pill label "Where to Buy", got "${res.ctaText}"`);
            }
          }
        }
      }
    }

    assert.strictEqual(failures.length, 0, `Header layout check failures (${failures.length}):\n${failures.join("\n")}`);
    console.log(`ALL ${checksRun} HEADER LAYOUT CHECKS PASSED`);
  } finally {
    if (browser) await browser.cleanup();
    server.close();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
